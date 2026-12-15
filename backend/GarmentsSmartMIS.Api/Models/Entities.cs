namespace GarmentsSmartMIS.Api.Models;

public static class Roles
{
    public const string Admin = "Admin";
    public const string ME = "ME";
    public const string SM = "SM";
    public const string Network = "Network";
    public const string Supervisor = "Supervisor";
    public const string Operator = "Operator";

    public static readonly string[] All = [Admin, ME, SM, Network, Supervisor, Operator];
}

public static class Lookup
{
    public static readonly string[] Blocks = ["Block-A", "Block-B"];
    public static readonly string[] Departments =
        ["Management", "ME-KSI-21", "SM Team", "Network Team", "Sewing", "Cutting", "FQC", "Dry Room", "Maintenance", "CWS"];
    public static readonly string[] Teams = ["ME-KSI-21", "SM Team", "Network Team"];
    public static readonly string[] Priorities = ["Low", "Medium", "High", "Critical"];
    public static readonly string[] AgendaStatuses = ["Pending", "InProgress", "Blocked", "Done"];
    public static readonly string[] DeviceStatuses = ["ActiveOnFloor", "ReserveBuffer"];
    public static readonly string[] AssignableDeviceTypes = ["Tab", "Tracki8", "Maintaini8"];
}

public class Employee
{
    public string EmployeeId { get; set; } = "";
    public string FullName { get; set; } = "";
    public string Department { get; set; } = "";
    public string Designation { get; set; } = "";
    public string AssignedBlock { get; set; } = "";
    public string PhoneNumber { get; set; } = "";
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.Now;
}

public class AppUser
{
    public int UserId { get; set; }
    public string EmployeeId { get; set; } = "";
    public string Email { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public string Role { get; set; } = Roles.Operator;
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.Now;
    public DateTime? LastLoginAt { get; set; }
    public Employee? Employee { get; set; }
}

public class ProductionBlock
{
    public int BlockId { get; set; }
    public string BlockCode { get; set; } = "";
    public string NameBn { get; set; } = "";
    public int FloorNo { get; set; }
}

public class WorkCenter
{
    public int WorkCenterId { get; set; }
    public string Code { get; set; } = "";
    public string Name { get; set; } = "";
    public string NameBn { get; set; } = "";
    public string Category { get; set; } = "";
    public int FlowOrder { get; set; }
}

public class WifiRouter
{
    public int RouterId { get; set; }
    public string RouterName { get; set; } = "";
    public int BlockId { get; set; }
    public string LocationNote { get; set; } = "";
    public int BandwidthMbps { get; set; }
    public string FrequencyBand { get; set; } = "";
    public int ChannelNo { get; set; }
    public int ConnectedDevicesCount { get; set; }
    public decimal StabilityPct { get; set; }
    public string Status { get; private set; } = "";      // computed by SQL Server
    public DateTime? LastRebalancedAt { get; set; }
    public ProductionBlock? Block { get; set; }
}

public class ProductionLine
{
    public int LineId { get; set; }
    public string LineCode { get; set; } = "";
    public int BlockId { get; set; }
    public string LineType { get; set; } = "";
    public bool IsActive { get; set; } = true;
    public ProductionBlock? Block { get; set; }
}

public class FloorDevice
{
    public int DeviceId { get; set; }
    public string AssetTag { get; set; } = "";
    public string DeviceType { get; set; } = "";
    public string Status { get; set; } = "";
    public string? AssignedEmployeeId { get; set; }
    public int BlockId { get; set; }
    public int? LineId { get; set; }
    public int? WorkCenterId { get; set; }
    public bool? HasRemote { get; set; }
    public bool? HasMouse { get; set; }
    public bool? HasKeyboard { get; set; }
    public DateTime UpdatedAt { get; set; } = DateTime.Now;
    public Employee? AssignedEmployee { get; set; }
    public ProductionBlock? Block { get; set; }
    public ProductionLine? Line { get; set; }
    public WorkCenter? WorkCenter { get; set; }
}

public class WorkCenterLiveLog
{
    public long LogId { get; set; }
    public int WorkCenterId { get; set; }
    public int LineId { get; set; }
    public DateOnly LogDate { get; set; }
    public byte HourSlot { get; set; }
    public int TargetQty { get; set; }
    public int ProducedQty { get; set; }
    public int WipQty { get; set; }
    public int DefectQty { get; set; }
    public decimal? EfficiencyPct { get; private set; }   // computed by SQL Server
    public string LoggedBy { get; set; } = "";
    public DateTime LoggedAt { get; set; } = DateTime.Now;
    public ProductionLine? Line { get; set; }
    public WorkCenter? WorkCenter { get; set; }
}

public class TeamAgenda
{
    public int AgendaId { get; set; }
    public string Team { get; set; } = "";
    public string Title { get; set; } = "";
    public string? Description { get; set; }
    public string Priority { get; set; } = "Medium";
    public string Status { get; set; } = "Pending";
    public string? BlockerNote { get; set; }
    public string AssignedEmployeeId { get; set; } = "";
    public int BlockId { get; set; }
    public DateOnly DueDate { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.Now;
    public DateTime UpdatedAt { get; set; } = DateTime.Now;
    public Employee? AssignedEmployee { get; set; }
    public ProductionBlock? Block { get; set; }
}
