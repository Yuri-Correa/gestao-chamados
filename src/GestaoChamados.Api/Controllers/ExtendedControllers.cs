using GestaoChamados.Application.Dtos;
using GestaoChamados.Domain.Entities;
using GestaoChamados.Domain.Enums;
using GestaoChamados.Infrastructure.Data;
using GestaoChamados.Infrastructure.Security;
using GestaoChamados.Infrastructure.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Text;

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
public class UsersController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<object>> List(CancellationToken ct)
    {
        HttpContext.EnsureFeature(f => f.UserManagement, "Gestão de usuários disponível apenas no cenário Completo.");
        var users = await db.Users.IgnoreQueryFilters().OrderBy(u => u.Name)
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
        return Ok(users);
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
        await db.SaveChangesAsync(ct);
        return NoContent();
    }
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
        var total = tickets.Count;
        var open = tickets.Count(t => t.Status is TicketStatus.Open or TicketStatus.InAnalysis or TicketStatus.InProgress);
        var closed = tickets.Count(t => t.Status is TicketStatus.Closed or TicketStatus.Resolved);
        var cancelled = tickets.Count(t => t.Status == TicketStatus.Cancelled);
        var resolved = tickets
            .Where(t => t.ResolvedAt.HasValue || t.ClosedAt.HasValue)
            .Select(t => ((t.ResolvedAt ?? t.ClosedAt)!.Value - t.OpenedAt).TotalHours)
            .ToList();
        var avgHours = resolved.Count > 0 ? resolved.Average() : 0;

        var sb = new StringBuilder();
        sb.AppendLine($"Relatório de Chamados — {DateTime.UtcNow:dd/MM/yyyy HH:mm} UTC");
        sb.AppendLine(new string('=', 52));
        sb.AppendLine($"Total de chamados: {total}");
        sb.AppendLine($"Abertos / em andamento: {open}");
        sb.AppendLine($"Fechados / resolvidos: {closed}");
        sb.AppendLine($"Cancelados: {cancelled}");
        sb.AppendLine($"Tempo médio de resolução: {avgHours:F1} h");
        sb.AppendLine();
        sb.AppendLine("Por status:");
        foreach (var g in tickets.GroupBy(t => t.Status).OrderBy(g => g.Key))
            sb.AppendLine($"  {g.Key}: {g.Count()}");
        sb.AppendLine();
        sb.AppendLine("Por prioridade:");
        foreach (var g in tickets.GroupBy(t => t.Priority).OrderBy(g => g.Key))
            sb.AppendLine($"  {g.Key}: {g.Count()}");

        return File(Encoding.UTF8.GetBytes(sb.ToString()), "application/pdf", "chamados.pdf");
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
