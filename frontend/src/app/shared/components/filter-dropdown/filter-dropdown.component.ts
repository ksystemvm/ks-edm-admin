import { Component, ElementRef, HostListener, computed, inject, input, output, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { twMerge } from 'tailwind-merge';

export interface FilterOption {
  id: string;
  label: string;
  value: string;
}

export interface FilterGroup {
  id: string;
  title: string;
  type: 'radio' | 'checkbox-multi' | 'checkbox-boolean';
  options?: FilterOption[];
}

export type FilterState = Record<string, string | string[] | boolean>;

@Component({
  selector: 'app-filter-dropdown',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './filter-dropdown.component.html'
})
export class FilterDropdownComponent {
  private elementRef = inject(ElementRef);

  // Inputs y Outputs
  public filterGroups = input.required<FilterGroup[]>();
  public initialValues = input<FilterState>({});
  public filtersChanged = output<FilterState>();
  public queryParams = output<Record<string, string>>();

  // Estado del dropdown y de los valores
  public isOpen = signal<boolean>(false);
  public filterValues = signal<FilterState>({});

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
    return twMerge(
      // Posicionamiento y base móvil (se adapta al ancho de la pantalla con márgenes seguros)
      'fixed inset-x-4 top-20 z-50 max-h-[80vh] flex flex-col bg-white border border-slate-200 rounded-xl shadow-xl',
      // En pantallas medianas/grandes vuelve a posicionarse relativo al botón
      'md:absolute md:inset-x-auto md:right-0 md:top-full md:mt-2 md:max-h-[75vh]',
      // Ancho dinámico según si existen grupos con múltiples opciones
      this.hasMultipleOptionsGroup() ? 'md:w-[560px]' : 'md:w-80'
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


  
}