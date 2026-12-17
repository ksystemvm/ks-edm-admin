import { Injectable, signal, computed, DestroyRef, inject } from '@angular/core';
import { fromEvent } from 'rxjs';
import { debounceTime, startWith } from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Injectable({
  providedIn: 'root'
})
export class ViewportService {
  private destroyRef = inject(DestroyRef);

  // Ancho actual en píxeles
  public width = signal<number>(typeof window !== 'undefined' ? window.innerWidth : 1024);
  public height = signal<number>(typeof window !== 'undefined' ? window.innerHeight : 720);

  // Breakpoints estándar de Tailwind CSS como Signals derivados
  public isMaxWmd = computed(() => this.width() < 1024);
  public isMaxWsm = computed(() => this.width() < 768);
  public isMobile = computed(() => this.width() < 768);
  public isTablet = computed(() => this.width() >= 768 && this.width() < 1024);
  public isDesktop = computed(() => this.width() >= 1024);
  public isMobile_H = computed(() => this.width() <= 768 && this.height() <= 480);

  constructor() {
    if (typeof window !== 'undefined') {
      fromEvent(window, 'resize')
        .pipe(
          debounceTime(50), // Evita recalcular estilos cientos de veces por segundo
          startWith(null),
          takeUntilDestroyed(this.destroyRef)
        )
        .subscribe(() => {
          this.width.set(window.innerWidth);
          this.height.set(window.innerHeight);
        });
    }
  }
}