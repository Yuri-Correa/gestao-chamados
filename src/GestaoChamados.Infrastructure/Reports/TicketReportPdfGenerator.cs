using GestaoChamados.Domain.Entities;
using GestaoChamados.Domain.Enums;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace GestaoChamados.Infrastructure.Reports;

public sealed class TicketReportData
{
    public int Total { get; init; }
    public int Open { get; init; }
    public int Closed { get; init; }
    public int Cancelled { get; init; }
    public double AvgResolutionHours { get; init; }
    public IReadOnlyDictionary<string, int> ByStatus { get; init; } = new Dictionary<string, int>();
    public IReadOnlyDictionary<string, int> ByPriority { get; init; } = new Dictionary<string, int>();
}

public static class TicketReportPdfGenerator
{
    static TicketReportPdfGenerator()
    {
        QuestPDF.Settings.License = LicenseType.Community;
    }

    public static byte[] Generate(TicketReportData data) =>
        Document.Create(document =>
        {
            document.Page(page =>
            {
                page.Margin(40);
                page.Size(PageSizes.A4);
                page.Header().Text("Relatório de Chamados").FontSize(20).Bold();
                page.Content().PaddingVertical(20).Column(col =>
                {
                    col.Spacing(8);
                    col.Item().Text($"Gerado em: {DateTime.UtcNow:dd/MM/yyyy HH:mm} UTC").FontSize(10);
                    col.Item().LineHorizontal(1);
                    col.Item().Text($"Total: {data.Total}");
                    col.Item().Text($"Abertos / em andamento: {data.Open}");
                    col.Item().Text($"Fechados / resolvidos: {data.Closed}");
                    col.Item().Text($"Cancelados: {data.Cancelled}");
                    col.Item().Text($"Tempo médio de resolução: {data.AvgResolutionHours:F1} h");
                    col.Item().PaddingTop(10).Text("Por status").Bold();
                    foreach (var (key, count) in data.ByStatus.OrderBy(x => x.Key))
                        col.Item().Text($"  {key}: {count}");
                    col.Item().PaddingTop(10).Text("Por prioridade").Bold();
                    foreach (var (key, count) in data.ByPriority.OrderBy(x => x.Key))
                        col.Item().Text($"  {key}: {count}");
                });
                page.Footer().AlignCenter().Text(x =>
                {
                    x.Span("Gestão de Chamados · ");
                    x.CurrentPageNumber();
                });
            });
        }).GeneratePdf();

    public static TicketReportData FromTickets(IReadOnlyList<Ticket> tickets)
    {
        var open = tickets.Count(t => t.Status is TicketStatus.Open or TicketStatus.InAnalysis
            or TicketStatus.InProgress or TicketStatus.WaitingClient);
        var closed = tickets.Count(t => t.Status is TicketStatus.Closed or TicketStatus.Resolved);
        var cancelled = tickets.Count(t => t.Status == TicketStatus.Cancelled);
        var resolved = tickets
            .Where(t => t.ResolvedAt.HasValue || t.ClosedAt.HasValue)
            .Select(t => ((t.ResolvedAt ?? t.ClosedAt)!.Value - t.OpenedAt).TotalHours)
            .ToList();

        return new TicketReportData
        {
            Total = tickets.Count,
            Open = open,
            Closed = closed,
            Cancelled = cancelled,
            AvgResolutionHours = resolved.Count > 0 ? resolved.Average() : 0,
            ByStatus = tickets.GroupBy(t => t.Status.ToString()).ToDictionary(g => g.Key, g => g.Count()),
            ByPriority = tickets.GroupBy(t => t.Priority.ToString()).ToDictionary(g => g.Key, g => g.Count())
        };
    }
}
