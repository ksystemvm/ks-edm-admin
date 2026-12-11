import { Injectable, computed, inject, signal } from '@angular/core';
import { BreakpointObserver } from '@angular/cdk/layout';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';


@Injectable({ providedIn: 'root' })
export class LayoutService {
  private readonly breakpointObserver = inject(BreakpointObserver);

  public readonly lg = toSignal(
    this.breakpointObserver.observe('(min-width: 768px)').pipe(map(state => state.matches)),
    { initialValue: false }
  );

  public readonly md = toSignal(
    this.breakpointObserver.observe('(min-width: 640px)').pipe(map(state => state.matches)),
    { initialValue: false }
  );

  public readonly sm = toSignal(
    this.breakpointObserver.observe('(max-width: 640px)').pipe(map(state => state.matches)),
    { initialValue: false }
  );

  public readonly xs = toSignal(
    this.breakpointObserver.observe('(max-width: 360px)').pipe(map(state => state.matches)),
    { initialValue: false }
  );  

  public readonly isMobile = computed(() => {
    return this.xs() || this.sm();
  })

  public readonly h_sm = toSignal(
    this.breakpointObserver.observe('(max-height: 360px)').pipe(map(state => state.matches)),
    { initialValue: false }
  );  

}