import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { HubConnection, HubConnectionBuilder, HubConnectionState, LogLevel } from '@microsoft/signalr';
import { Subject } from 'rxjs';
import { AuthService } from './auth.service';
import {
  Agenda, AgendaInput, Dashboard, Device, EmployeeOption, LogOutput, Lookups, Paged, WifiRouter
} from './models';

export type LiveEvent =
  | { type: 'log' }
  | { type: 'device'; device: Device }
  | { type: 'routers'; routers: WifiRouter[] }
  | { type: 'agenda'; agenda: Agenda }
  | { type: 'agendaDeleted'; agendaId: number }
  | { type: 'resync' };

@Injectable({ providedIn: 'root' })
export class MisLiveService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private hub: HubConnection | null = null;
  private retry?: ReturnType<typeof setTimeout>;

  readonly connected = signal(false);
  private readonly events = new Subject<LiveEvent>();
  readonly events$ = this.events.asObservable();

  /* ---------------- SignalR ---------------- */
  connect() {
    if (this.hub) return;
    const hub = new HubConnectionBuilder()
      .withUrl('/hubs/smart-mis', { accessTokenFactory: () => this.auth.token ?? '' })
      .withAutomaticReconnect({ nextRetryDelayInMilliseconds: () => 5000 })
      .configureLogging(LogLevel.Warning)
      .build();

    hub.on('WorkCenterLogged', () => this.events.next({ type: 'log' }));
    hub.on('DeviceUpdated', (device: Device) => this.events.next({ type: 'device', device }));
    hub.on('RoutersUpdated', (routers: WifiRouter[]) => this.events.next({ type: 'routers', routers }));
    hub.on('AgendaCreated', (agenda: Agenda) => this.events.next({ type: 'agenda', agenda }));
    hub.on('AgendaUpdated', (agenda: Agenda) => this.events.next({ type: 'agenda', agenda }));
    hub.on('AgendaDeleted', (agendaId: number) => this.events.next({ type: 'agendaDeleted', agendaId }));

    hub.onreconnecting(() => this.connected.set(false));
    hub.onreconnected(() => { this.connected.set(true); this.events.next({ type: 'resync' }); });
    hub.onclose(() => this.connected.set(false));

    this.hub = hub;
    void this.start(hub);
  }

  disconnect() {
    clearTimeout(this.retry);
    const hub = this.hub;
    this.hub = null;
    this.connected.set(false);
    void hub?.stop();
  }

  private async start(hub: HubConnection) {
    if (this.hub !== hub || hub.state !== HubConnectionState.Disconnected) return;
    try {
      await hub.start();
      this.connected.set(true);
    } catch {
      this.retry = setTimeout(() => void this.start(hub), 5000);
    }
  }

  /* ---------------- HTTP ---------------- */
  lookups() { return this.http.get<Lookups>('/api/mis/lookups'); }
  dashboard(block: string | null) {
    return this.http.get<Dashboard>('/api/mis/dashboard', { params: params({ block }) });
  }
  logOutput(body: LogOutput) { return this.http.post('/api/mis/workcenters/log', body); }
  employees(search: string) {
    return this.http.get<EmployeeOption[]>('/api/mis/employees', { params: params({ search }) });
  }

  devices(query: { search: string; type: string; status: string; page: number; pageSize: number }) {
    return this.http.get<Paged<Device>>('/api/mis/devices', { params: params(query) });
  }
  assignDevice(id: number, body: { employeeId?: string; status?: string }) {
    return this.http.patch<Device>(`/api/mis/devices/${id}/assign`, body);
  }
  peripherals(id: number, body: { hasRemote?: boolean; hasMouse?: boolean; hasKeyboard?: boolean }) {
    return this.http.patch<Device>(`/api/mis/devices/${id}/peripherals`, body);
  }

  routers() { return this.http.get<WifiRouter[]>('/api/mis/routers'); }
  rebalance(id: number) {
    return this.http.patch<{ movedDevices: number; updatedRouters: WifiRouter[] }>(`/api/mis/routers/${id}/rebalance`, {});
  }

  agendas() { return this.http.get<Agenda[]>('/api/mis/agendas'); }
  createAgenda(body: AgendaInput) { return this.http.post<Agenda>('/api/mis/agendas', body); }
  updateAgenda(id: number, body: Partial<AgendaInput>) { return this.http.patch<Agenda>(`/api/mis/agendas/${id}`, body); }
  deleteAgenda(id: number) { return this.http.delete<void>(`/api/mis/agendas/${id}`); }
}

function params(values: object): HttpParams {
  let p = new HttpParams();
  for (const [key, value] of Object.entries(values))
    if (value !== null && value !== undefined && value !== '') p = p.set(key, String(value));
  return p;
}
