using System.Net.Http.Headers;
using System.Net.Http.Json;
using GestaoChamados.Infrastructure.Seed;

namespace GestaoChamados.Tests;

public class AuthIntegrationTests : IClassFixture<GestaoChamadosWebApplicationFactory>
{
    private readonly HttpClient _client;

    public AuthIntegrationTests(GestaoChamadosWebApplicationFactory factory) =>
        _client = factory.CreateClient();

    [Fact]
    public async Task Login_returns_token_for_demo_admin()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/auth/login", new
        {
            email = "admin.completo@demo.local",
            password = DemoDataSeeder.DemoPassword
        });

        response.EnsureSuccessStatusCode();
        var body = await response.Content.ReadFromJsonAsync<LoginPayload>();
        Assert.False(string.IsNullOrWhiteSpace(body?.Token));
    }

    [Fact]
    public async Task Login_rejects_invalid_password()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/auth/login", new
        {
            email = "admin.completo@demo.local",
            password = "wrong"
        });

        Assert.Equal(System.Net.HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Me_returns_user_after_login()
    {
        var token = await LoginAsync("admin.completo@demo.local");
        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);

        var response = await _client.GetAsync("/api/v1/auth/me");
        response.EnsureSuccessStatusCode();
        var me = await response.Content.ReadFromJsonAsync<MePayload>();
        Assert.Equal("admin.completo@demo.local", me?.Email);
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
    private sealed record MePayload(string Email);
}
