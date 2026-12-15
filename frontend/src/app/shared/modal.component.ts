import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-modal',
  host: { '(document:keydown.escape)': 'closed.emit()' },
  template: `
    <div class="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4" (click)="closed.emit()">
      <div class="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-5 shadow-xl"
           role="dialog" aria-modal="true" [attr.aria-label]="heading()" (click)="$event.stopPropagation()">
        <div class="mb-4 flex items-center justify-between">
          <h2 class="text-lg font-semibold">{{ heading() }}</h2>
          <button type="button" class="btn-ghost" (click)="closed.emit()" aria-label="Close">✕</button>
        </div>
        <ng-content />
      </div>
    </div>
  `
})
export class ModalComponent {
  readonly heading = input.required<string>();
  readonly closed = output<void>();
}
