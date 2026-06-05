using GestaoChamados.Application.Dtos;
using GestaoChamados.Domain.Entities;
using GestaoChamados.Domain.Enums;
using GestaoChamados.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace GestaoChamados.Infrastructure.Services;

public class UserAdminService(AppDbContext db)
{
    public async Task<IReadOnlyList<AssigneeOptionDto>> ListAssigneesAsync(CancellationToken ct = default) =>
        await db.Users
            .Where(u => u.Role == UserRole.Attendant)
            .OrderBy(u => u.Name)
            .Select(u => new AssigneeOptionDto(u.Id, u.Name))
            .ToListAsync(ct);

    public async Task<(User? User, string? Error)> CreateAsync(CreateUserRequest req, CancellationToken ct = default)
    {
        var email = req.Email.Trim().ToLowerInvariant();
        if (await db.Users.IgnoreQueryFilters().AnyAsync(u => u.Email == email, ct))
            return (null, "E-mail já cadastrado.");

        if (string.IsNullOrWhiteSpace(req.Password) || req.Password.Length < 6)
            return (null, "Senha deve ter ao menos 6 caracteres.");

        var user = new User
        {
            Id = Guid.NewGuid(),
            Name = req.Name.Trim(),
            Email = email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(req.Password),
            Role = req.Role,
            DemoScenario = req.DemoScenario,
            ConsentGiven = req.DemoScenario == DemoScenario.Complete
        };

        db.Users.Add(user);
        await db.SaveChangesAsync(ct);
        return (user, null);
    }

    public async Task<(User? User, string? Error)> UpdateAsync(Guid id, UpdateUserRequest req, CancellationToken ct = default)
    {
        var user = await db.Users.IgnoreQueryFilters().FirstOrDefaultAsync(u => u.Id == id, ct);
        if (user is null)
            return (null, "Usuário não encontrado.");

        var email = req.Email.Trim().ToLowerInvariant();
        if (await db.Users.IgnoreQueryFilters().AnyAsync(u => u.Email == email && u.Id != id, ct))
            return (null, "E-mail já cadastrado.");

        user.Name = req.Name.Trim();
        user.Email = email;
        user.Role = req.Role;
        user.DemoScenario = req.DemoScenario;
        user.ConsentGiven = req.DemoScenario == DemoScenario.Complete;

        if (req.Reactivate && user.IsDeleted)
        {
            user.IsDeleted = false;
            user.DeletedAt = null;
        }

        await db.SaveChangesAsync(ct);
        return (user, null);
    }
}
