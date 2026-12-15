import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastService } from './core/toast.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `
    <router-outlet />
    <div class="fixed right-4 bottom-4 z-50 flex w-80 max-w-[90vw] flex-col gap-2" aria-live="polite">
      @for (t of toast.items(); track t.id) {
        <div class="rounded-lg px-4 py-3 text-sm text-white shadow-lg"
             [class]="t.kind === 'error' ? 'bg-rose-600' : 'bg-emerald-600'">{{ t.text }}</div>
      }
    </div>
  `
})
export class App {
  readonly toast = inject(ToastService);
}
