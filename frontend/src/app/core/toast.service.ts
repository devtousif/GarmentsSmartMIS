import { Injectable, signal } from '@angular/core';

export interface Toast { id: number; text: string; kind: 'ok' | 'error'; }

@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 0;
  readonly items = signal<Toast[]>([]);

  ok(text: string) { this.push(text, 'ok'); }
  error(text: string) { this.push(text, 'error'); }

  private push(text: string, kind: Toast['kind']) {
    const id = ++this.nextId;
    this.items.update(list => [...list, { id, text, kind }]);
    setTimeout(() => this.items.update(list => list.filter(t => t.id !== id)), 4000);
  }
}
