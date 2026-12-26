import { Injectable, DestroyRef, inject, signal, computed } from '@angular/core';
import { EMPTY, fromEvent, merge } from 'rxjs';
import { debounceTime, distinctUntilChanged, map } from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

export type HorizontalBreakpoint = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
export type VerticalBreakpoint = 'compact' | 'medium' | 'tall';
export type ScreenOrientation = 'portrait' | 'landscape';
export type ViewportFormat = 'mobile' | 'compact-landscape' | 'tablet' | 'desktop';

export interface ViewportSize {
  width: number;
  height: number;
}

export interface ComponentViewportSettings {
  /** Width threshold (px) below which mobile format applies (default: 768 / md) */
  mobileMaxWidth?: number;
  /** Width threshold (px) from which desktop format applies (default: 1024 / lg) */
  desktopMinWidth?: number;
  /** Height threshold (px) below which vertical space is treated as compact (default: 520) */
  compactMaxHeight?: number;
  /** If true, prioritizes 'compact-landscape' when landscape height drops below compactMaxHeight */
  prioritizeHeight?: boolean;
}

const DEFAULT_THRESHOLDS = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
  compactHeight: 520,
  tallHeight: 720,
  debounceMs: 120
} as const;

@Injectable({
  providedIn: 'root'
})
export class ViewportService {
  private readonly destroyRef = inject(DestroyRef);

  // Base reactive state (SSR-safe initialization)
  public readonly size = signal<ViewportSize>(this.readViewportSize());

  // Exact dimensions (px)
  public readonly width = computed<number>(() => this.size().width);
  public readonly height = computed<number>(() => this.size().height);

  // Horizontal Tailwind-aligned breakpoints
  public readonly horizontalBreakpoint = computed<HorizontalBreakpoint>(() => {
    const w = this.width();
    if (w < DEFAULT_THRESHOLDS.sm) return 'xs';
    if (w < DEFAULT_THRESHOLDS.md) return 'sm';
    if (w < DEFAULT_THRESHOLDS.lg) return 'md';
    if (w < DEFAULT_THRESHOLDS.xl) return 'lg';
    if (w < DEFAULT_THRESHOLDS['2xl']) return 'xl';
    return '2xl';
  });

  public readonly isMobile = computed<boolean>(() => this.width() < DEFAULT_THRESHOLDS.md);
  public readonly isTablet = computed<boolean>(
    () => this.width() >= DEFAULT_THRESHOLDS.md && this.width() < DEFAULT_THRESHOLDS.lg
  );
  public readonly isDesktop = computed<boolean>(() => this.width() >= DEFAULT_THRESHOLDS.lg);

  // Vertical breakpoints (critical for rotated screens & browser chrome)
  public readonly verticalBreakpoint = computed<VerticalBreakpoint>(() => {
    const h = this.height();
    if (h < DEFAULT_THRESHOLDS.compactHeight) return 'compact';
    if (h < DEFAULT_THRESHOLDS.tallHeight) return 'medium';
    return 'tall';
  });

  public readonly isCompactHeight = computed<boolean>(() => this.height() < DEFAULT_THRESHOLDS.compactHeight);
  public readonly isMediumHeight = computed<boolean>(
    () => this.height() >= DEFAULT_THRESHOLDS.compactHeight && this.height() < DEFAULT_THRESHOLDS.tallHeight
  );
  public readonly isTallHeight = computed<boolean>(() => this.height() >= DEFAULT_THRESHOLDS.tallHeight);

  // Orientation & combined states
  public readonly orientation = computed<ScreenOrientation>(() =>
    this.width() > this.height() ? 'landscape' : 'portrait'
  );
  public readonly isLandscape = computed<boolean>(() => this.orientation() === 'landscape');
  public readonly isPortrait = computed<boolean>(() => this.orientation() === 'portrait');

  /** Detects rotated phones inside mobile browsers (wide screen, very limited height) */
  public readonly isMobileLandscape = computed<boolean>(
    () => this.isLandscape() && this.isCompactHeight()
  );

  constructor() {
    if (typeof window === 'undefined') return;

    // Listen to window resize, rotation changes and visualViewport (address bar / keyboard)
    const resizeSources$ = merge(
      fromEvent(window, 'resize'),
      fromEvent(window, 'orientationchange'),
      window.visualViewport ? fromEvent(window.visualViewport, 'resize') : EMPTY
    );

    resizeSources$
      .pipe(
        debounceTime(DEFAULT_THRESHOLDS.debounceMs),
        map(() => this.readViewportSize()),
        distinctUntilChanged(
          (prev, curr) => prev.width === curr.width && prev.height === curr.height
        ),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((nextSize) => {
        this.size.set(nextSize);
      });
  }

  /**
   * Resolves the best layout format based on each component's custom settings.
   * Reactive when called inside a computed() signal.
   */
  public resolveFormat(settings: ComponentViewportSettings = {}): ViewportFormat {
    const {
      mobileMaxWidth = DEFAULT_THRESHOLDS.md,
      desktopMinWidth = DEFAULT_THRESHOLDS.lg,
      compactMaxHeight = DEFAULT_THRESHOLDS.compactHeight,
      prioritizeHeight = true
    } = settings;

    const w = this.width();
    const h = this.height();
    const landscape = w > h;

    if (prioritizeHeight && landscape && h < compactMaxHeight) {
      return 'compact-landscape';
    }

    if (w < mobileMaxWidth) return 'mobile';
    if (w >= desktopMinWidth) return 'desktop';
    return 'tablet';
  }

  /**
   * Checks whether current usable height is below a component-specific threshold.
   */
  public isHeightBelow(maxHeightPx: number): boolean {
    console.log('H:', this.height());
    console.log('W:', this.width());
    return this.height() < maxHeightPx;
  }

  /**
   * Calculates safe maximum height (px) for modals, dropdowns or scrollable panels
   * by subtracting fixed chrome/offsets (navbar, margins, trigger position).
   */
  public getAvailableHeight(offsetPx: number, minHeightPx = 160): number {
    return Math.max(minHeightPx, this.height() - offsetPx);
  }

  private readViewportSize(): ViewportSize {
    if (typeof window === 'undefined') {
      return { width: 1024, height: 768 };
    }

    const vv = window.visualViewport;
    // Ignore pinch-zoom (scale !== 1) so zooming in does not flip layout breakpoints
    const useVisualViewport = Boolean(vv && vv.scale === 1);

    return {
      width: Math.round(useVisualViewport ? vv!.width : window.innerWidth),
      height: Math.round(useVisualViewport ? vv!.height : window.innerHeight)
    };
  }
}