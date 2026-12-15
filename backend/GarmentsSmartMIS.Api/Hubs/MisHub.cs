using GarmentsSmartMIS.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace GarmentsSmartMIS.Api.Hubs;

/// <summary>Server-to-client events. Method names are the event names the Angular app listens for.</summary>
public interface IMisClient
{
    Task WorkCenterLogged(LogDto log);
    Task DeviceUpdated(DeviceDto device);
    Task RoutersUpdated(IReadOnlyList<RouterDto> routers);
    Task AgendaCreated(AgendaDto agenda);
    Task AgendaUpdated(AgendaDto agenda);
    Task AgendaDeleted(int agendaId);
}

[Authorize]
public class MisHub : Hub<IMisClient>;
