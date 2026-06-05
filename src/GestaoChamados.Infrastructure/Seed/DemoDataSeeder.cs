using GestaoChamados.Domain.Entities;
using GestaoChamados.Domain.Enums;
using GestaoChamados.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace GestaoChamados.Infrastructure.Seed;

public static class DemoDataSeeder
{
    public const string DemoPassword = "Demo@123";

    public static async Task SeedAsync(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        if (db.Database.IsRelational())
            await db.Database.MigrateAsync();
        else
            await db.Database.EnsureCreatedAsync();

        if (await db.Users.AnyAsync())
            return;

        var hash = BCrypt.Net.BCrypt.HashPassword(DemoPassword);

        var users = CreateDemoUsers(hash);
        db.Users.AddRange(users);
        await db.SaveChangesAsync();

        db.SlaSettings.AddRange(
            new SlaSetting { Priority = TicketPriority.Low, Hours = 72 },
            new SlaSetting { Priority = TicketPriority.Medium, Hours = 48 },
            new SlaSetting { Priority = TicketPriority.High, Hours = 24 },
            new SlaSetting { Priority = TicketPriority.Critical, Hours = 4 });

        db.PrivacyPolicies.Add(new PrivacyPolicy
        {
            Content = "Política de privacidade demo. Tratamos e-mail e nome apenas para operação do sistema de chamados interno."
        });

        await db.SaveChangesAsync();

        var tickets = CreateSampleTickets(users);
        db.Tickets.AddRange(tickets);
        await db.SaveChangesAsync();

        foreach (var ticket in tickets)
        {
            db.TicketHistories.Add(new TicketHistory
            {
                Id = Guid.NewGuid(),
                TicketId = ticket.Id,
                UserId = ticket.RequesterId,
                Action = "created",
                NewValue = ticket.Title
            });
        }

        await db.SaveChangesAsync();
    }

    private static List<User> CreateDemoUsers(string hash)
    {
        var list = new List<User>();

        foreach (var scenario in Enum.GetValues<DemoScenario>())
        {
            var suffix = scenario switch
            {
                DemoScenario.Essential => "essencial",
                DemoScenario.Recommended => "recomendado",
                DemoScenario.Complete => "completo",
                _ => "completo"
            };

            list.Add(MakeUser($"Admin {TitleCase(suffix)}", $"admin.{suffix}@demo.local", UserRole.Admin, scenario, hash));
            list.Add(MakeUser($"Atendente {TitleCase(suffix)}", $"atendente.{suffix}@demo.local", UserRole.Attendant, scenario, hash));
            list.Add(MakeUser($"Solicitante {TitleCase(suffix)}", $"solicitante.{suffix}@demo.local", UserRole.Requester, scenario, hash));
        }

        return list;
    }

    private static User MakeUser(string name, string email, UserRole role, DemoScenario scenario, string hash) => new()
    {
        Id = Guid.NewGuid(),
        Name = name,
        Email = email,
        PasswordHash = hash,
        Role = role,
        DemoScenario = scenario,
        ConsentGiven = scenario == DemoScenario.Complete
    };

    private static List<Ticket> CreateSampleTickets(List<User> users)
    {
        var tickets = new List<Ticket>();
        var number = 1000;

        foreach (var scenario in Enum.GetValues<DemoScenario>())
        {
            var requester = users.First(u => u.Role == UserRole.Requester && u.DemoScenario == scenario);
            var attendant = users.First(u => u.Role == UserRole.Attendant && u.DemoScenario == scenario);

            tickets.Add(new Ticket
            {
                Id = Guid.NewGuid(),
                Number = ++number,
                Title = $"[{scenario}] Acesso ao sistema indisponível",
                Description = "Usuário não consegue autenticar após troca de senha.",
                Category = TicketCategory.Access,
                Priority = TicketPriority.High,
                Status = TicketStatus.InProgress,
                RequesterId = requester.Id,
                AssigneeId = attendant.Id,
                OpenedAt = DateTime.UtcNow.AddHours(-(int)scenario * 10 - 12)
            });

            tickets.Add(new Ticket
            {
                Id = Guid.NewGuid(),
                Number = ++number,
                Title = $"[{scenario}] Solicitação de novo equipamento",
                Description = "Notebook para novo colaborador do financeiro.",
                Category = TicketCategory.General,
                Priority = TicketPriority.Medium,
                Status = TicketStatus.Open,
                RequesterId = requester.Id,
                OpenedAt = DateTime.UtcNow.AddHours(-6)
            });
        }

        return tickets;
    }

    private static string TitleCase(string value) =>
        char.ToUpper(value[0]) + value[1..];
}
