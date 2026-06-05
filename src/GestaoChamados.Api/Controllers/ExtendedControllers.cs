using GestaoChamados.Application.Dtos;
using GestaoChamados.Domain.Entities;
using GestaoChamados.Domain.Enums;
using GestaoChamados.Infrastructure.Data;
using GestaoChamados.Infrastructure.Security;
using GestaoChamados.Infrastructure.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using GestaoChamados.Infrastructure.Reports;

namespace GestaoChamados.Api.Controllers;

[ApiController]
[Route("api/v1/tickets/{id:guid}/comments")]
[Authorize]
public class TicketCommentsController(AppDbContext db, TicketService tickets) : ControllerBase
{
    [HttpPost]
    public async Task<ActionResult<TicketDetailDto>> Create(Guid id, [FromBody] CreateCommentRequest request, CancellationToken ct)
    {
        var user = HttpContext.GetCurrentUser();
        var features = HttpContext.GetFeatures();
        if (!await db.Tickets.AnyAsync(t => t.Id == id, ct)) return NotFound();

        db.TicketComments.Add(new TicketComment
        {
            Id = Guid.NewGuid(),
            TicketId = id,
            AuthorId = user.Id,
            Content = request.Content
        });
        await db.SaveChangesAsync(ct);

        var detail = await tickets.GetAsync(id, user, features, ct);
        return detail is null ? NotFound() : Ok(detail);
    }
}

[ApiController]
[Route("api/v1/users")]
[Authorize]
public class UsersController(AppDbContext db, UserAdminService users) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<object>> List(CancellationToken ct)
    {
        HttpContext.EnsureFeature(f => f.UserManagement, "Gestão de usuários disponível apenas no cenário Completo.");
        var list = await db.Users.IgnoreQueryFilters().OrderBy(u => u.Name)
            .Select(u => new
            {
                id = u.Id,
                name = u.Name,
                email = u.Email,
                role = u.Role.ToString(),
                demoScenario = u.DemoScenario.ToString(),
                isDeleted = u.IsDeleted,
                createdAt = u.CreatedAt
            }).ToListAsync(ct);
        return Ok(list);
    }

    [HttpGet("assignees")]
    public async Task<ActionResult<IReadOnlyList<AssigneeOptionDto>>> Assignees(CancellationToken ct)
    {
        var current = HttpContext.GetCurrentUser();
        if (current.Role is not (UserRole.Admin or UserRole.Attendant))
            return Forbid();

        return Ok(await users.ListAssigneesAsync(ct));
    }

    [HttpPost]
    public async Task<ActionResult<object>> Create([FromBody] CreateUserRequest request, CancellationToken ct)
    {
        HttpContext.EnsureFeature(f => f.UserManagement, "Gestão de usuários disponível apenas no cenário Completo.");
        if (HttpContext.GetCurrentUser().Role != UserRole.Admin)
            return Forbid();

        var (user, error) = await users.CreateAsync(request, ct);
        if (error is not null)
            return BadRequest(new { message = error });

        return Created($"/api/v1/users/{user!.Id}", MapUser(user));
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<object>> Update(Guid id, [FromBody] UpdateUserRequest request, CancellationToken ct)
    {
        HttpContext.EnsureFeature(f => f.UserManagement, "Gestão de usuários disponível apenas no cenário Completo.");
        if (HttpContext.GetCurrentUser().Role != UserRole.Admin)
            return Forbid();

        var (user, error) = await users.UpdateAsync(id, request, ct);
        if (error is not null)
            return user is null ? NotFound(new { message = error }) : BadRequest(new { message = error });

        return Ok(MapUser(user!));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> SoftDelete(Guid id, CancellationToken ct)
    {
        HttpContext.EnsureFeature(f => f.UserManagement, "Gestão de usuários disponível apenas no cenário Completo.");
        var current = HttpContext.GetCurrentUser();
        if (current.Role != UserRole.Admin)
            return Forbid();

        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == id, ct);
        if (user is null) return NotFound();
        if (user.Id == current.Id)
            return BadRequest(new { message = "Não é possível excluir a si mesmo." });

        user.IsDeleted = true;
        user.DeletedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    private static object MapUser(User u) => new
    {
        id = u.Id,
        name = u.Name,
        email = u.Email,
        role = u.Role.ToString(),
        demoScenario = u.DemoScenario.ToString(),
        isDeleted = u.IsDeleted,
        createdAt = u.CreatedAt
    };
}

[ApiController]
[Route("api/v1/dashboard/stats")]
[Authorize]
public class DashboardStatsController(DashboardService dashboard) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<object>> Get(CancellationToken ct)
    {
        var user = HttpContext.GetCurrentUser();
        var features = HttpContext.GetFeatures();
        var dto = await dashboard.GetAsync(user, features, ct);
        return Ok(new
        {
            openTickets = dto.Open,
            inProgressTickets = dto.Total - dto.Open - dto.Closed,
            resolvedThisMonth = dto.Closed,
            overdueTickets = dto.Overdue,
            ticketsByStatus = new Dictionary<string, int>
            {
                ["Open"] = dto.Open,
                ["Closed"] = dto.Closed,
                ["WaitingClient"] = dto.WaitingClient
            },
            ticketsByPriority = dto.ByPriority
        });
    }
}

[ApiController]
[Route("api/v1/settings/sla")]
[Authorize]
public class SettingsSlaController(SlaService sla) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<object>> Get(CancellationToken ct)
    {
        HttpContext.EnsureFeature(f => f.SlaConfiguration, "SLA disponível apenas no cenário Completo.");
        var items = await sla.GetSettingsAsync(ct);
        return Ok(items.Select(s => new
        {
            priority = s.Priority.ToString(),
            responseHours = s.Hours,
            resolutionHours = s.Hours
        }));
    }

    [HttpPut]
    public async Task<IActionResult> Put([FromBody] List<SlaSettingDto> settings, CancellationToken ct)
    {
        HttpContext.EnsureFeature(f => f.SlaConfiguration, "SLA disponível apenas no cenário Completo.");
        await sla.UpdateSettingsAsync(settings, ct);
        return NoContent();
    }
}

[ApiController]
[Route("api/v1/reports")]
[Authorize]
public class ReportsController(AppDbContext db) : ControllerBase
{
    [HttpGet("tickets.pdf")]
    public async Task<IActionResult> TicketsPdf(CancellationToken ct)
    {
        HttpContext.EnsureFeature(f => f.PdfReports, "Relatório PDF não disponível no cenário Essencial.");
        var tickets = await db.Tickets.AsNoTracking().ToListAsync(ct);
        var report = TicketReportPdfGenerator.FromTickets(tickets);
        var pdf = TicketReportPdfGenerator.Generate(report);
        return File(pdf, "application/pdf", "chamados.pdf");
    }
}

[ApiController]
[Route("api/v1/tickets/{id:guid}/attachments")]
[Authorize]
public class AttachmentsController(AppDbContext db) : ControllerBase
{
    private const long MaxBytes = 10 * 1024 * 1024;

    [HttpPost]
    public async Task<IActionResult> Upload(Guid id, IFormFile file, CancellationToken ct)
    {
        HttpContext.EnsureFeature(f => f.Attachments, "Anexos disponíveis apenas no cenário Completo.");
        if (file.Length == 0 || file.Length > MaxBytes)
            return BadRequest(new { message = "Arquivo inválido ou maior que 10 MB." });

        var allowed = new[] { "application/pdf", "image/png", "image/jpeg", "image/jpg" };
        if (!allowed.Contains(file.ContentType, StringComparer.OrdinalIgnoreCase))
            return BadRequest(new { message = "Tipo de arquivo não permitido." });

        var user = HttpContext.GetCurrentUser();
        if (!await db.Tickets.AnyAsync(t => t.Id == id, ct)) return NotFound();

        var dir = Path.Combine(Directory.GetCurrentDirectory(), "uploads", id.ToString());
        Directory.CreateDirectory(dir);
        var path = Path.Combine(dir, file.FileName);
        await using (var stream = System.IO.File.Create(path))
            await file.CopyToAsync(stream, ct);

        db.TicketAttachments.Add(new TicketAttachment
        {
            Id = Guid.NewGuid(),
            TicketId = id,
            UploadedById = user.Id,
            FileName = file.FileName,
            ContentType = file.ContentType,
            SizeBytes = file.Length,
            StoragePath = path
        });
        await db.SaveChangesAsync(ct);
        return Ok();
    }
}
