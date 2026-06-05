using GestaoChamados.Application.Dtos;
using GestaoChamados.Domain.Enums;
using GestaoChamados.Infrastructure.Reports;
using GestaoChamados.Infrastructure.Services;

namespace GestaoChamados.Tests;

public class UserAdminServiceTests
{
    [Fact]
    public async Task CreateAsync_rejects_duplicate_email()
    {
        await using var db = TestDb.Create();
        TestDb.AddUser(db, "existing@test.local");
        var svc = new UserAdminService(db);

        var (user, error) = await svc.CreateAsync(new CreateUserRequest(
            "Novo", "existing@test.local", "Senha@123", UserRole.Requester, DemoScenario.Complete));

        Assert.Null(user);
        Assert.Equal("E-mail já cadastrado.", error);
    }

    [Fact]
    public async Task CreateAsync_creates_user_with_hashed_password()
    {
        await using var db = TestDb.Create();
        var svc = new UserAdminService(db);

        var (user, error) = await svc.CreateAsync(new CreateUserRequest(
            "Novo User", "novo@test.local", "Senha@123", UserRole.Attendant, DemoScenario.Recommended));

        Assert.Null(error);
        Assert.NotNull(user);
        Assert.True(BCrypt.Net.BCrypt.Verify("Senha@123", user!.PasswordHash));
    }

    [Fact]
    public async Task UpdateAsync_reactivates_deleted_user()
    {
        await using var db = TestDb.Create();
        var existing = TestDb.AddUser(db, "del@test.local");
        existing.IsDeleted = true;
        await db.SaveChangesAsync();

        var svc = new UserAdminService(db);
        var (user, error) = await svc.UpdateAsync(existing.Id, new UpdateUserRequest(
            existing.Name, existing.Email, UserRole.Requester, DemoScenario.Complete, Reactivate: true));

        Assert.Null(error);
        Assert.False(user!.IsDeleted);
    }

    [Fact]
    public async Task ListAssigneesAsync_returns_attendants_only()
    {
        await using var db = TestDb.Create();
        TestDb.AddUser(db, "atendente@test.local", UserRole.Attendant);
        var svc = new UserAdminService(db);

        var list = await svc.ListAssigneesAsync();
        Assert.Single(list);
    }
}

public class TicketReportPdfGeneratorTests
{
    [Fact]
    public void Generate_returns_non_empty_pdf()
    {
        var data = new TicketReportData
        {
            Total = 5,
            Open = 2,
            Closed = 3,
            Cancelled = 0,
            AvgResolutionHours = 12.5,
            ByStatus = new Dictionary<string, int> { ["Open"] = 2, ["Closed"] = 3 },
            ByPriority = new Dictionary<string, int> { ["High"] = 1 }
        };

        var pdf = TicketReportPdfGenerator.Generate(data);
        Assert.NotEmpty(pdf);
        Assert.Equal(0x25, pdf[0]); // PDF magic %
    }

    [Fact]
    public void FromTickets_calculates_metrics()
    {
        var userId = Guid.NewGuid();
        var tickets = new[]
        {
            new GestaoChamados.Domain.Entities.Ticket
            {
                Id = Guid.NewGuid(),
                Number = 1,
                Title = "A",
                Description = "x",
                Category = TicketCategory.General,
                Priority = TicketPriority.Low,
                Status = TicketStatus.Open,
                RequesterId = userId,
                OpenedAt = DateTime.UtcNow.AddHours(-10)
            },
            new GestaoChamados.Domain.Entities.Ticket
            {
                Id = Guid.NewGuid(),
                Number = 2,
                Title = "B",
                Description = "x",
                Category = TicketCategory.General,
                Priority = TicketPriority.High,
                Status = TicketStatus.Closed,
                RequesterId = userId,
                OpenedAt = DateTime.UtcNow.AddHours(-20),
                ClosedAt = DateTime.UtcNow.AddHours(-5)
            }
        };

        var report = TicketReportPdfGenerator.FromTickets(tickets);
        Assert.Equal(2, report.Total);
        Assert.Equal(1, report.Open);
        Assert.Equal(1, report.Closed);
    }
}
