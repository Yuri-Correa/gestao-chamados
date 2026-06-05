using GestaoChamados.Application.Dtos;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using GestaoChamados.Domain.Entities;
using GestaoChamados.Domain.Enums;
using GestaoChamados.Domain.Features;
using GestaoChamados.Infrastructure.Data;
using GestaoChamados.Infrastructure.Security;
using Microsoft.EntityFrameworkCore;

namespace GestaoChamados.Infrastructure.Services;

public class AuthService(AppDbContext db, IConfiguration config, ILogger<AuthService> logger, EmailService email)
{
    public async Task<LoginResponse?> LoginAsync(LoginRequest request, CancellationToken ct = default)
    {
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == request.Email, ct);
        if (user is null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
            return null;

        var claims = new UserClaims(user.Id, user.Email, user.Name, user.Role, user.DemoScenario);
        var token = JwtTokenService.Generate(claims, config);
        return new LoginResponse(token, MapUser(user));
    }

    public async Task<bool> ForgotPasswordAsync(ForgotPasswordRequest request, CancellationToken ct = default)
    {
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == request.Email, ct);
        if (user is null) return true;

        var token = Guid.NewGuid().ToString("N");
        db.PasswordResetTokens.Add(new PasswordResetToken
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            Token = token,
            ExpiresAt = DateTime.UtcNow.AddHours(1)
        });
        await db.SaveChangesAsync(ct);

        var baseUrl = config["App:ResetPasswordBaseUrl"] ?? "http://localhost:5173/reset-password";
        var resetUrl = $"{baseUrl.TrimEnd('/')}?token={token}";
        await email.SendAsync(
            user.Email,
            "Redefinição de senha — Gestão de Chamados",
            $"Use o link para definir uma nova senha (válido por 1 hora):\n{resetUrl}",
            ct);
        logger.LogInformation("Reset de senha solicitado para {Email}", user.Email);
        return true;
    }

    public async Task<bool> ResetPasswordAsync(ResetPasswordRequest request, CancellationToken ct = default)
    {
        var row = await db.PasswordResetTokens
            .Include(t => t.User)
            .FirstOrDefaultAsync(t => t.Token == request.Token && !t.Used && t.ExpiresAt > DateTime.UtcNow, ct);
        if (row is null) return false;

        row.User.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.NewPassword);
        row.Used = true;
        await db.SaveChangesAsync(ct);
        return true;
    }

    public async Task<UserMeResponse?> GetMeAsync(Guid userId, CancellationToken ct = default)
    {
        var user = await db.Users.FindAsync([userId], ct);
        return user is null ? null : MapUser(user);
    }

    private static UserMeResponse MapUser(User user) => new(
        user.Id,
        user.Name,
        user.Email,
        user.Role,
        user.DemoScenario,
        DemoFeatureFlags.For(user.DemoScenario),
        user.ConsentGiven);
}

public class TicketService(AppDbContext db, SlaService sla, NotificationService notifications)
{
    public async Task<IReadOnlyList<TicketListItemDto>> ListAsync(
        UserClaims user,
        string? search,
        TicketCategory? category,
        TicketStatus? status,
        CancellationToken ct = default)
    {
        var query = db.Tickets
            .Include(t => t.Requester)
            .Include(t => t.Assignee)
            .AsQueryable();

        query = user.Role switch
        {
            UserRole.Requester => query.Where(t => t.RequesterId == user.Id),
            UserRole.Attendant => query.Where(t => t.AssigneeId == user.Id || t.Status == TicketStatus.Open),
            _ => query
        };

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();
            query = query.Where(t =>
                t.Title.ToLower().Contains(term) ||
                t.Number.ToString().Contains(term));
        }

        if (category.HasValue)
            query = query.Where(t => t.Category == category.Value);

        if (status.HasValue)
            query = query.Where(t => t.Status == status.Value);

        var features = DemoFeatureFlags.For(user.DemoScenario);
        var items = await query.OrderByDescending(t => t.OpenedAt).Take(100).ToListAsync(ct);
        await sla.RefreshOverdueFlagsAsync(items, features.SlaOverdue, ct);

        return items.Select(MapList).ToList();
    }

    public async Task<TicketDetailDto?> GetAsync(Guid id, UserClaims user, FeatureSet features, CancellationToken ct = default)
    {
        var ticket = await db.Tickets
            .Include(t => t.Requester)
            .Include(t => t.Assignee)
            .Include(t => t.Comments).ThenInclude(c => c.Author)
            .Include(t => t.History).ThenInclude(h => h.User)
            .Include(t => t.Attachments)
            .FirstOrDefaultAsync(t => t.Id == id, ct);

        if (ticket is null || !CanAccess(ticket, user))
            return null;

        await sla.RefreshOverdueFlagsAsync([ticket], features.SlaOverdue, ct);
        return MapDetail(ticket, features);
    }

    public async Task<TicketDetailDto> CreateAsync(CreateTicketRequest req, UserClaims user, FeatureSet features, CancellationToken ct = default)
    {
        var number = (await db.Tickets.MaxAsync(t => (int?)t.Number, ct) ?? 1000) + 1;
        var ticket = new Ticket
        {
            Id = Guid.NewGuid(),
            Number = number,
            Title = req.Title,
            Description = req.Description,
            Category = req.Category,
            Priority = req.Priority,
            Status = TicketStatus.Open,
            RequesterId = user.Id,
            OpenedAt = DateTime.UtcNow
        };

        db.Tickets.Add(ticket);
        db.TicketHistories.Add(new TicketHistory
        {
            Id = Guid.NewGuid(),
            TicketId = ticket.Id,
            UserId = user.Id,
            Action = "created",
            NewValue = ticket.Title
        });

        await db.SaveChangesAsync(ct);
        await notifications.NotifyTicketEventAsync(ticket.Id, "Chamado aberto", $"#{ticket.Number} {ticket.Title}", ct);

        return (await GetAsync(ticket.Id, user, features, ct))!;
    }

    public async Task<TicketDetailDto?> UpdateAsync(Guid id, UpdateTicketRequest req, UserClaims user, FeatureSet features, CancellationToken ct = default)
    {
        var ticket = await db.Tickets.Include(t => t.Requester).Include(t => t.Assignee).FirstOrDefaultAsync(t => t.Id == id, ct);
        if (ticket is null || !CanModify(ticket, user))
            return null;

        TrackChange(ticket, user.Id, "title", ticket.Title, req.Title);
        TrackChange(ticket, user.Id, "status", ticket.Status.ToString(), req.Status.ToString());

        ticket.Title = req.Title;
        ticket.Description = req.Description;
        ticket.Category = req.Category;
        ticket.Priority = req.Priority;
        ticket.Status = req.Status;

        if (user.Role is UserRole.Admin or UserRole.Attendant)
        {
            if (ticket.AssigneeId != req.AssigneeId)
            {
                TrackChange(ticket, user.Id, "assignee", ticket.AssigneeId?.ToString(), req.AssigneeId?.ToString());
                ticket.AssigneeId = req.AssigneeId;
                if (req.AssigneeId.HasValue)
                    await notifications.NotifyUserAsync(req.AssigneeId.Value, ticket.Id, "Chamado atribuído", $"#{ticket.Number} foi atribuído a você", features, ct);
            }
        }

        if (req.Status is TicketStatus.Closed or TicketStatus.Resolved)
        {
            ticket.ClosedAt ??= DateTime.UtcNow;
            if (req.Status == TicketStatus.Resolved)
                ticket.ResolvedAt ??= DateTime.UtcNow;
        }

        await db.SaveChangesAsync(ct);
        await notifications.NotifyTicketEventAsync(ticket.Id, "Status alterado", $"#{ticket.Number} → {req.Status}", ct);

        return await GetAsync(id, user, features, ct);
    }

    private static bool CanAccess(Ticket t, UserClaims user) => user.Role switch
    {
        UserRole.Admin => true,
        UserRole.Attendant => t.AssigneeId == user.Id || t.Status == TicketStatus.Open,
        UserRole.Requester => t.RequesterId == user.Id,
        _ => false
    };

    private static bool CanModify(Ticket t, UserClaims user) => user.Role switch
    {
        UserRole.Admin => true,
        UserRole.Attendant => t.AssigneeId == user.Id || t.Status == TicketStatus.Open,
        UserRole.Requester => t.RequesterId == user.Id && t.Status is TicketStatus.Open or TicketStatus.WaitingClient,
        _ => false
    };

    private void TrackChange(Ticket ticket, Guid userId, string action, string? oldVal, string? newVal)
    {
        if (oldVal == newVal) return;
        db.TicketHistories.Add(new TicketHistory
        {
            Id = Guid.NewGuid(),
            TicketId = ticket.Id,
            UserId = userId,
            Action = action,
            OldValue = oldVal,
            NewValue = newVal
        });
    }

    private static TicketListItemDto MapList(Ticket t) => new(
        t.Id, t.Number, t.Title, t.Category, t.Priority, t.Status,
        t.Requester.Name, t.Assignee?.Name, t.OpenedAt, t.IsOverdue);

    private static TicketDetailDto MapDetail(Ticket t, FeatureSet features) => new(
        t.Id, t.Number, t.Title, t.Description, t.Category, t.Priority, t.Status,
        t.RequesterId, t.Requester.Name, t.AssigneeId, t.Assignee?.Name,
        t.OpenedAt, t.ClosedAt,
        features.SlaOverdue && t.IsOverdue,
        t.Comments.OrderBy(c => c.CreatedAt).Select(c => new CommentDto(c.Id, c.Author.Name, c.Content, c.CreatedAt)).ToList(),
        t.History.OrderByDescending(h => h.CreatedAt).Select(h => new HistoryDto(h.Action, h.OldValue, h.NewValue, h.User.Name, h.CreatedAt)).ToList(),
        features.Attachments
            ? t.Attachments.Select(a => new AttachmentDto(a.Id, a.FileName, a.SizeBytes, a.CreatedAt)).ToList()
            : []);
}

public class SlaService(AppDbContext db)
{
    public async Task RefreshOverdueFlagsAsync(IEnumerable<Ticket> tickets, bool enabled, CancellationToken ct)
    {
        if (!enabled) return;

        var settings = await db.SlaSettings.ToDictionaryAsync(s => s.Priority, s => s.Hours, ct);
        foreach (var ticket in tickets.Where(t => t.Status is not TicketStatus.Closed and not TicketStatus.Cancelled and not TicketStatus.Resolved))
        {
            var hours = settings.GetValueOrDefault(ticket.Priority, 48);
            ticket.IsOverdue = DateTime.UtcNow > ticket.OpenedAt.AddHours(hours);
        }

        await db.SaveChangesAsync(ct);
    }

    public Task<List<SlaSettingDto>> GetSettingsAsync(CancellationToken ct) =>
        db.SlaSettings.OrderBy(s => s.Priority).Select(s => new SlaSettingDto(s.Priority, s.Hours)).ToListAsync(ct);

    public async Task UpdateSettingsAsync(IReadOnlyList<SlaSettingDto> settings, CancellationToken ct)
    {
        foreach (var s in settings)
        {
            var row = await db.SlaSettings.FindAsync([s.Priority], ct);
            if (row is not null) row.Hours = s.Hours;
        }

        await db.SaveChangesAsync(ct);
    }
}

public class NotificationService(AppDbContext db, EmailService email)
{
    public async Task NotifyTicketEventAsync(Guid ticketId, string title, string message, CancellationToken ct)
    {
        var ticket = await db.Tickets.Include(t => t.Requester).Include(t => t.Assignee).FirstAsync(t => t.Id == ticketId, ct);
        var recipients = new List<User>();
        if (ticket.Requester is not null) recipients.Add(ticket.Requester);
        if (ticket.Assignee is not null) recipients.Add(ticket.Assignee);

        foreach (var user in recipients.DistinctBy(u => u.Id))
        {
            var features = DemoFeatureFlags.For(user.DemoScenario);
            await NotifyUserAsync(user.Id, ticketId, title, message, features, ct);
        }
    }

    public async Task NotifyUserAsync(Guid userId, Guid? ticketId, string title, string message, FeatureSet features, CancellationToken ct)
    {
        if (features.InAppNotifications)
        {
            db.Notifications.Add(new Notification
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                TicketId = ticketId,
                Title = title,
                Message = message
            });
            await db.SaveChangesAsync(ct);
        }

        if (features.EmailNotifications)
        {
            var user = await db.Users.FindAsync([userId], ct);
            if (user is not null)
                await email.SendAsync(user.Email, title, message, ct);
        }
    }

    public Task<List<NotificationDto>> ListAsync(Guid userId, CancellationToken ct) =>
        db.Notifications.Where(n => n.UserId == userId)
            .OrderByDescending(n => n.CreatedAt)
            .Take(50)
            .Select(n => new NotificationDto(n.Id, n.Title, n.Message, n.IsRead, n.CreatedAt, n.TicketId))
            .ToListAsync(ct);

    public async Task MarkReadAsync(Guid id, Guid userId, CancellationToken ct)
    {
        var n = await db.Notifications.FirstOrDefaultAsync(x => x.Id == id && x.UserId == userId, ct);
        if (n is not null)
        {
            n.IsRead = true;
            await db.SaveChangesAsync(ct);
        }
    }
}

public class DashboardService(AppDbContext db, SlaService sla)
{
    public async Task<DashboardDto> GetAsync(UserClaims user, FeatureSet features, CancellationToken ct)
    {
        var query = db.Tickets.AsQueryable();
        query = user.Role switch
        {
            UserRole.Requester => query.Where(t => t.RequesterId == user.Id),
            UserRole.Attendant => query.Where(t => t.AssigneeId == user.Id || t.Status == TicketStatus.Open),
            _ => query
        };

        var tickets = await query.ToListAsync(ct);
        await sla.RefreshOverdueFlagsAsync(tickets, features.SlaOverdue, ct);

        var monthStart = new DateTime(DateTime.UtcNow.Year, DateTime.UtcNow.Month, 1, 0, 0, 0, DateTimeKind.Utc);

        return new DashboardDto(
            tickets.Count,
            tickets.Count(t => t.Status == TicketStatus.Open),
            tickets.Count(t => t.Status == TicketStatus.InAnalysis),
            tickets.Count(t => t.Status == TicketStatus.InProgress),
            tickets.Count(t => t.Status is TicketStatus.Closed or TicketStatus.Resolved),
            tickets.Count(t =>
                t.Status is TicketStatus.Closed or TicketStatus.Resolved &&
                (t.ClosedAt ?? t.ResolvedAt) >= monthStart),
            features.SlaOverdue ? tickets.Count(t => t.IsOverdue) : 0,
            tickets.Count(t => t.Status == TicketStatus.WaitingClient),
            tickets.GroupBy(t => t.Category.ToString()).ToDictionary(g => g.Key, g => g.Count()),
            tickets.GroupBy(t => t.Priority.ToString()).ToDictionary(g => g.Key, g => g.Count()),
            tickets.GroupBy(t => t.Status.ToString()).ToDictionary(g => g.Key, g => g.Count()));
    }
}
