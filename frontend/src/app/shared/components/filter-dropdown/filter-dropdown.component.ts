import { Component, ElementRef, HostListener, computed, inject, input, output, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { twMerge } from 'tailwind-merge';

import { ViewportService } from '../../../core/services/viewport.service';
import { SearchService } from '../../../core/services/search.service';

import { FilterGroup, FilterState, QueryParams } from '../components.interface'

@Component({
  selector: 'app-filter-dropdown',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './filter-dropdown.component.html'
})
export class FilterDropdownComponent {
  private elementRef = inject(ElementRef);
  private sViewport = inject(ViewportService);
  private sSearch = inject(SearchService);

  public label = input<string>('Filtros');
  public filterGroups = input<FilterGroup[]>([]);
  public initialValues = input<FilterState>({});

  public filtersChanged = output<FilterState>();
  public queryParams = output<QueryParams>();

  public isOpen = signal<boolean>(false);

  public readonly panelFormat = computed(() =>
    this.sViewport.resolveFormat({
      mobileMaxWidth: 768,
      compactMaxHeight: 500,
      prioritizeHeight: true
    })
  );  

  constructor() {
    effect(() => {
      this.sSearch.setFilterInitialValues(this.initialValues());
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
        twMerge('absolute inset-x-auto right-0 top-full mt-2', wide ? 'w-140' : 'w-80')
    );
  });

  // Contador de filtros activos para el badge del botón
  public activeFiltersCount = computed<number>(() => {
    const state = this.sSearch.filterValues();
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
    this.sSearch.updateFilterValues(groupId, value);
    this.onFiltersChanged();
  }

  public onMultiCheckboxChange(groupId: string, value: string, event: Event): void {
    const isChecked = (event.target as HTMLInputElement).checked;
    const currentValues = this.sSearch.filterValues;

    currentValues.update((current) => {
      const list = Array.isArray(current[groupId]) ? [...(current[groupId] as string[])] : [];
      const updatedList = isChecked
        ? [...list, value]
        : list.filter((item) => item !== value);

      return {
        ...current,
        [groupId]: updatedList
      };
    });
    this.sSearch.filterValues.set(currentValues());
    this.filtersChanged.emit(this.sSearch.filterValues());
  }

  public onBooleanCheckboxChange(groupId: string, event: Event): void {
    const isChecked = (event.target as HTMLInputElement).checked;
    
    this.sSearch.updateFilterValues(groupId, isChecked);
    this.filtersChanged.emit(this.sSearch.filterValues());
  }

  // Helpers de lectura
  public isRadioSelected(groupId: string, value: string): boolean {
    return this.sSearch.filterValues()[groupId] === value;
  }

  public isCheckboxSelected(groupId: string, value: string): boolean {
    const list = this.sSearch.filterValues()[groupId];
    return Array.isArray(list) && list.includes(value);
  }

  public isBooleanChecked(groupId: string): boolean {
    return Boolean(this.sSearch.filterValues()[groupId]);
  }

  // Altura máxima segura según el margen superior que usa cada formato
  public readonly maxPanelHeight = computed<number>(() => {
    switch (this.panelFormat()) {
      case 'compact-landscape':
        // En horizontal corto: top-3 (12px) + bottom margin (12px) = 24px
        return this.sViewport.getAvailableHeight(24, 180);
      case 'mobile':
        // En vertical móvil: top-20 (80px) + bottom margin (16px) = 96px
        return this.sViewport.getAvailableHeight(96, 220);
      default:
        // En tablet/escritorio debajo del botón disparador
        return this.sViewport.getAvailableHeight(140, 260);
    }
  });

  // Mostrar backdrop oscuro tanto en vertical móvil como en horizontal compacto
  public readonly showBackdrop = computed<boolean>(() => {
    const format = this.panelFormat();
    return format === 'mobile' || format === 'compact-landscape';
  });

  public resetFilters(): void {
    this.sSearch.resetFilters();
    this.filtersChanged.emit(this.sSearch.filterValues());
    this.queryParams.emit(this.sSearch.queryParams());
  }

  public onFiltersChanged(): void {
    this.filtersChanged.emit(this.sSearch.filterValues());
  }


  
  
}