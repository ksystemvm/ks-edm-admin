import { Injectable, computed, inject, signal } from '@angular/core';
import { BreakpointObserver } from '@angular/cdk/layout';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';

export type RangeScreenX = '' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type RangeScreenY = '' | 'xs' | 'sm' | 'md' | 'lg';

@Injectable({ providedIn: 'root' })
export class BreakPointService {
  private readonly breakpointObserver = inject(BreakpointObserver);

  public xl = toSignal(
    this.breakpointObserver.observe('(min-width: 1360px)').pipe(map(state => state.matches)),
    { initialValue: false }
  );

  public lg = toSignal(
    this.breakpointObserver.observe('(min-width: 1024px)').pipe(map(state => state.matches)),
    { initialValue: false }
  );

  public max_w_lg = toSignal(
    this.breakpointObserver.observe('(max-width: 1024px)').pipe(map(state => state.matches)),
    { initialValue: false }
  );

  public max_w_md = toSignal(
    this.breakpointObserver.observe('(max-width: 768px)').pipe(map(state => state.matches)),
    { initialValue: false }
  );

  public md = toSignal(
    this.breakpointObserver.observe('(min-width: 768px)').pipe(map(state => state.matches)),
    { initialValue: false }
  );

  public sm = toSignal(
    this.breakpointObserver.observe('(max-width: 640px)').pipe(map(state => state.matches)),
    { initialValue: false }
  );

  public xs = toSignal(
    this.breakpointObserver.observe('(max-width: 480px)').pipe(map(state => state.matches)),
    { initialValue: false }
  );  

  //----

  public h_lg = toSignal(
    this.breakpointObserver.observe('(min-height: 768px)').pipe(map(state => state.matches)),
    { initialValue: false }
  );

  public h_md = toSignal(
    this.breakpointObserver.observe('(min-height: 640px)').pipe(map(state => state.matches)),
    { initialValue: false }
  );

  public h_sm = toSignal(
    this.breakpointObserver.observe('(max-height: 640px)').pipe(map(state => state.matches)),
    { initialValue: false }
  );

  public h_xs = toSignal(
    this.breakpointObserver.observe('(max-height: 480px)').pipe(map(state => state.matches)),
    { initialValue: false }
  );  

  /**
   * md (max: 768) + h_sm (max: 640)
   */
  public isMobile_h() {
    return ((this.max_w_md() || this.md()) && this.h_sm());
  }

  public isMobile(): boolean {
    return (this.xs() || this.sm());
  }

  public isFull_lg() {
    return (this.xl() || this.lg()) && (this.h_lg() || this.h_md());
  }

  public isFull_md() {
    return (this.lg() || this.md()) && (this.h_md() || this.h_sm());
  }

  public isMax_md() {
    return (this.md() && (!this.sm || !this.xs));
  }
/**
 * Devuelve _true_ si la pantalla es mayor o igual a 1024px.
 *
 * @memberof BreakPointService
 */
  public isMin_lg() {
    return (this.lg() || this.xl())
  }

}