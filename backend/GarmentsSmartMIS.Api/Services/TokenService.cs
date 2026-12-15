using System.Security.Claims;
using System.Text;
using GarmentsSmartMIS.Api.Models;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;

namespace GarmentsSmartMIS.Api.Services;

public class TokenService(IConfiguration config)
{
    public (string Token, DateTime ExpiresAtUtc) Create(AppUser user, string fullName)
    {
        var expires = DateTime.UtcNow.AddMinutes(config.GetValue("Jwt:ExpiryMinutes", 480));
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(config["Jwt:Key"]!));

        var descriptor = new SecurityTokenDescriptor
        {
            Issuer = config["Jwt:Issuer"],
            Audience = config["Jwt:Audience"],
            Expires = expires,
            Subject = new ClaimsIdentity(
            [
                new Claim("sub", user.EmployeeId),
                new Claim("name", fullName),
                new Claim("email", user.Email),
                new Claim("role", user.Role)
            ]),
            SigningCredentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256)
        };

        return (new JsonWebTokenHandler().CreateToken(descriptor), expires);
    }
}
