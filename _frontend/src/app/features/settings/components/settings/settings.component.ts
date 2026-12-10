import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GeneralSettingsComponent } from '../general-settings/general-settings.component';
import { CurrenciesRatesComponent } from '../currencies-rates/currencies-rates.component';
import { BillingCatalogsComponent } from '../billing-catalogs/billing-catalogs.component';
import { TeamMembersComponent } from '../team-members/team-members.component';

type SettingsTab = 'general' | 'currencies' | 'billing' | 'team';

@Component({
  selector: 'app-settings',
  imports: [
    GeneralSettingsComponent,
    CurrenciesRatesComponent,
    BillingCatalogsComponent,
    TeamMembersComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6">
      <div>
        <h1 class="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Configuración de Empresa
        </h1>
        <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Administra los parámetros fiscales, políticas de contratos, monedas, impuestos y permisos de equipo.
        </p>
      </div>

      <!-- Barra de pestañas deslizable en móvil -->
      <div class="border-b border-slate-200 dark:border-slate-800 overflow-x-auto">
        <nav class="flex gap-2 min-w-max pb-px" aria-label="Secciones de configuración">
          @for (tab of tabs; track tab.id) {
            <button
              type="button"
              (click)="activeTab.set(tab.id)"
              [class]="
                activeTab() === tab.id
                  ? 'border-brand-600 text-brand-600 dark:border-brand-400 dark:text-brand-400 font-semibold'
                  : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
              "
              class="px-4 py-2.5 text-sm border-b-2 transition-colors whitespace-nowrap"
            >
              {{ tab.label }}
            </button>
          }
        </nav>
      </div>

      <!-- Contenido dinámico según pestaña activa -->
      @switch (activeTab()) {
        @case ('general') {
          <app-general-settings />
        }
        @case ('currencies') {
          <app-currencies-rates />
        }
        @case ('billing') {
          <app-billing-catalogs />
        }
        @case ('team') {
          <app-team-members />
        }
      }
    </div>
  `,
})
export class SettingsComponent {
  readonly activeTab = signal<SettingsTab>('general');

  readonly tabs: { id: SettingsTab; label: string }[] = [
    { id: 'general', label: 'Empresa y Parámetros' },
    { id: 'currencies', label: 'Monedas y Tasas' },
    { id: 'billing', label: 'Impuestos y Formas de Pago' },
    { id: 'team', label: 'Equipo y Roles' },
  ];
}