using Microsoft.OpenApi;

namespace GarmentsSmartMIS.Api.Configuration;

public static class SwaggerConfiguration
{
    public static IServiceCollection AddSmartMisSwagger(this IServiceCollection services)
    {
        services.AddEndpointsApiExplorer();
        services.AddSwaggerGen(options =>
        {
            options.SwaggerDoc("v1", new OpenApiInfo
            {
                Title = "Garments Smart MIS API",
                Version = "v1",
                Description = "Sign in with POST /api/auth/login, then click Authorize and paste the token."
            });

            options.AddSecurityDefinition("bearer", new OpenApiSecurityScheme
            {
                Type = SecuritySchemeType.Http,
                Scheme = "bearer",
                BearerFormat = "JWT",
                Description = "Paste the token only (without the word Bearer)."
            });

            options.AddSecurityRequirement(document => new OpenApiSecurityRequirement
            {
                [new OpenApiSecuritySchemeReference("bearer", document)] = []
            });
        });
        return services;
    }

    public static WebApplication UseSmartMisSwagger(this WebApplication app)
    {
        app.UseSwagger();
        app.UseSwaggerUI(o => o.SwaggerEndpoint("/swagger/v1/swagger.json", "Garments Smart MIS v1"));
        return app;
    }
}
