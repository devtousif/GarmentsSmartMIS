import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../core/auth.service';
import { MisLiveService } from '../core/mis-live.service';
import { AGENDA_STATUSES, Agenda, AgendaInput, PRIORITIES, TEAMS } from '../core/models';
import { ToastService } from '../core/toast.service';
import { TranslationService } from '../core/translation.service';
import { EmployeePickerComponent } from '../shared/employee-picker.component';
import { ModalComponent } from '../shared/modal.component';

@Component({
  selector: 'app-team-collaboration',
  imports: [NgTemplateOutlet, FormsModule, ModalComponent, EmployeePickerComponent],
  template: `
    <div class="mb-4 flex flex-wrap gap-2">
      <button [class]="team() === '' ? 'btn-primary' : 'btn-ghost'" (click)="team.set('')">{{ i18n.t('allTeams') }}</button>
      @for (t of teams; track t) {
        <button [class]="team() === t ? 'btn-primary' : 'btn-ghost'" (click)="team.set(t)">{{ t }}</button>
      }
      <button class="btn-ghost ml-auto" (click)="table.set(!table())">{{ i18n.t(table() ? 'board' : 'table') }}</button>
      <button class="btn-primary" [disabled]="!auth.canEditAgendas()" (click)="openNew()">{{ i18n.t('newAgenda') }}</button>
    </div>

    <ng-template #actions let-a>
      <div class="flex items-center gap-1">
        <select class="input py-1" [disabled]="!auth.canEditAgendas()" (change)="setStatus(a, $any($event.target))">
          @for (s of statuses; track s) { <option [value]="s" [selected]="s === a.status">{{ s }}</option> }
        </select>
        <button class="btn-ghost" [disabled]="!auth.canEditAgendas()" (click)="openEdit(a)">{{ i18n.t('edit') }}</button>
        <button class="btn-ghost text-rose-600" [disabled]="!auth.canEditAgendas()" (click)="remove(a)">{{ i18n.t('remove') }}</button>
      </div>
    </ng-template>

    @if (table()) {
      <div class="card overflow-x-auto p-0">
        <table class="w-full text-left text-sm">
          <thead class="bg-slate-50 text-xs text-slate-500">
            <tr>@for (h of headers; track h) { <th class="px-3 py-2">{{ i18n.t(h) }}</th> }<th></th></tr>
          </thead>
          <tbody>
            @for (a of visible(); track a.agendaId) {
              <tr class="border-t border-slate-100">
                <td class="px-3 py-2">{{ a.title }}@if (a.blockerNote) { <p class="text-xs text-rose-600">⚠ {{ a.blockerNote }}</p> }</td>
                <td class="px-3 py-2">{{ a.team }}</td>
                <td class="px-3 py-2">{{ a.priority }}</td>
                <td class="px-3 py-2">{{ a.assignedEmployeeId }}<br /><span class="text-slate-500">{{ a.assignedEmployeeName }}</span></td>
                <td class="px-3 py-2 whitespace-nowrap">{{ a.dueDate }}</td>
                <td class="px-3 py-2"><ng-container *ngTemplateOutlet="actions; context: { $implicit: a }" /></td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    } @else {
      <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        @for (col of columns(); track col.status) {
          <section class="rounded-xl bg-slate-200/60 p-2">
            <h2 class="px-1 pb-2 text-sm font-semibold">{{ col.status }} ({{ col.items.length }})</h2>
            @for (a of col.items; track a.agendaId) {
              <article class="card mb-2 p-3" [class.border-rose-400]="a.status === 'Blocked'">
                <div class="flex justify-between gap-2 text-xs">
                  <span class="badge bg-indigo-100 text-indigo-700">{{ a.team }}</span>
                  <span class="badge" [class]="a.priority === 'Critical' || a.priority === 'High' ? 'bg-rose-100 text-rose-700' : 'bg-slate-100'">{{ a.priority }}</span>
                </div>
                <h3 class="mt-2 text-sm font-semibold">{{ a.title }}</h3>
                @if (a.blockerNote) { <p class="mt-1 text-xs text-rose-600">⚠ {{ a.blockerNote }}</p> }
                <p class="my-2 text-xs text-slate-500">{{ a.assignedEmployeeId }} · {{ a.assignedEmployeeName }} · {{ a.dueDate }}</p>
                <ng-container *ngTemplateOutlet="actions; context: { $implicit: a }" />
              </article>
            }
          </section>
        }
      </div>
    }

    @if (editing() !== null) {
      <app-modal [heading]="i18n.t(editing() ? 'editAgenda' : 'newAgenda')" (closed)="editing.set(null)">
        <form #f="ngForm" (ngSubmit)="save()" class="grid grid-cols-2 gap-3">
          <label class="col-span-2"><span class="label">{{ i18n.t('title') }}</span>
            <input class="input" name="title" [(ngModel)]="form.title" maxlength="150" required /></label>
          <label class="col-span-2"><span class="label">{{ i18n.t('description') }}</span>
            <textarea class="input" rows="2" name="description" [(ngModel)]="form.description" maxlength="500"></textarea></label>
          <label><span class="label">{{ i18n.t('teamName') }}</span>
            <select class="input" name="team" [(ngModel)]="form.team">@for (t of teams; track t) { <option [value]="t">{{ t }}</option> }</select></label>
          <label><span class="label">{{ i18n.t('priority') }}</span>
            <select class="input" name="priority" [(ngModel)]="form.priority">@for (p of priorities; track p) { <option [value]="p">{{ p }}</option> }</select></label>
          <label><span class="label">{{ i18n.t('status') }}</span>
            <select class="input" name="status" [(ngModel)]="form.status">@for (s of statuses; track s) { <option [value]="s">{{ s }}</option> }</select></label>
          <label><span class="label">{{ i18n.t('block') }}</span>
            <select class="input" name="block" [(ngModel)]="form.block"><option value="Block-A">Block-A</option><option value="Block-B">Block-B</option></select></label>
          <label class="col-span-2"><span class="label">{{ i18n.t('dueDate') }}</span>
            <input class="input" type="date" name="dueDate" [(ngModel)]="form.dueDate" required /></label>
          @if (form.status === 'Blocked') {
            <label class="col-span-2"><span class="label">{{ i18n.t('blockerNote') }}</span>
              <input class="input" name="blockerNote" [(ngModel)]="form.blockerNote" maxlength="300" required /></label>
          }
          <div class="col-span-2"><span class="label">{{ i18n.t('assignee') }}</span>
            <app-employee-picker [(value)]="assignee" /></div>
          <div class="col-span-2 flex justify-end gap-2">
            <button type="button" class="btn-ghost" (click)="editing.set(null)">{{ i18n.t('cancel') }}</button>
            <button type="submit" class="btn-primary" [disabled]="f.invalid || assignee().length !== 8 || saving()">{{ i18n.t('save') }}</button>
          </div>
        </form>
      </app-modal>
    }
  `
})
export class TeamCollaborationComponent {
  private readonly api = inject(MisLiveService);
  private readonly toast = inject(ToastService);
  readonly auth = inject(AuthService);
  readonly i18n = inject(TranslationService);

  readonly teams = TEAMS;
  readonly priorities = PRIORITIES;
  readonly statuses = AGENDA_STATUSES;
  readonly headers = ['title', 'teamName', 'priority', 'assignee', 'dueDate'] as const;

  readonly agendas = signal<Agenda[]>([]);
  readonly team = signal('');
  readonly table = signal(false);
  readonly visible = computed(() => this.agendas().filter(a => !this.team() || a.team === this.team()));
  readonly columns = computed(() =>
    AGENDA_STATUSES.map(status => ({ status, items: this.visible().filter(a => a.status === status) })));

  /** null = closed, 0 = new, otherwise the agenda being edited. */
  readonly editing = signal<number | null>(null);
  readonly saving = signal(false);
  readonly assignee = signal('');
  form: AgendaInput = blank('');

  constructor() {
    this.api.events$.pipe(takeUntilDestroyed()).subscribe(e => {
      if (e.type === 'agenda') this.upsert(e.agenda);
      if (e.type === 'agendaDeleted') this.drop(e.agendaId);
      if (e.type === 'resync') this.fetch();
    });
    this.fetch();
  }

  openNew() {
    this.form = blank(this.team());
    this.assignee.set('');
    this.editing.set(0);
  }

  openEdit(a: Agenda, status = a.status) {
    this.form = {
      team: a.team, title: a.title, description: a.description ?? '', priority: a.priority, status,
      blockerNote: a.blockerNote ?? '', assignedEmployeeId: a.assignedEmployeeId, block: a.block, dueDate: a.dueDate
    };
    this.assignee.set(a.assignedEmployeeId);
    this.editing.set(a.agendaId);
  }

  save() {
    const id = this.editing();
    const body = { ...this.form, assignedEmployeeId: this.assignee() };
    this.saving.set(true);
    (id ? this.api.updateAgenda(id, body) : this.api.createAgenda(body)).subscribe({
      next: saved => {
        this.upsert(saved);
        this.saving.set(false);
        this.editing.set(null);
        this.toast.ok('Agenda saved.');
      },
      error: () => this.saving.set(false)
    });
  }

  setStatus(a: Agenda, select: HTMLSelectElement) {
    const status = select.value;
    if (status === 'Blocked') {          // a blocker needs a reason, so open the form
      select.value = a.status;
      this.openEdit(a, status);
      return;
    }
    this.api.updateAgenda(a.agendaId, { status }).subscribe({
      next: saved => this.upsert(saved),
      error: () => (select.value = a.status)
    });
  }

  remove(a: Agenda) {
    if (!confirm(`Delete "${a.title}"?`)) return;
    this.api.deleteAgenda(a.agendaId).subscribe(() => this.drop(a.agendaId));
  }

  private fetch() { this.api.agendas().subscribe(list => this.agendas.set(list)); }

  private upsert(agenda: Agenda) {
    this.agendas.update(list => list.some(a => a.agendaId === agenda.agendaId)
      ? list.map(a => (a.agendaId === agenda.agendaId ? agenda : a))
      : [...list, agenda]);
  }

  private drop(id: number) { this.agendas.update(list => list.filter(a => a.agendaId !== id)); }
}

function blank(team: string): AgendaInput {
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return {
    team: team || TEAMS[0], title: '', description: '', priority: 'Medium', status: 'Pending',
    blockerNote: '', assignedEmployeeId: '', block: 'Block-A', dueDate: today
  };
}
