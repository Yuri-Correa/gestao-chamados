using System.Net.Http.Headers;
using System.Net.Http.Json;
using GestaoChamados.Infrastructure.Seed;

namespace GestaoChamados.Tests;

public class TicketsIntegrationTests : IClassFixture<GestaoChamadosWebApplicationFactory>
{
    private readonly HttpClient _client;

    public TicketsIntegrationTests(GestaoChamadosWebApplicationFactory factory) =>
        _client = factory.CreateClient();

    [Fact]
    public async Task Create_and_list_ticket_as_requester()
    {
        var token = await LoginAsync("solicitante.completo@demo.local");
        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);

        var create = await _client.PostAsJsonAsync("/api/v1/tickets", new
        {
            title = "Teste integração",
            description = "Chamado criado pelo teste",
            category = "General",
            priority = "Medium"
        });
        create.EnsureSuccessStatusCode();

        var list = await _client.GetAsync("/api/v1/tickets?search=integração");
        list.EnsureSuccessStatusCode();
        var tickets = await list.Content.ReadFromJsonAsync<List<TicketPayload>>();
        Assert.NotNull(tickets);
        Assert.Contains(tickets, t => t.Title.Contains("integração"));
    }

    [Fact]
    public async Task List_supports_category_filter()
    {
        var token = await LoginAsync("admin.completo@demo.local");
        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);

        var response = await _client.GetAsync("/api/v1/tickets?category=System");
        response.EnsureSuccessStatusCode();
        var tickets = await response.Content.ReadFromJsonAsync<List<TicketPayload>>();
        Assert.NotNull(tickets);
        Assert.All(tickets, t => Assert.Equal("System", t.Category));
    }

    private async Task<string> LoginAsync(string email)
    {
        var response = await _client.PostAsJsonAsync("/api/v1/auth/login", new
        {
            email,
            password = DemoDataSeeder.DemoPassword
        });
        response.EnsureSuccessStatusCode();
        var body = await response.Content.ReadFromJsonAsync<LoginPayload>();
        return body!.Token;
    }

    private sealed record LoginPayload(string Token);
    private sealed record TicketPayload(string Title, string Category);
}
