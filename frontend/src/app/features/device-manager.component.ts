import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Subject, catchError, debounce, of, switchMap, timer } from 'rxjs';
import { AuthService } from '../core/auth.service';
import { MisLiveService } from '../core/mis-live.service';
import { Device } from '../core/models';
import { ToastService } from '../core/toast.service';
import { TranslationService } from '../core/translation.service';
import { EmployeePickerComponent } from '../shared/employee-picker.component';
import { ModalComponent } from '../shared/modal.component';

type Peripheral = 'hasRemote' | 'hasMouse' | 'hasKeyboard';

@Component({
  selector: 'app-device-manager',
  imports: [FormsModule, ModalComponent, EmployeePickerComponent],
  template: `
    <div class="mb-4 flex flex-wrap gap-2">
      <input class="input max-w-xs" [placeholder]="i18n.t('searchDevices')" [(ngModel)]="search" (ngModelChange)="apply(300)" />
      <select class="input max-w-44" [(ngModel)]="type" (ngModelChange)="apply()">
        <option value="">{{ i18n.t('allTypes') }}</option>
        @for (t of types; track t) { <option [value]="t">{{ t }}</option> }
      </select>
      <select class="input max-w-44" [(ngModel)]="status" (ngModelChange)="apply()">
        <option value="">{{ i18n.t('allStatuses') }}</option>
        <option value="ActiveOnFloor">{{ i18n.t('active') }}</option>
        <option value="ReserveBuffer">{{ i18n.t('reserve') }}</option>
      </select>
      <span class="ml-auto self-center text-sm text-slate-500">{{ total() }} {{ i18n.t('devices') }}</span>
    </div>

    <div class="card overflow-x-auto p-0">
      <table class="w-full text-left text-sm">
        <thead class="bg-slate-50 text-xs text-slate-500">
          <tr>
            @for (h of headers; track h) { <th class="px-3 py-2">{{ i18n.t(h) }}</th> }
            <th></th>
          </tr>
        </thead>
        <tbody>
          @for (d of rows(); track d.deviceId) {
            <tr class="border-t border-slate-100">
              <td class="px-3 py-2 font-mono font-semibold">{{ d.assetTag }}</td>
              <td class="px-3 py-2">{{ d.deviceType }}</td>
              <td class="px-3 py-2">{{ d.block }}{{ d.lineCode ? ' · ' + d.lineCode : '' }}{{ d.workCenter ? ' · ' + d.workCenter : '' }}</td>
              <td class="px-3 py-2">
                @if (d.assignedEmployeeId) { <b>{{ d.assignedEmployeeId }}</b><br /><span class="text-slate-500">{{ d.assignedEmployeeName }}</span> }
                @else { — }
              </td>
              <td class="px-3 py-2">
                <button class="badge" [disabled]="!auth.canEditDevices()" (click)="toggleStatus(d)"
                        [class]="d.status === 'ActiveOnFloor' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'">
                  {{ i18n.t(d.status === 'ActiveOnFloor' ? 'active' : 'reserve') }} ⇄
                </button>
              </td>
              <td class="px-3 py-2 whitespace-nowrap">
                @if (d.deviceType === 'SmartTV') {
                  @for (p of peripherals; track p.key) {
                    <label class="mr-3 inline-flex items-center gap-1">
                      <input type="checkbox" [checked]="d[p.key]" [disabled]="!auth.canEditDevices()"
                             (change)="togglePeripheral(d, p.key, $any($event.target))" /> {{ p.label }}
                    </label>
                  }
                }
              </td>
              <td class="px-3 py-2 text-right">
                @if (assignable(d)) {
                  <button class="btn-ghost" [disabled]="!auth.canEditDevices()" (click)="open(d)">{{ i18n.t('assign') }}</button>
                }
              </td>
            </tr>
          } @empty {
            <tr><td colspan="7" class="px-3 py-6 text-center text-slate-500">No devices found.</td></tr>
          }
        </tbody>
      </table>
    </div>

    <div class="mt-3 flex items-center justify-end gap-2 text-sm">
      <button class="btn-ghost" [disabled]="page() <= 1" (click)="go(-1)">{{ i18n.t('previous') }}</button>
      <span>{{ page() }} / {{ pages() }}</span>
      <button class="btn-ghost" [disabled]="page() >= pages()" (click)="go(1)">{{ i18n.t('next') }}</button>
    </div>

    @if (assigning(); as d) {
      <app-modal [heading]="i18n.t('assign') + ' ' + d.assetTag" (closed)="assigning.set(null)">
        <app-employee-picker [(value)]="employeeId" />
        <div class="mt-4 flex justify-end gap-2">
          @if (d.assignedEmployeeId) {
            <button class="btn-ghost mr-auto" (click)="assign(d, '')">{{ i18n.t('unassign') }}</button>
          }
          <button class="btn-ghost" (click)="assigning.set(null)">{{ i18n.t('cancel') }}</button>
          <button class="btn-primary" [disabled]="employeeId().length !== 8" (click)="assign(d, employeeId())">{{ i18n.t('save') }}</button>
        </div>
      </app-modal>
    }
  `
})
export class DeviceManagerComponent {
  private readonly api = inject(MisLiveService);
  private readonly toast = inject(ToastService);
  readonly auth = inject(AuthService);
  readonly i18n = inject(TranslationService);
  private readonly reload = new Subject<number>();   // value = debounce in ms

  readonly types = ['Tab', 'Tracki8', 'Maintaini8', 'SmartTV', 'BulkScanner'];
  readonly headers = ['asset', 'type', 'location', 'assignee', 'status', 'checklist'] as const;
  readonly peripherals: { key: Peripheral; label: string }[] = [
    { key: 'hasRemote', label: 'Remote' }, { key: 'hasMouse', label: 'Mouse' }, { key: 'hasKeyboard', label: 'Keyboard' }
  ];

  search = '';
  type = '';
  status = '';
  readonly pageSize = 25;
  readonly page = signal(1);
  readonly pages = signal(1);
  readonly total = signal(0);
  readonly rows = signal<Device[]>([]);
  readonly assigning = signal<Device | null>(null);
  readonly employeeId = signal('');

  constructor() {
    this.reload.pipe(
      debounce(ms => timer(ms)),
      switchMap(() => this.api.devices({
        search: this.search, type: this.type, status: this.status, page: this.page(), pageSize: this.pageSize
      }).pipe(catchError(() => of(null)))),
      takeUntilDestroyed()
    ).subscribe(res => {
      if (!res) return;
      this.rows.set(res.items);
      this.total.set(res.total);
      this.pages.set(Math.max(1, Math.ceil(res.total / this.pageSize)));
    });

    this.api.events$.pipe(takeUntilDestroyed()).subscribe(e => {
      if (e.type === 'device') this.replace(e.device);
      if (e.type === 'resync') this.reload.next(0);
    });
    this.reload.next(0);
  }

  apply(delay = 0) {
    this.page.set(1);
    this.reload.next(delay);
  }

  go(step: number) {
    this.page.update(p => p + step);
    this.reload.next(0);
  }

  assignable(d: Device) { return ['Tab', 'Tracki8', 'Maintaini8'].includes(d.deviceType); }

  open(d: Device) {
    this.employeeId.set('');
    this.assigning.set(d);
  }

  assign(d: Device, employeeId: string) {
    this.api.assignDevice(d.deviceId, { employeeId }).subscribe(saved => {
      this.replace(saved);
      this.assigning.set(null);
      this.toast.ok(`${saved.assetTag} updated.`);
    });
  }

  toggleStatus(d: Device) {
    const status = d.status === 'ActiveOnFloor' ? 'ReserveBuffer' : 'ActiveOnFloor';
    if (status === 'ReserveBuffer' && d.assignedEmployeeId &&
        !confirm(`Move ${d.assetTag} to reserve? It will be unassigned from ${d.assignedEmployeeId}.`)) return;
    this.api.assignDevice(d.deviceId, { status }).subscribe(saved => {
      this.replace(saved);
      this.toast.ok(`${saved.assetTag} → ${saved.status}`);
    });
  }

  togglePeripheral(d: Device, key: Peripheral, box: HTMLInputElement) {
    this.api.peripherals(d.deviceId, { [key]: box.checked }).subscribe({
      next: saved => this.replace(saved),
      error: () => (box.checked = !box.checked)
    });
  }

  private replace(device: Device) {
    this.rows.update(list => list.map(x => (x.deviceId === device.deviceId ? device : x)));
  }
}
