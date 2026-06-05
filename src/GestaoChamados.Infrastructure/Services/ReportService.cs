using GestaoChamados.Application.Dtos;
using GestaoChamados.Domain.Entities;
using GestaoChamados.Domain.Enums;
using GestaoChamados.Infrastructure.Data;
using GestaoChamados.Infrastructure.Security;
using Microsoft.EntityFrameworkCore;

namespace GestaoChamados.Infrastructure.Services;

public class ReportService(AppDbContext db)
{
    public async Task<ReportsOverviewDto> GetOverviewAsync(UserClaims user, CancellationToken ct)
    {
        var clientTickets = await LoadClientScopedTicketsAsync(user, ct);
        var clients = BuildClientGroups(clientTickets, user.Role);

        var analysts = user.Role switch
        {
            UserRole.Requester => Array.Empty<AnalystReportRowDto>(),
            UserRole.Attendant => [await BuildAnalystRowAsync(user.Id, ct)],
            UserRole.Admin => await BuildAllAnalystRowsAsync(ct),
            _ => Array.Empty<AnalystReportRowDto>()
        };

        return new ReportsOverviewDto(clients, analysts);
    }

    public async Task<IReadOnlyList<Ticket>> GetPdfTicketsAsync(UserClaims user, CancellationToken ct)
    {
        var query = db.Tickets.AsNoTracking();

        return user.Role switch
        {
            UserRole.Admin => await query.ToListAsync(ct),
            UserRole.Attendant => await query.Where(t => t.AssigneeId == user.Id).ToListAsync(ct),
            UserRole.Requester => await query.Where(t => t.RequesterId == user.Id).ToListAsync(ct),
            _ => []
        };
    }

    private async Task<List<TicketReportRow>> LoadClientScopedTicketsAsync(UserClaims user, CancellationToken ct)
    {
        var query = db.Tickets.AsNoTracking()
            .Include(t => t.Requester)
            .Include(t => t.Assignee)
            .AsQueryable();

        query = user.Role switch
        {
            UserRole.Admin => query,
            UserRole.Attendant => query.Where(t => t.AssigneeId == user.Id),
            UserRole.Requester => query.Where(t => t.RequesterId == user.Id),
            _ => query.Where(_ => false)
        };

        var tickets = await query.OrderByDescending(t => t.OpenedAt).ToListAsync(ct);
        return tickets.Select(t => new TicketReportRow(t, t.Requester, t.Assignee)).ToList();
    }

    private static IReadOnlyList<ClientReportGroupDto> BuildClientGroups(
        IReadOnlyList<TicketReportRow> scopedTickets,
        UserRole role)
    {
        if (scopedTickets.Count == 0)
            return [];

        IEnumerable<IGrouping<string, TicketReportRow>> groups;

        if (role == UserRole.Admin)
        {
            groups = scopedTickets.GroupBy(t => ClientGroupKey(t.Requester));
        }
        else if (role == UserRole.Attendant)
        {
            groups = scopedTickets.GroupBy(t => ClientGroupKey(t.Requester));
        }
        else
        {
            groups = scopedTickets.GroupBy(t => ClientGroupKey(t.Requester));
        }

        return groups
            .Select(g =>
            {
                var sample = g.First();
                var requester = sample.Requester;
                return new ClientReportGroupDto(
                    requester.ClientDocumentType?.ToString() ?? "NaoInformado",
                    requester.ClientDocumentNumber ?? requester.Id.ToString(),
                    requester.OrganizationName ?? requester.Name,
                    g.Count(t => IsOpen(t.Ticket.Status)),
                    g.Count(t => IsInProgress(t.Ticket.Status)),
                    g.Count(t => IsResolved(t.Ticket.Status)),
                    g.Count(),
                    g.Select(t => new ClientReportTicketDto(
                        t.Ticket.Id,
                        t.Ticket.Number,
                        t.Ticket.Title,
                        t.Ticket.Status,
                        t.Ticket.Priority,
                        t.Ticket.OpenedAt,
                        t.Assignee?.Name)).ToList());
            })
            .OrderBy(g => g.OrganizationName)
            .ToList();
    }

    private async Task<AnalystReportRowDto> BuildAnalystRowAsync(Guid analystId, CancellationToken ct)
    {
        var analyst = await db.Users.AsNoTracking().FirstAsync(u => u.Id == analystId, ct);
        var tickets = await db.Tickets.AsNoTracking()
            .Where(t => t.AssigneeId == analystId)
            .ToListAsync(ct);

        return ToAnalystRow(analyst, tickets);
    }

    private async Task<IReadOnlyList<AnalystReportRowDto>> BuildAllAnalystRowsAsync(CancellationToken ct)
    {
        var attendants = await db.Users.AsNoTracking()
            .Where(u => u.Role == UserRole.Attendant)
            .OrderBy(u => u.Name)
            .ToListAsync(ct);

        var tickets = await db.Tickets.AsNoTracking()
            .Where(t => t.AssigneeId != null)
            .ToListAsync(ct);

        return attendants
            .Select(a => ToAnalystRow(a, tickets.Where(t => t.AssigneeId == a.Id).ToList()))
            .Where(r => r.TotalCount > 0)
            .ToList();
    }

    private static AnalystReportRowDto ToAnalystRow(User analyst, IReadOnlyList<Ticket> tickets) =>
        new(
            analyst.Id,
            analyst.Name,
            tickets.Count(t => IsOpen(t.Status)),
            tickets.Count(t => IsInProgress(t.Status)),
            tickets.Count(t => IsResolved(t.Status)),
            tickets.Count);

    private static string ClientGroupKey(User requester) =>
        !string.IsNullOrWhiteSpace(requester.ClientDocumentNumber)
            ? $"{requester.ClientDocumentType}:{requester.ClientDocumentNumber.Trim()}"
            : $"user:{requester.Id}";

    private static bool IsOpen(TicketStatus status) => status == TicketStatus.Open;

    private static bool IsInProgress(TicketStatus status) =>
        status is TicketStatus.InAnalysis or TicketStatus.InProgress or TicketStatus.WaitingClient;

    private static bool IsResolved(TicketStatus status) =>
        status is TicketStatus.Resolved or TicketStatus.Closed;

    private sealed record TicketReportRow(Ticket Ticket, User Requester, User? Assignee);
}
