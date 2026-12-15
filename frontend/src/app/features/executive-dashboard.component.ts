import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subject, catchError, debounceTime, merge, of, switchMap } from 'rxjs';
import { MisLiveService } from '../core/mis-live.service';
import { Dashboard, LogOutput, Lookups, WorkCenterMetric } from '../core/models';
import { ToastService } from '../core/toast.service';
import { TranslationService } from '../core/translation.service';
import { ModalComponent } from '../shared/modal.component';

@Component({
  selector: 'app-executive-dashboard',
  imports: [DecimalPipe, FormsModule, RouterLink, ModalComponent],
  template: `
    <div class="mb-4 flex flex-wrap items-center gap-2">
      @for (b of blockOptions; track b) {
        <button [class]="block() === b ? 'btn-primary' : 'btn-ghost'" (click)="select(b)">
          {{ b ?? i18n.t('allBlocks') }}
        </button>
      }
      @if (data(); as d) {
        <span class="ml-auto text-sm text-slate-500">
          {{ i18n.t('productionDate') }}: <b>{{ d.productionDate ?? '—' }}</b> ·
          <a routerLink="/team" class="underline">{{ i18n.t('openTasks') }}: {{ d.openAgendas }} · {{ i18n.t('blocked') }}: {{ d.blockedAgendas }}</a>
        </span>
      }
    </div>

    @if (data(); as d) {
      <div class="grid gap-4 md:grid-cols-2">
        @for (b of d.blocks; track b.blockCode) {
          <section class="card" [class.ring-2]="block() === b.blockCode" [class.ring-indigo-500]="block() === b.blockCode">
            <div class="flex justify-between">
              <h2 class="font-semibold">{{ i18n.lang() === 'bn' ? b.nameBn : b.blockCode }}</h2>
              <span class="text-sm text-slate-500">{{ b.activeLines }} {{ i18n.t('lines') }}</span>
            </div>
            <p class="mt-2 text-3xl font-bold" [class]="tone(b.efficiencyPct)">{{ b.efficiencyPct | number: '1.1-1' }}%</p>
            <p class="text-sm text-slate-500">
              {{ i18n.t('produced') }} {{ b.producedQty | number }} / {{ b.targetQty | number }} ·
              {{ i18n.t('wip') }} {{ b.wipQty | number }} · {{ i18n.t('defects') }} {{ b.defectQty | number }}
            </p>
          </section>
        }
      </div>

      <h2 class="mt-6 mb-2 font-semibold">{{ i18n.t('workFlow') }}</h2>
      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        @for (w of d.workCenters; track w.workCenterId) {
          <article class="card">
            <div class="flex items-start justify-between gap-2">
              <div>
                <h3 class="font-semibold">{{ w.flowOrder }}. {{ i18n.lang() === 'bn' ? w.nameBn : w.name }}</h3>
                <span class="badge" [class]="w.category === 'Dedicated' ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-600'">{{ w.category }}</span>
              </div>
              <span class="text-xl font-bold" [class]="tone(w.efficiencyPct)">{{ w.efficiencyPct | number: '1.0-1' }}%</span>
            </div>
            <div class="my-2 h-2 rounded bg-slate-200">
              <div class="h-2 rounded bg-indigo-500" [style.width.%]="min(w.efficiencyPct)"></div>
            </div>
            <dl class="grid grid-cols-3 text-center text-sm">
              <div><dt class="label">{{ i18n.t('produced') }}</dt><dd>{{ w.producedQty | number }}</dd></div>
              <div><dt class="label">{{ i18n.t('wip') }}</dt><dd>{{ w.wipQty | number }}</dd></div>
              <div><dt class="label">{{ i18n.t('defects') }}</dt><dd>{{ w.defectQty | number }}</dd></div>
            </dl>
            <button class="btn-ghost mt-3 w-full" [disabled]="!lookups()" (click)="openLog(w)">{{ i18n.t('logOutput') }}</button>
          </article>
        }
      </div>

      <div class="mt-6 grid gap-4 lg:grid-cols-2">
        <section class="card">
          <h2 class="mb-3 font-semibold">{{ i18n.t('deviceStatus') }}</h2>
          @for (x of d.devices; track x.deviceType) {
            <div class="mb-3">
              <div class="flex justify-between text-sm">
                <span class="font-medium">{{ x.deviceType }} ({{ x.total }})</span>
                <span class="text-slate-500">{{ i18n.t('active') }} {{ x.active }} · {{ i18n.t('reserve') }} {{ x.reserve }}</span>
              </div>
              <div class="mt-1 flex h-2 overflow-hidden rounded bg-amber-300">
                <div class="bg-emerald-500" [style.width.%]="x.total ? (x.active * 100) / x.total : 0"></div>
              </div>
            </div>
          }
        </section>
        <section class="card">
          <h2 class="mb-3 font-semibold">{{ i18n.t('routerAlerts') }}</h2>
          @for (r of d.overloadedRouters; track r.routerId) {
            <a routerLink="/network" class="mb-2 flex justify-between rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
              <span><b>{{ r.routerName }}</b> · {{ r.block }} · {{ r.locationNote }}</span>
              <span>{{ r.connectedDevicesCount }}</span>
            </a>
          } @empty {
            <p class="text-sm text-slate-500">{{ i18n.t('noAlerts') }}</p>
          }
        </section>
      </div>
    } @else {
      <p class="text-slate-500">Loading…</p>
    }

    @if (logging(); as w) {
      <app-modal [heading]="w.name + ' — ' + i18n.t('logOutput')" (closed)="logging.set(null)">
        <form #f="ngForm" (ngSubmit)="save()" class="grid grid-cols-2 gap-3">
          <label><span class="label">{{ i18n.t('line') }}</span>
            <select class="input" name="lineId" [(ngModel)]="form.lineId" required>
              @for (l of lineOptions(); track l.lineId) { <option [ngValue]="l.lineId">{{ l.lineCode }} ({{ l.lineType }})</option> }
            </select></label>
          <label><span class="label">{{ i18n.t('hour') }} (1–12)</span>
            <input class="input" type="number" name="hourSlot" [(ngModel)]="form.hourSlot" min="1" max="12" required /></label>
          <label><span class="label">{{ i18n.t('target') }}</span>
            <input class="input" type="number" name="targetQty" [(ngModel)]="form.targetQty" min="1" max="100000" required /></label>
          <label><span class="label">{{ i18n.t('produced') }}</span>
            <input class="input" type="number" name="producedQty" [(ngModel)]="form.producedQty" min="0" max="100000" required /></label>
          <label><span class="label">{{ i18n.t('wip') }}</span>
            <input class="input" type="number" name="wipQty" [(ngModel)]="form.wipQty" min="0" max="1000000" required /></label>
          <label><span class="label">{{ i18n.t('defects') }}</span>
            <input class="input" type="number" name="defectQty" [(ngModel)]="form.defectQty" min="0" max="100000" required /></label>
          <p class="col-span-2 text-xs text-slate-500">Saving the same line and hour again today replaces that entry.</p>
          <div class="col-span-2 flex justify-end gap-2">
            <button type="button" class="btn-ghost" (click)="logging.set(null)">{{ i18n.t('cancel') }}</button>
            <button type="submit" class="btn-primary" [disabled]="f.invalid || saving()">{{ i18n.t('save') }}</button>
          </div>
        </form>
      </app-modal>
    }
  `
})
export class ExecutiveDashboardComponent {
  private readonly api = inject(MisLiveService);
  private readonly toast = inject(ToastService);
  readonly i18n = inject(TranslationService);
  private readonly reload = new Subject<void>();

  readonly blockOptions = [null, 'Block-A', 'Block-B'];
  readonly block = signal<string | null>(null);
  readonly data = signal<Dashboard | null>(null);
  readonly lookups = signal<Lookups | null>(null);
  readonly logging = signal<WorkCenterMetric | null>(null);
  readonly saving = signal(false);
  form: LogOutput = emptyForm();

  readonly lineOptions = computed(() => {
    const l = this.lookups();
    const blockId = l?.blocks.find(b => b.blockCode === this.block())?.blockId;
    return (l?.lines ?? []).filter(x => x.isActive && (!blockId || x.blockId === blockId));
  });

  constructor() {
    merge(
      this.reload,
      this.api.events$.pipe(debounceTime(400))
    ).pipe(
      switchMap(() => this.api.dashboard(this.block()).pipe(catchError(() => of(null)))),
      takeUntilDestroyed()
    ).subscribe(d => { if (d) this.data.set(d); });

    this.api.lookups().pipe(takeUntilDestroyed()).subscribe(l => this.lookups.set(l));
    this.reload.next();
  }

  select(block: string | null) {
    this.block.set(block);
    this.reload.next();
  }

  openLog(w: WorkCenterMetric) {
    this.form = { ...emptyForm(), workCenterId: w.workCenterId, lineId: this.lineOptions()[0]?.lineId ?? 1 };
    this.logging.set(w);
  }

  save() {
    this.saving.set(true);
    this.api.logOutput(this.form).subscribe({
      next: () => {
        this.saving.set(false);
        this.logging.set(null);
        this.toast.ok('Output saved.');
        this.reload.next();
      },
      error: () => this.saving.set(false)
    });
  }

  min(v: number) { return Math.min(v, 100); }
  tone(v: number) { return v >= 90 ? 'text-emerald-600' : v >= 80 ? 'text-amber-600' : 'text-rose-600'; }
}

function emptyForm(): LogOutput {
  return { workCenterId: 1, lineId: 1, hourSlot: 3, targetQty: 120, producedQty: 100, wipQty: 60, defectQty: 0 };
}
