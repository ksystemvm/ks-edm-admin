import { Injectable, computed, inject, signal } from '@angular/core';
import { BreakpointObserver } from '@angular/cdk/layout';
import { toSignal } from '@angular/core/rxjs-interop';
import { twMerge } from 'tailwind-merge';
import { map } from 'rxjs';

import { BreakPointService } from './break-point.service';

export interface LayoutFeatureListViewSearchClasses {
  container?: string;
  formSearch?: string;
  inputSearch?: string;
}

@Injectable({ providedIn: 'root' })
export class LayoutService {
  private readonly breakpointObserver = inject(BreakpointObserver);
  private readonly bp = inject(BreakPointService);

  public layoutFeatureListViewSearchClasses

  lyFeatureListViewHeader = computed(() => {
    const base = twMerge(
      'flex flex-row justify-between gap-4 py-1 truncate'
    )
    if (this.bp.isFull_lg()) {
      return twMerge(
        base, 'items-start'
      );
    }
    return '';
  })

  lyFeatureListViewTitle = computed(() => {
    if (this.bp.isFull_lg()) {
      return 'text-3xl font-light tracking-wide';
    }
    return '';
  })

  lyFeatureListViewSearch = computed(() => {
    const baseContainer = twMerge(
      'w-full flex flex-col'
    )
    const baseFormSearch
    if (this.bp.isFull_lg()) {
      return {
        container: twMerge(baseContainer)
      }
    }
    return ;
  })


  public readonly lg = toSignal(
    this.breakpointObserver.observe('(min-width: 1024px)').pipe(map(state => state.matches)),
    { initialValue: false }
  );

  public readonly md = toSignal(
    this.breakpointObserver.observe('(min-width: 768px)').pipe(map(state => state.matches)),
    { initialValue: false }
  );

  public readonly sm = toSignal(
    this.breakpointObserver.observe('(max-width: 640px)').pipe(map(state => state.matches)),
    { initialValue: false }
  );

  public readonly xs = toSignal(
    this.breakpointObserver.observe('(max-width: 480px)').pipe(map(state => state.matches)),
    { initialValue: false }
  );  

  public readonly isMobile = computed(() => {
    return this.xs() || this.sm();
  })

  public readonly h_lg = toSignal(
    this.breakpointObserver.observe('(min-height: 768px)').pipe(map(state => state.matches)),
    { initialValue: false }
  );

  public readonly h_md = toSignal(
    this.breakpointObserver.observe('(min-height: 640px)').pipe(map(state => state.matches)),
    { initialValue: false }
  );

  public readonly h_sm = toSignal(
    this.breakpointObserver.observe('(max-height: 640px)').pipe(map(state => state.matches)),
    { initialValue: false }
  );

  public readonly h_xs = toSignal(
    this.breakpointObserver.observe('(max-height: 480px)').pipe(map(state => state.matches)),
    { initialValue: false }
  );  

  public readonly isMobile_h = computed(() => {
    return this.md() && this.h_sm();
  })

  public readonly isFull_lg = computed(() => {
    return this.lg() && this.h_lg();
  })


}