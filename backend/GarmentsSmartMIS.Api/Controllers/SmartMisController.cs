using System.Data;
using GarmentsSmartMIS.Api.Data;
using GarmentsSmartMIS.Api.Hubs;
using GarmentsSmartMIS.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

namespace GarmentsSmartMIS.Api.Controllers;

[ApiController]
[Route("api/mis")]
[Authorize]
public class SmartMisController(ApplicationDbContext db, IHubContext<MisHub, IMisClient> hub) : ControllerBase
{
    private const string DeviceEditors = "Admin,ME,SM,Supervisor";
    private const string NetworkEditors = "Admin,Network";
    private const string AgendaEditors = "Admin,ME,SM,Network,Supervisor";

    private const int HighLoadLimit = 35;   // matches the computed Status column
    private const int RebalanceTarget = 30;

    private string CurrentEmployeeId => User.FindFirst("sub")!.Value;

    /* ============================ Dashboard ============================ */

    [HttpGet("dashboard")]
    public async Task<ActionResult<DashboardDto>> Dashboard([FromQuery] string? block)
    {
        if (block is not null && !Lookup.Blocks.Contains(block)) return Problem("Unknown block.", statusCode: 400);

        var blocks = await db.ProductionBlocks.AsNoTracking().OrderBy(b => b.BlockId).ToListAsync();
        var centers = await db.WorkCenters.AsNoTracking().OrderBy(w => w.FlowOrder).ToListAsync();
        var lines = await db.ProductionLines.AsNoTracking().ToListAsync();

        // The most recent production day, so a freshly seeded database is never blank on a later date.
        var date = await db.WorkCenterLiveLogs.MaxAsync(l => (DateOnly?)l.LogDate);
        var logs = date is null
            ? new List<WorkCenterLiveLog>()
            : await db.WorkCenterLiveLogs.AsNoTracking().Where(l => l.LogDate == date).ToListAsync();

        var lineBlock = lines.ToDictionary(l => l.LineId, l => l.BlockId);

        var blockMetrics = blocks.Select(b =>
        {
            var own = logs.Where(l => lineBlock[l.LineId] == b.BlockId).ToList();
            return new BlockMetric(b.BlockCode, b.NameBn, b.FloorNo,
                own.Sum(l => l.TargetQty), own.Sum(l => l.ProducedQty), CurrentWip(own), own.Sum(l => l.DefectQty),
                Efficiency(own), lines.Count(l => l.BlockId == b.BlockId && l.IsActive));
        }).ToList();

        var selectedBlockId = blocks.FirstOrDefault(b => b.BlockCode == block)?.BlockId;
        var scoped = selectedBlockId is null ? logs : logs.Where(l => lineBlock[l.LineId] == selectedBlockId).ToList();

        var centerMetrics = centers.Select(w =>
        {
            var own = scoped.Where(l => l.WorkCenterId == w.WorkCenterId).ToList();
            return new WorkCenterMetric(w.WorkCenterId, w.Code, w.Name, w.NameBn, w.Category, w.FlowOrder,
                own.Sum(l => l.TargetQty), own.Sum(l => l.ProducedQty), CurrentWip(own),
                own.Sum(l => l.DefectQty), Efficiency(own));
        }).ToList();

        var deviceRows = await db.FloorDevices.AsNoTracking()
            .GroupBy(d => new { d.DeviceType, d.Status })
            .Select(g => new
            {
                g.Key.DeviceType,
                g.Key.Status,
                Count = g.Count(),
                Assigned = g.Count(d => d.AssignedEmployeeId != null)
            })
            .ToListAsync();

        var deviceMetrics = deviceRows.GroupBy(d => d.DeviceType).Select(g => new DeviceMetric(
            g.Key, g.Sum(x => x.Count),
            g.Where(x => x.Status == "ActiveOnFloor").Sum(x => x.Count),
            g.Where(x => x.Status == "ReserveBuffer").Sum(x => x.Count),
            g.Sum(x => x.Assigned))).ToList();

        var overloaded = await db.WifiRouters.AsNoTracking().Include(r => r.Block)
            .Where(r => r.ConnectedDevicesCount > HighLoadLimit)
            .OrderByDescending(r => r.ConnectedDevicesCount).ToListAsync();

        return new DashboardDto(date, block, blockMetrics, centerMetrics, deviceMetrics,
            overloaded.Select(ToDto).ToList(),
            await db.TeamAgendas.CountAsync(a => a.Status != "Done"),
            await db.TeamAgendas.CountAsync(a => a.Status == "Blocked"));
    }

    [HttpGet("lookups")]
    public async Task<IActionResult> Lookups() => Ok(new
    {
        blocks = await db.ProductionBlocks.AsNoTracking().OrderBy(b => b.BlockId).ToListAsync(),
        workCenters = await db.WorkCenters.AsNoTracking().OrderBy(w => w.FlowOrder).ToListAsync(),
        lines = await db.ProductionLines.AsNoTracking().OrderBy(l => l.LineId)
            .Select(l => new { l.LineId, l.LineCode, l.BlockId, l.LineType, l.IsActive }).ToListAsync(),
        roles = Roles.All,
        departments = Lookup.Departments,
        teams = Lookup.Teams
    });

    [HttpGet("employees")]
    public async Task<ActionResult<List<EmployeeOption>>> Employees([FromQuery] string? search)
    {
        var query = db.Employees.AsNoTracking().Where(e => e.IsActive);
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(e => e.EmployeeId.Contains(term) || e.FullName.Contains(term));
        }
        return await query.OrderBy(e => e.EmployeeId).Take(20)
            .Select(e => new EmployeeOption(e.EmployeeId, e.FullName, e.Department, e.AssignedBlock))
            .ToListAsync();
    }

    /* ========================= Production logs ========================= */

    [HttpGet("workcenters/logs")]
    public async Task<ActionResult<List<LogDto>>> Logs([FromQuery] int? workCenterId, [FromQuery] int take = 50)
    {
        var query = LogQuery();
        if (workCenterId is not null) query = query.Where(l => l.WorkCenterId == workCenterId);
        var rows = await query.OrderByDescending(l => l.LoggedAt).ThenByDescending(l => l.LogId)
            .Take(Math.Clamp(take, 1, 300)).ToListAsync();
        return rows.Select(ToDto).ToList();
    }

    /// <summary>Saves one line/work-center/hour for today. Sending the same hour again corrects it.</summary>
    [HttpPost("workcenters/log")]
    public async Task<ActionResult<LogDto>> LogOutput(LogOutputRequest r)
    {
        if (!await db.WorkCenters.AnyAsync(w => w.WorkCenterId == r.WorkCenterId) ||
            !await db.ProductionLines.AnyAsync(l => l.LineId == r.LineId && l.IsActive))
            return Problem("Unknown work center or inactive line.", statusCode: 400);

        var today = DateOnly.FromDateTime(DateTime.Now);

        await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable);

        var log = await db.WorkCenterLiveLogs.FirstOrDefaultAsync(l =>
            l.LogDate == today && l.WorkCenterId == r.WorkCenterId && l.LineId == r.LineId && l.HourSlot == r.HourSlot);
        if (log is null)
        {
            log = new WorkCenterLiveLog
            {
                WorkCenterId = r.WorkCenterId, LineId = r.LineId, LogDate = today, HourSlot = r.HourSlot
            };
            db.WorkCenterLiveLogs.Add(log);
        }
        log.TargetQty = r.TargetQty;
        log.ProducedQty = r.ProducedQty;
        log.WipQty = r.WipQty;
        log.DefectQty = r.DefectQty;
        log.LoggedBy = CurrentEmployeeId;
        log.LoggedAt = DateTime.Now;

        await db.SaveChangesAsync();
        await tx.CommitAsync();

        var saved = ToDto(await LogQuery().FirstAsync(l => l.LogId == log.LogId));
        await hub.Clients.All.WorkCenterLogged(saved);
        return saved;
    }

    /* ============================= Devices ============================= */

    [HttpGet("devices")]
    public async Task<ActionResult<PagedResult<DeviceDto>>> Devices(
        [FromQuery] string? search, [FromQuery] string? type, [FromQuery] string? status,
        [FromQuery] int page = 1, [FromQuery] int pageSize = 25)
    {
        page = Math.Max(page, 1);
        pageSize = Math.Clamp(pageSize, 1, 600);

        var query = DeviceQuery();
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(d => d.AssetTag.Contains(term) ||
                                     (d.AssignedEmployeeId != null && d.AssignedEmployeeId.Contains(term)));
        }
        if (!string.IsNullOrEmpty(type)) query = query.Where(d => d.DeviceType == type);
        if (!string.IsNullOrEmpty(status)) query = query.Where(d => d.Status == status);

        var total = await query.CountAsync();
        var rows = await query.OrderBy(d => d.DeviceId).Skip((page - 1) * pageSize).Take(pageSize).ToListAsync();
        return new PagedResult<DeviceDto>(rows.Select(ToDto).ToList(), total, page, pageSize);
    }

    /// <summary>Assign, unassign, or move between ActiveOnFloor and ReserveBuffer.</summary>
    [HttpPatch("devices/{id:int}/assign")]
    [Authorize(Roles = DeviceEditors)]
    public async Task<ActionResult<DeviceDto>> Assign(int id, AssignDeviceRequest r)
    {
        var device = await db.FloorDevices.FirstOrDefaultAsync(d => d.DeviceId == id);
        if (device is null) return NotFound();

        if (r.Status is not null && !Lookup.DeviceStatuses.Contains(r.Status))
            return Problem("Status must be ActiveOnFloor or ReserveBuffer.", statusCode: 400);

        var employeeId = r.EmployeeId?.Trim();
        if (!string.IsNullOrEmpty(employeeId))
        {
            if (!Lookup.AssignableDeviceTypes.Contains(device.DeviceType))
                return Problem($"{device.DeviceType} cannot be assigned to a person.", statusCode: 400);
            if (r.Status == "ReserveBuffer")
                return Problem("A reserve device cannot have an assignee.", statusCode: 400);
            if (!await db.Employees.AnyAsync(e => e.EmployeeId == employeeId && e.IsActive))
                return Problem($"No active employee {employeeId}.", statusCode: 400);

            device.AssignedEmployeeId = employeeId;
            device.Status = "ActiveOnFloor";
        }
        else
        {
            if (employeeId is not null) device.AssignedEmployeeId = null;
            if (r.Status is not null) device.Status = r.Status;
            if (device.Status == "ReserveBuffer") device.AssignedEmployeeId = null;
        }

        return await SaveDevice(device);
    }

    /// <summary>Smart TV checklist: send only the items that changed.</summary>
    [HttpPatch("devices/{id:int}/peripherals")]
    [Authorize(Roles = DeviceEditors)]
    public async Task<ActionResult<DeviceDto>> Peripherals(int id, PeripheralsRequest r)
    {
        var device = await db.FloorDevices.FirstOrDefaultAsync(d => d.DeviceId == id);
        if (device is null) return NotFound();
        if (device.DeviceType != "SmartTV") return Problem("Only Smart TVs have a checklist.", statusCode: 400);

        device.HasRemote = r.HasRemote ?? device.HasRemote;
        device.HasMouse = r.HasMouse ?? device.HasMouse;
        device.HasKeyboard = r.HasKeyboard ?? device.HasKeyboard;
        return await SaveDevice(device);
    }

    /* ============================= Network ============================= */

    [HttpGet("routers")]
    public async Task<ActionResult<List<RouterDto>>> Routers()
    {
        var routers = await db.WifiRouters.AsNoTracking().Include(r => r.Block)
            .OrderBy(r => r.RouterId).ToListAsync();
        return routers.Select(ToDto).ToList();
    }

    /// <summary>
    /// Records a load rebalance: moves clients above the target to the quietest routers in the same block
    /// and picks the least used channel. This updates the database only; it does not configure hardware.
    /// </summary>
    [HttpPatch("routers/{id:int}/rebalance")]
    [Authorize(Roles = NetworkEditors)]
    public async Task<ActionResult<RebalanceResult>> Rebalance(int id)
    {
        await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable);

        var all = await db.WifiRouters.Include(r => r.Block).ToListAsync();
        var source = all.FirstOrDefault(r => r.RouterId == id);
        if (source is null) return NotFound();
        if (source.ConnectedDevicesCount <= HighLoadLimit)
            return Problem($"{source.RouterName} is not overloaded.", statusCode: 409);

        var excess = source.ConnectedDevicesCount - RebalanceTarget;
        var moved = 0;
        var changed = new List<WifiRouter> { source };

        foreach (var target in all.Where(r => r.BlockId == source.BlockId && r.RouterId != id)
                                  .OrderBy(r => r.ConnectedDevicesCount))
        {
            var take = Math.Min(excess - moved, HighLoadLimit - target.ConnectedDevicesCount);
            if (take <= 0) continue;
            target.ConnectedDevicesCount += take;
            moved += take;
            changed.Add(target);
            if (moved == excess) break;
        }
        if (moved == 0) return Problem("No router in this block has spare capacity.", statusCode: 409);

        source.ConnectedDevicesCount -= moved;
        int[] channels = source.FrequencyBand == "5GHz" ? [36, 40, 44, 48, 149, 153] : [1, 6, 11];
        source.ChannelNo = channels
            .Where(c => c != source.ChannelNo)
            .OrderBy(c => all.Count(r => r.BlockId == source.BlockId && r.ChannelNo == c))
            .First();
        source.LastRebalancedAt = DateTime.Now;

        await db.SaveChangesAsync();
        await tx.CommitAsync();

        var fresh = await db.WifiRouters.AsNoTracking().Include(r => r.Block).ToListAsync();
        var ids = changed.Select(r => r.RouterId).ToHashSet();
        var updated = fresh.Where(r => ids.Contains(r.RouterId)).Select(ToDto).ToList();
        await hub.Clients.All.RoutersUpdated(updated);
        return new RebalanceResult(moved, updated);
    }

    /* ============================= Agendas ============================= */

    [HttpGet("agendas")]
    public async Task<ActionResult<List<AgendaDto>>> Agendas([FromQuery] string? team, [FromQuery] string? status)
    {
        var query = AgendaQuery();
        if (!string.IsNullOrEmpty(team)) query = query.Where(a => a.Team == team);
        if (!string.IsNullOrEmpty(status)) query = query.Where(a => a.Status == status);
        var rows = await query.OrderBy(a => a.DueDate).ThenBy(a => a.AgendaId).ToListAsync();
        return rows.Select(ToDto).ToList();
    }

    [HttpGet("agendas/{id:int}")]
    public async Task<ActionResult<AgendaDto>> Agenda(int id)
    {
        var agenda = await AgendaQuery().FirstOrDefaultAsync(a => a.AgendaId == id);
        return agenda is null ? NotFound() : ToDto(agenda);
    }

    [HttpPost("agendas")]
    [Authorize(Roles = AgendaEditors)]
    public async Task<ActionResult<AgendaDto>> CreateAgenda(CreateAgendaRequest r)
    {
        var agenda = new TeamAgenda { CreatedAt = DateTime.Now };
        var error = await Apply(agenda, new UpdateAgendaRequest(r.Team, r.Title, r.Description, r.Priority,
            r.Status ?? "Pending", r.BlockerNote, r.AssignedEmployeeId, r.Block, r.DueDate));
        if (error is not null) return Problem(error, statusCode: 400);

        db.TeamAgendas.Add(agenda);
        await db.SaveChangesAsync();

        var dto = ToDto(await AgendaQuery().FirstAsync(a => a.AgendaId == agenda.AgendaId));
        await hub.Clients.All.AgendaCreated(dto);
        return CreatedAtAction(nameof(Agenda), new { id = dto.AgendaId }, dto);
    }

    [HttpPatch("agendas/{id:int}")]
    [Authorize(Roles = AgendaEditors)]
    public async Task<ActionResult<AgendaDto>> UpdateAgenda(int id, UpdateAgendaRequest r)
    {
        var agenda = await db.TeamAgendas.FirstOrDefaultAsync(a => a.AgendaId == id);
        if (agenda is null) return NotFound();

        var error = await Apply(agenda, r);
        if (error is not null) return Problem(error, statusCode: 400);
        await db.SaveChangesAsync();

        var dto = ToDto(await AgendaQuery().FirstAsync(a => a.AgendaId == id));
        await hub.Clients.All.AgendaUpdated(dto);
        return dto;
    }

    [HttpDelete("agendas/{id:int}")]
    [Authorize(Roles = AgendaEditors)]
    public async Task<IActionResult> DeleteAgenda(int id)
    {
        var agenda = await db.TeamAgendas.FirstOrDefaultAsync(a => a.AgendaId == id);
        if (agenda is null) return NotFound();

        db.TeamAgendas.Remove(agenda);
        await db.SaveChangesAsync();
        await hub.Clients.All.AgendaDeleted(id);
        return NoContent();
    }

    /* ============================= Helpers ============================= */

    /// <summary>Validates and copies the non-null fields. Returns an error message, or null on success.</summary>
    private async Task<string?> Apply(TeamAgenda a, UpdateAgendaRequest r)
    {
        if (r.Team is not null && !Lookup.Teams.Contains(r.Team)) return "Unknown team.";
        if (r.Priority is not null && !Lookup.Priorities.Contains(r.Priority)) return "Unknown priority.";
        if (r.Status is not null && !Lookup.AgendaStatuses.Contains(r.Status)) return "Unknown status.";
        if (r.Title is not null && string.IsNullOrWhiteSpace(r.Title)) return "Title is required.";

        if (r.AssignedEmployeeId is not null &&
            !await db.Employees.AnyAsync(e => e.EmployeeId == r.AssignedEmployeeId && e.IsActive))
            return $"No active employee {r.AssignedEmployeeId}.";

        if (r.Block is not null)
        {
            var block = await db.ProductionBlocks.FirstOrDefaultAsync(b => b.BlockCode == r.Block);
            if (block is null) return "Unknown block.";
            a.BlockId = block.BlockId;
        }

        a.Team = r.Team ?? a.Team;
        a.Title = r.Title?.Trim() ?? a.Title;
        a.Description = r.Description ?? a.Description;
        a.Priority = r.Priority ?? a.Priority;
        a.Status = r.Status ?? a.Status;
        a.BlockerNote = a.Status == "Blocked" ? r.BlockerNote ?? a.BlockerNote : null;
        a.AssignedEmployeeId = r.AssignedEmployeeId ?? a.AssignedEmployeeId;
        a.DueDate = r.DueDate ?? a.DueDate;
        a.UpdatedAt = DateTime.Now;
        return null;
    }

    private async Task<DeviceDto> SaveDevice(FloorDevice device)
    {
        device.UpdatedAt = DateTime.Now;
        await db.SaveChangesAsync();
        var dto = ToDto(await DeviceQuery().FirstAsync(d => d.DeviceId == device.DeviceId));
        await hub.Clients.All.DeviceUpdated(dto);
        return dto;
    }

    private IQueryable<WorkCenterLiveLog> LogQuery() => db.WorkCenterLiveLogs.AsNoTracking()
        .Include(l => l.WorkCenter).Include(l => l.Line!).ThenInclude(l => l.Block);

    private IQueryable<FloorDevice> DeviceQuery() => db.FloorDevices.AsNoTracking()
        .Include(d => d.AssignedEmployee).Include(d => d.Block).Include(d => d.Line).Include(d => d.WorkCenter);

    private IQueryable<TeamAgenda> AgendaQuery() => db.TeamAgendas.AsNoTracking()
        .Include(a => a.AssignedEmployee).Include(a => a.Block);

    /// <summary>WIP is a level, not a flow: take the latest hour for each line and work center.</summary>
    private static int CurrentWip(IEnumerable<WorkCenterLiveLog> logs) => logs
        .GroupBy(l => (l.LineId, l.WorkCenterId))
        .Sum(g => g.MaxBy(l => l.HourSlot)!.WipQty);

    private static decimal Efficiency(IReadOnlyCollection<WorkCenterLiveLog> logs)
    {
        var target = logs.Sum(l => l.TargetQty);
        return target == 0 ? 0 : Math.Round(logs.Sum(l => l.ProducedQty) * 100m / target, 2);
    }

    private static LogDto ToDto(WorkCenterLiveLog l) => new(
        l.LogId, l.WorkCenterId, l.WorkCenter!.Name, l.LineId, l.Line!.LineCode, l.Line.Block!.BlockCode,
        l.LogDate, l.HourSlot, l.TargetQty, l.ProducedQty, l.WipQty, l.DefectQty,
        l.EfficiencyPct, l.LoggedBy, l.LoggedAt);

    private static DeviceDto ToDto(FloorDevice d) => new(
        d.DeviceId, d.AssetTag, d.DeviceType, d.Status, d.AssignedEmployeeId, d.AssignedEmployee?.FullName,
        d.Block!.BlockCode, d.Line?.LineCode, d.WorkCenter?.Name,
        d.HasRemote, d.HasMouse, d.HasKeyboard, d.UpdatedAt);

    private static RouterDto ToDto(WifiRouter r) => new(
        r.RouterId, r.RouterName, r.Block!.BlockCode, r.LocationNote, r.BandwidthMbps, r.FrequencyBand,
        r.ChannelNo, r.ConnectedDevicesCount, r.StabilityPct, r.Status, r.LastRebalancedAt);

    private static AgendaDto ToDto(TeamAgenda a) => new(
        a.AgendaId, a.Team, a.Title, a.Description, a.Priority, a.Status, a.BlockerNote,
        a.AssignedEmployeeId, a.AssignedEmployee?.FullName, a.Block!.BlockCode, a.DueDate, a.UpdatedAt);
}
