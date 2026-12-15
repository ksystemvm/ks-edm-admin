import { ChangeDetectionStrategy, Component, inject, signal, computed, OnInit, input, output, DestroyRef, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

import { BreakPointService } from '../../core/services/break-point.service';
import { LayoutService } from '../../core/services/layout.service';
import { SearchService } from '../../core/services/search.service';
import { environment } from '../../../environments/environment';

import { ButtonComponent } from '../../shared/components/button/button.component';
import { DynamicInputComponent } from '../../shared/components/dynamic-input/dynamic-input.component';
import { FilterDropdownComponent } from '../../shared/components/filter-dropdown/filter-dropdown.component';

import { 
  FilterState, 
  FilterGroup,
  QueryRequestType,
  FeatureAddButtonType,
} from '../../shared/components/components.interface';

import { NgIcon, provideIcons } from '@ng-icons/core';
import { 
  heroMagnifyingGlass, 
  heroPlus, 
  heroPhone, 
  heroEnvelope,
  heroExclamationCircle,
  heroCheckCircle,
  heroUser
} from '@ng-icons/heroicons/outline';

@Component({
  selector: 'app-feature-list-view-layout',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule, ButtonComponent, DynamicInputComponent, FilterDropdownComponent, NgIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './feature-list-view-layout.component.html',
    viewProviders: [
    provideIcons({
      heroMagnifyingGlass, heroPlus, heroPhone, heroEnvelope, heroExclamationCircle, heroCheckCircle, heroUser
    })
  ],
})
export class FeatureListViewLayoutComponent implements OnInit {
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);
  private searchService = inject(SearchService);

  readonly env = environment;
  readonly bp = inject(BreakPointService);
  readonly layout = inject(LayoutService);
  
  public searchControl = new FormControl<string>('', { nonNullable: true });

  readonly title = input<string>('');
  readonly subtitle = input<string>('');
  readonly useSearch = input<boolean>(true);
  readonly filterGroups = input<FilterGroup[]>([]);
  readonly initialFilters = input<FilterState>({});
  readonly addButton = input<FeatureAddButtonType | null>(null);
  
  public queryParams = output<Record<string, string>>();
  public queryRequest = output<QueryRequestType>();
  public addButtonClick = output();

  public activeFilters = signal<FilterState>({});
  
  constructor() {
    effect(() => {
      this.layout.reloadClasses();
    })
  }


  ngOnInit(): void {
    this.layout.reloadClasses();
    this.searchControl.valueChanges
      .pipe(
        debounceTime(300), // Espera 300ms después de que el usuario deja de escribir
        distinctUntilChanged(), // Evita emitir si el valor es idéntico al anterior
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((value) => {
        this.searchService.updateSearch(value);
      });
  }

  private setQueryRequest = computed(() => {
    const req: QueryRequestType = {
      search: this.searchService.searchTerm(),
      filters: this.activeFilters()
    };
    this.queryRequest.emit(req);
    return req;
  });


  public onSearchSubmit(): void {
    this.searchService.updateSearch(this.searchControl.getRawValue());
    this.setQueryRequest();
  }

  public onFiltersUpdated(newFilters: FilterState): void {
    this.activeFilters.set(newFilters);
    this.setQueryRequest();
  }

  public onQueryParamsChanged(newQuery: Record<string, string>): void {
    this.queryParams.emit(newQuery);
  }

  public onAddButtonClick(): void {
    this.addButton()?.action();
    this.addButtonClick.emit();
  }
  
}