import { ChangeDetectionStrategy, Component, inject, signal, computed, OnInit, input, output, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

import { BreakPointService } from '../../core/services/break-point.service';
import { LayoutService } from '../../core/services/layout.service';
import { SearchService, FilterType } from '../../core/services/search.service';
import { environment } from '../../../environments/environment';

import { ButtonComponent } from '../../shared/components/button/button.component';
import { DynamicInputComponent } from '../../shared/components/dynamic-input/dynamic-input.component';
import { DropdownMenuComponent, DropdownMenuItem } from '../../shared/components/dropdown-menu/dropdown-menu.component';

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
  imports: [CommonModule, RouterModule, ReactiveFormsModule, ButtonComponent, DynamicInputComponent, DropdownMenuComponent, NgIcon],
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
  readonly layoutService = inject(LayoutService);
  
  public searchControl = new FormControl<string>('', { nonNullable: true });

  readonly title = input<string>('');
  readonly subtitle = input<string>('');
  readonly useSearch = input<boolean>(true);
  readonly filters = input<FilterType[] | null>(null);
  
  ngOnInit(): void {
    this.searchControl.valueChanges
      .pipe(
        debounceTime(300), // Espera 300ms después de que el usuario deja de escribir
        distinctUntilChanged(), // Evita emitir si el valor es idéntico al anterior
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((value) => {
        this.searchService.updateSearch(value);
      });
    this.searchService.updateFilters(this.filters())
  }

  public onSearchSubmit(): void {
    this.searchService.updateSearch(this.searchControl.getRawValue());
    // if (this.router.url !== '/') {
    //   this.router.navigate(['/']);
    // }
  }

  loadFiltersToMenu = computed(() => {
    if (this.filters()) {
      return this.filters()?.map((f) => {
        const item: DropdownMenuItem = {
          id: '',
          label: '',
        }
      
      })
    }
  })

  // cargarDatos(): void {
  //   this.maestrosService.listar<Edificio>(MaestrosEndpoints.Edificio, { page_size: 20 }).subscribe((res) => {
  //     if (res.results[0]) {
  //       this.edificio.set({ ...res.results[0] });
  //     }
  //   });
  // }
}