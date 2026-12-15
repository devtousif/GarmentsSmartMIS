import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../core/auth.service';
import { MisLiveService } from '../core/mis-live.service';
import { WifiRouter } from '../core/models';
import { ToastService } from '../core/toast.service';
import { TranslationService } from '../core/translation.service';

@Component({
  selector: 'app-network-monitor',
  imports: [DatePipe],
  template: `
    <div class="mb-4 grid gap-3 sm:grid-cols-3">
      <div class="card"><p class="label">Wi-Fi 6 routers</p><p class="text-2xl font-bold">{{ routers().length }}</p></div>
      <div class="card"><p class="label">{{ i18n.t('clients') }}</p><p class="text-2xl font-bold">{{ clients() }}</p></div>
      <div class="card"><p class="label">HighLoad (&gt; 35)</p>
        <p class="text-2xl font-bold" [class]="overloaded() ? 'text-rose-600' : 'text-emerald-600'">{{ overloaded() }}</p></div>
    </div>

    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      @for (r of routers(); track r.routerId) {
        <article class="card" [class.border-rose-400]="r.status === 'HighLoad'">
          <div class="flex items-center justify-between">
            <h2 class="font-semibold">{{ r.routerName }}</h2>
            <span class="badge" [class]="r.status === 'HighLoad' ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'">{{ r.status }}</span>
          </div>
          <p class="text-sm text-slate-500">{{ r.block }} · {{ r.locationNote }}</p>
          <p class="mt-3 text-sm">{{ i18n.t('clients') }}: <b>{{ r.connectedDevicesCount }}</b></p>
          <div class="my-1 h-2 rounded bg-slate-200">
            <div class="h-2 rounded" [class]="r.status === 'HighLoad' ? 'bg-rose-500' : 'bg-emerald-500'"
                 [style.width.%]="load(r)"></div>
          </div>
          <dl class="mt-2 grid grid-cols-3 text-center text-sm">
            <div><dt class="label">{{ i18n.t('bandwidth') }}</dt><dd>{{ r.bandwidthMbps }} Mbps</dd></div>
            <div><dt class="label">{{ i18n.t('channel') }}</dt><dd>{{ r.channelNo }} · {{ r.frequencyBand }}</dd></div>
            <div><dt class="label">{{ i18n.t('stability') }}</dt><dd>{{ r.stabilityPct }}%</dd></div>
          </dl>
          @if (r.lastRebalancedAt) {
            <p class="mt-2 text-xs text-slate-500">Rebalanced {{ r.lastRebalancedAt | date: 'd MMM, h:mm a' }}</p>
          }
          <button class="btn-primary mt-3 w-full"
                  [disabled]="r.status !== 'HighLoad' || !auth.canEditNetwork() || busy() === r.routerId"
                  (click)="rebalance(r)">{{ i18n.t('rebalance') }}</button>
        </article>
      }
    </div>
    <p class="mt-4 text-xs text-slate-500">Rebalancing updates the MIS records only. It does not configure the physical routers.</p>
  `
})
export class NetworkMonitorComponent {
  private readonly api = inject(MisLiveService);
  private readonly toast = inject(ToastService);
  readonly auth = inject(AuthService);
  readonly i18n = inject(TranslationService);

  readonly routers = signal<WifiRouter[]>([]);
  readonly busy = signal<number | null>(null);
  readonly clients = computed(() => this.routers().reduce((sum, r) => sum + r.connectedDevicesCount, 0));
  readonly overloaded = computed(() => this.routers().filter(r => r.status === 'HighLoad').length);

  constructor() {
    this.api.events$.pipe(takeUntilDestroyed()).subscribe(e => {
      if (e.type === 'routers') this.merge(e.routers);
      if (e.type === 'resync') this.fetch();
    });
    this.fetch();
  }

  load(r: WifiRouter) { return Math.min(100, (r.connectedDevicesCount / 50) * 100); }

  rebalance(r: WifiRouter) {
    this.busy.set(r.routerId);
    this.api.rebalance(r.routerId).subscribe({
      next: res => {
        this.merge(res.updatedRouters);
        this.busy.set(null);
        this.toast.ok(`${r.routerName}: ${res.movedDevices} devices moved.`);
      },
      error: () => this.busy.set(null)
    });
  }

  private fetch() { this.api.routers().subscribe(list => this.routers.set(list)); }

  private merge(updated: WifiRouter[]) {
    const byId = new Map(updated.map(r => [r.routerId, r]));
    this.routers.update(list => list.map(r => byId.get(r.routerId) ?? r));
  }
}
