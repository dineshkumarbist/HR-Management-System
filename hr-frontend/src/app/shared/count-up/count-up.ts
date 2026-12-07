import { Component, DestroyRef, effect, inject, input, signal, untracked } from '@angular/core';

/** Shows a whole number that counts up to its value (and re-counts when the value changes). */
@Component({
  selector: 'app-count-up',
  template: '{{ shown() }}',
  styles: [':host { font-variant-numeric: tabular-nums; }']
})
export class CountUp {
  value = input.required<number>();
  shown = signal(0);

  private frame = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => cancelAnimationFrame(this.frame));

    effect(() => {
      const target = this.value();
      untracked(() => this.animateTo(target));
    });
  }

  private animateTo(target: number) {
    cancelAnimationFrame(this.frame);
    const from = this.shown();
    const reduceMotion =
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduceMotion || from === target) {
      this.shown.set(target);
      return;
    }

    const duration = 900;
    const startedAt = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      this.shown.set(Math.round(from + (target - from) * eased));
      if (t < 1) {
        this.frame = requestAnimationFrame(step);
      }
    };
    this.frame = requestAnimationFrame(step);
  }
}