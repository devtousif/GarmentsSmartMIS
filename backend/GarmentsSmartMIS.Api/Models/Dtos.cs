using System.ComponentModel.DataAnnotations;

namespace GarmentsSmartMIS.Api.Models;

/* ---------- Auth & users ---------- */
public record LoginRequest([Required] string Login, [Required] string Password);

public record UserDto(
    string EmployeeId, string FullName, string Email, string Role, string Department,
    string Designation, string AssignedBlock, string PhoneNumber, bool IsActive, DateTime? LastLoginAt);

public record LoginResponse(string Token, DateTime ExpiresAtUtc, UserDto User);

public record CreateUserRequest(
    [RegularExpression(@"^2053\d{4}$", ErrorMessage = "EmployeeId must be 8 digits starting with 2053.")] string? EmployeeId,
    [StringLength(100)] string? FullName,
    string? Department,
    [StringLength(60)] string? Designation,
    string? AssignedBlock,
    [StringLength(20)] string? PhoneNumber,
    [Required, EmailAddress, StringLength(150)] string Email,
    [Required, StringLength(100, MinimumLength = 8)] string Password,
    [Required] string Role);

public record UpdateUserRequest(string? Role, string? AssignedBlock);

public record SetActiveRequest([Required] bool? IsActive);

/* ---------- Production ---------- */
public record LogOutputRequest(
    [Range(1, 9)] int WorkCenterId,
    [Range(1, int.MaxValue)] int LineId,
    [Range(1, 12)] byte HourSlot,
    [Range(1, 100000)] int TargetQty,
    [Range(0, 100000)] int ProducedQty,
    [Range(0, 1000000)] int WipQty,
    [Range(0, 100000)] int DefectQty);

public record LogDto(
    long LogId, int WorkCenterId, string WorkCenter, int LineId, string LineCode, string Block,
    DateOnly LogDate, byte HourSlot, int TargetQty, int ProducedQty, int WipQty, int DefectQty,
    decimal? EfficiencyPct, string LoggedBy, DateTime LoggedAt);

public record BlockMetric(
    string BlockCode, string NameBn, int FloorNo, int TargetQty, int ProducedQty, int WipQty,
    int DefectQty, decimal EfficiencyPct, int ActiveLines);

public record WorkCenterMetric(
    int WorkCenterId, string Code, string Name, string NameBn, string Category, int FlowOrder,
    int TargetQty, int ProducedQty, int WipQty, int DefectQty, decimal EfficiencyPct);

public record DeviceMetric(string DeviceType, int Total, int Active, int Reserve, int Assigned);

public record DashboardDto(
    DateOnly? ProductionDate, string? SelectedBlock,
    IReadOnlyList<BlockMetric> Blocks,
    IReadOnlyList<WorkCenterMetric> WorkCenters,
    IReadOnlyList<DeviceMetric> Devices,
    IReadOnlyList<RouterDto> OverloadedRouters,
    int OpenAgendas, int BlockedAgendas);

/* ---------- Devices ---------- */
public record DeviceDto(
    int DeviceId, string AssetTag, string DeviceType, string Status,
    string? AssignedEmployeeId, string? AssignedEmployeeName,
    string Block, string? LineCode, string? WorkCenter,
    bool? HasRemote, bool? HasMouse, bool? HasKeyboard, DateTime UpdatedAt);

public record PagedResult<T>(IReadOnlyList<T> Items, int Total, int Page, int PageSize);

/// <summary>EmployeeId: null = leave as is, "" = unassign. Status: null = leave as is.</summary>
public record AssignDeviceRequest(string? EmployeeId, string? Status);

public record PeripheralsRequest(bool? HasRemote, bool? HasMouse, bool? HasKeyboard);

/* ---------- Network ---------- */
public record RouterDto(
    int RouterId, string RouterName, string Block, string LocationNote, int BandwidthMbps,
    string FrequencyBand, int ChannelNo, int ConnectedDevicesCount, decimal StabilityPct,
    string Status, DateTime? LastRebalancedAt);

public record RebalanceResult(int MovedDevices, IReadOnlyList<RouterDto> UpdatedRouters);

/* ---------- Agendas ---------- */
public record AgendaDto(
    int AgendaId, string Team, string Title, string? Description, string Priority, string Status,
    string? BlockerNote, string AssignedEmployeeId, string? AssignedEmployeeName,
    string Block, DateOnly DueDate, DateTime UpdatedAt);

public record CreateAgendaRequest(
    [Required] string Team,
    [Required, StringLength(150)] string Title,
    [StringLength(500)] string? Description,
    [Required] string Priority,
    string? Status,
    [StringLength(300)] string? BlockerNote,
    [Required] string AssignedEmployeeId,
    [Required] string Block,
    [Required] DateOnly? DueDate);

public record UpdateAgendaRequest(
    string? Team,
    [StringLength(150)] string? Title,
    [StringLength(500)] string? Description,
    string? Priority,
    string? Status,
    [StringLength(300)] string? BlockerNote,
    string? AssignedEmployeeId,
    string? Block,
    DateOnly? DueDate);

public record EmployeeOption(string EmployeeId, string FullName, string Department, string AssignedBlock);
