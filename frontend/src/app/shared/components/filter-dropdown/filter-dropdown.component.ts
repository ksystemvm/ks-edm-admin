import { Component, ElementRef, HostListener, computed, inject, input, output, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { twMerge } from 'tailwind-merge';

import { ViewportService } from '../../../core/services/viewport.service';

import {
  FilterGroup,
  FilterState,
} from '../components.interface'

@Component({
  selector: 'app-filter-dropdown',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './filter-dropdown.component.html'
})
export class FilterDropdownComponent {
  private elementRef = inject(ElementRef);
  private viewport = inject(ViewportService);

  public label = input<string>('Filtros');

  // Inputs y Outputs
  public filterGroups = input.required<FilterGroup[]>();
  public initialValues = input<FilterState>({});
  public filtersChanged = output<FilterState>();
  public queryParams = output<Record<string, string>>();

  // Estado del dropdown y de los valores
  public isOpen = signal<boolean>(false);
  public filterValues = signal<FilterState>({});

  public readonly panelFormat = computed(() =>
    this.viewport.resolveFormat({
      mobileMaxWidth: 768,
      compactMaxHeight: 500,
      prioritizeHeight: true
    })
  );  

  constructor() {
    // Inicializar estado si se pasan valores por defecto
    effect(() => {
      const init = this.initialValues();
      if (Object.keys(init).length > 0 && Object.keys(this.filterValues()).length === 0) {
        this.filterValues.set({ ...init });
      }
      this.setQueryParams();
    });
  }

  // Detecta si algún grupo tiene más de 1 opción para expandir el ancho en desktop
  public hasMultipleOptionsGroup = computed<boolean>(() => {
    return this.filterGroups().some(
      (group) => (group.options?.length ?? 0) > 1
    );
  });

  // Clases dinámicas con twMerge: adaptable a móvil y expandible en desktop
  public dropdownPanelClass = computed(() => {
    const format = this.panelFormat();
    const wide = this.hasMultipleOptionsGroup();

    return twMerge(
      'flex flex-col bg-white border border-slate-200 rounded-xl shadow-xl z-50',
      format === 'mobile' && 'fixed inset-x-4 top-20',
      format === 'compact-landscape' && 'fixed inset-x-4 top-3',
      (format === 'tablet' || format === 'desktop') &&
        twMerge('absolute inset-x-auto right-0 top-full mt-2', wide ? 'w-[560px]' : 'w-80')
    );
  });

  // Contador de filtros activos para el badge del botón
  public activeFiltersCount = computed<number>(() => {
    const state = this.filterValues();
    let count = 0;
    for (const val of Object.values(state)) {
      if (Array.isArray(val)) count += val.length;
      else if (typeof val === 'boolean' && val) count += 1;
      else if (typeof val === 'string' && val !== '') count += 1;
    }
    return count;
  });

  // ==========================================
  // CONTROL DE APERTURA Y CIERRE EXTERNO
  // ==========================================

  public toggleDropdown(): void {
    this.isOpen.update((open) => !open);
  }

  public closeDropdown(): void {
    this.isOpen.set(false);
  }

  @HostListener('document:click', ['$event'])
  public onDocumentClick(event: MouseEvent): void {
    if (!this.isOpen()) return;

    const clickedInside = this.elementRef.nativeElement.contains(event.target);
    if (!clickedInside) {
      this.closeDropdown();
    }
  }

  // ==========================================
  // MANEJADORES DE FILTROS (NO CIERRAN EL MENÚ)
  // ==========================================

  public onRadioChange(groupId: string, value: string): void {
    this.filterValues.update((current) => ({
      ...current,
      [groupId]: value
    }));
    this.filtersChanged.emit(this.filterValues());
  }

  public onMultiCheckboxChange(groupId: string, value: string, event: Event): void {
    const isChecked = (event.target as HTMLInputElement).checked;

    this.filterValues.update((current) => {
      const list = Array.isArray(current[groupId]) ? [...(current[groupId] as string[])] : [];
      const updatedList = isChecked
        ? [...list, value]
        : list.filter((item) => item !== value);

      return {
        ...current,
        [groupId]: updatedList
      };
    });
    this.filtersChanged.emit(this.filterValues());
  }

  public onBooleanCheckboxChange(groupId: string, event: Event): void {
    const isChecked = (event.target as HTMLInputElement).checked;

    this.filterValues.update((current) => ({
      ...current,
      [groupId]: isChecked
    }));
    this.filtersChanged.emit(this.filterValues());
  }

  // Helpers de lectura
  public isRadioSelected(groupId: string, value: string): boolean {
    return this.filterValues()[groupId] === value;
  }

  public isCheckboxSelected(groupId: string, value: string): boolean {
    const list = this.filterValues()[groupId];
    return Array.isArray(list) && list.includes(value);
  }

  public isBooleanChecked(groupId: string): boolean {
    return Boolean(this.filterValues()[groupId]);
  }

  public resetFilters(): void {
    this.filterValues.set({ ...this.initialValues() });
    this.filtersChanged.emit(this.filterValues());
    this.setQueryParams();
  }

  public setQueryParams = computed(() => {
    const state = this.filterValues();
    const params: Record<string, string> = {};

    for (const [key, value] of Object.entries(state)) {
      if (Array.isArray(value) && value.length > 0) {
        params[key] = value.join(','); // Ej: categories=electronics,home
      } else if (typeof value === 'boolean' && value) {
        params[key] = 'true';
      } else if (typeof value === 'string' && value.trim() !== '') {
        params[key] = value;
      }
    }
    this.queryParams.emit(params);
    return params;
  });

  // Altura máxima segura según el margen superior que usa cada formato
  public readonly maxPanelHeight = computed<number>(() => {
    switch (this.panelFormat()) {
      case 'compact-landscape':
        // En horizontal corto: top-3 (12px) + bottom margin (12px) = 24px
        return this.viewport.getAvailableHeight(24, 180);
      case 'mobile':
        // En vertical móvil: top-20 (80px) + bottom margin (16px) = 96px
        return this.viewport.getAvailableHeight(96, 220);
      default:
        // En tablet/escritorio debajo del botón disparador
        return this.viewport.getAvailableHeight(140, 260);
    }
  });

  // Mostrar backdrop oscuro tanto en vertical móvil como en horizontal compacto
  public readonly showBackdrop = computed<boolean>(() => {
    const format = this.panelFormat();
    return format === 'mobile' || format === 'compact-landscape';
  });

  
  
}