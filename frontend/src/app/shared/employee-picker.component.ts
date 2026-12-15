import { Component, OnInit, inject, input, model, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, debounceTime, of, switchMap } from 'rxjs';
import { MisLiveService } from '../core/mis-live.service';
import { EmployeeOption } from '../core/models';

/** Type part of an ID or name, then pick from the list. */
@Component({
  selector: 'app-employee-picker',
  template: `
    <input class="input" placeholder="2053…  / name" [value]="value()" (input)="search($any($event.target).value)" />
    @if (options().length) {
      <ul class="mt-1 max-h-44 overflow-y-auto rounded-lg border border-slate-200">
        @for (e of options(); track e.employeeId) {
          <li>
            <button type="button" class="w-full px-3 py-1.5 text-left text-sm hover:bg-indigo-50" (click)="pick(e)">
              <b>{{ e.employeeId }}</b> · {{ e.fullName }} <span class="text-slate-500">({{ e.department }})</span>
            </button>
          </li>
        }
      </ul>
    }
  `
})
export class EmployeePickerComponent implements OnInit {
  private readonly api = inject(MisLiveService);
  private readonly term = new Subject<string>();

  readonly value = model('');
  readonly showOnStart = input(true);
  readonly options = signal<EmployeeOption[]>([]);

  constructor() {
    this.term.pipe(
      debounceTime(250),
      switchMap(t => this.api.employees(t).pipe(catchError(() => of([])))),
      takeUntilDestroyed()
    ).subscribe(list => this.options.set(list));
  }

  ngOnInit() {
    if (this.showOnStart() && !this.value()) this.term.next('');
  }

  search(text: string) {
    this.value.set(text.trim());
    this.term.next(text);
  }

  pick(e: EmployeeOption) {
    this.value.set(e.employeeId);
    this.options.set([]);
  }
}
