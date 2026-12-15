using GarmentsSmartMIS.Api.Data;
using GarmentsSmartMIS.Api.Models;
using GarmentsSmartMIS.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

namespace GarmentsSmartMIS.Api.Controllers;

[ApiController]
[Route("api/auth")]
[Authorize]
public class AuthController(
    ApplicationDbContext db, TokenService tokens, IPasswordHasher<AppUser> hasher) : ControllerBase
{
    private string CurrentEmployeeId => User.FindFirst("sub")!.Value;

    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting("login")]
    public async Task<ActionResult<LoginResponse>> Login(LoginRequest request)
    {
        var login = request.Login.Trim();
        var query = db.Users.Include(u => u.Employee);
        var user = login.Contains('@')
            ? await query.FirstOrDefaultAsync(u => u.Email == login)
            : await query.FirstOrDefaultAsync(u => u.EmployeeId == login);

        // Same answer for unknown, inactive and wrong password, so accounts cannot be probed.
        if (user is null || !user.IsActive ||
            hasher.VerifyHashedPassword(user, user.PasswordHash, request.Password) == PasswordVerificationResult.Failed)
            return Problem("Invalid Employee ID/email or password.", statusCode: 401);

        user.LastLoginAt = DateTime.Now;
        await db.SaveChangesAsync();

        var (token, expires) = tokens.Create(user, user.Employee!.FullName);
        return new LoginResponse(token, expires, ToDto(user));
    }

    [HttpGet("me")]
    public async Task<ActionResult<UserDto>> Me() => await Find(CurrentEmployeeId);

    [HttpGet("users")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<ActionResult<List<UserDto>>> GetUsers()
    {
        var users = await db.Users.AsNoTracking().Include(u => u.Employee)
            .OrderBy(u => u.EmployeeId).ToListAsync();
        return users.Select(ToDto).ToList();
    }

    [HttpGet("users/{employeeId}")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<ActionResult<UserDto>> GetUser(string employeeId) => await Find(employeeId);

    /// <summary>Creates a login for an existing employee, or creates the employee as well.</summary>
    [HttpPost("users")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<ActionResult<UserDto>> CreateUser(CreateUserRequest r)
    {
        if (!Roles.All.Contains(r.Role)) return Problem("Unknown role.", statusCode: 400);

        var email = r.Email.Trim();
        if (await db.Users.AnyAsync(u => u.Email == email))
            return Problem("Email is already in use.", statusCode: 409);

        var employeeId = r.EmployeeId;
        if (string.IsNullOrEmpty(employeeId))
        {
            var max = await db.Employees.MaxAsync(e => (string?)e.EmployeeId);
            employeeId = (int.Parse(max ?? "20530000") + 1).ToString();
        }

        if (await db.Users.AnyAsync(u => u.EmployeeId == employeeId))
            return Problem($"Employee {employeeId} already has a login.", statusCode: 409);

        var employee = await db.Employees.FindAsync(employeeId);
        if (employee is null)
        {
            if (string.IsNullOrWhiteSpace(r.FullName) || string.IsNullOrWhiteSpace(r.Designation) ||
                !Lookup.Departments.Contains(r.Department) || !Lookup.Blocks.Contains(r.AssignedBlock))
                return Problem("A new employee needs FullName, Designation, a valid Department and AssignedBlock.", statusCode: 400);

            employee = new Employee
            {
                EmployeeId = employeeId,
                FullName = r.FullName.Trim(),
                Department = r.Department!,
                Designation = r.Designation.Trim(),
                AssignedBlock = r.AssignedBlock!,
                PhoneNumber = r.PhoneNumber?.Trim() ?? ""
            };
            db.Employees.Add(employee);
        }

        var user = new AppUser { EmployeeId = employeeId, Email = email, Role = r.Role, Employee = employee };
        user.PasswordHash = hasher.HashPassword(user, r.Password);
        db.Users.Add(user);
        await db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetUser), new { employeeId }, ToDto(user));
    }

    [HttpPut("users/{employeeId}")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<ActionResult<UserDto>> UpdateUser(string employeeId, UpdateUserRequest r)
    {
        var user = await db.Users.Include(u => u.Employee).FirstOrDefaultAsync(u => u.EmployeeId == employeeId);
        if (user is null) return NotFound();

        if (r.Role is not null)
        {
            if (!Roles.All.Contains(r.Role)) return Problem("Unknown role.", statusCode: 400);
            if (employeeId == CurrentEmployeeId && r.Role != user.Role)
                return Problem("You cannot change your own role.", statusCode: 400);
            user.Role = r.Role;
        }
        if (r.AssignedBlock is not null)
        {
            if (!Lookup.Blocks.Contains(r.AssignedBlock)) return Problem("Unknown block.", statusCode: 400);
            user.Employee!.AssignedBlock = r.AssignedBlock;
        }

        await db.SaveChangesAsync();
        return ToDto(user);
    }

    [HttpPatch("users/{employeeId}/status")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<ActionResult<UserDto>> SetStatus(string employeeId, SetActiveRequest r)
    {
        var user = await db.Users.Include(u => u.Employee).FirstOrDefaultAsync(u => u.EmployeeId == employeeId);
        if (user is null) return NotFound();
        if (employeeId == CurrentEmployeeId && r.IsActive == false)
            return Problem("You cannot deactivate your own account.", statusCode: 400);

        user.IsActive = r.IsActive!.Value;
        await db.SaveChangesAsync();
        return ToDto(user);
    }

    private async Task<ActionResult<UserDto>> Find(string employeeId)
    {
        var user = await db.Users.AsNoTracking().Include(u => u.Employee)
            .FirstOrDefaultAsync(u => u.EmployeeId == employeeId);
        return user is null ? NotFound() : ToDto(user);
    }

    private static UserDto ToDto(AppUser u) => new(
        u.EmployeeId, u.Employee!.FullName, u.Email, u.Role, u.Employee.Department,
        u.Employee.Designation, u.Employee.AssignedBlock, u.Employee.PhoneNumber, u.IsActive, u.LastLoginAt);
}
