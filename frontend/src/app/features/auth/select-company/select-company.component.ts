import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { UserCompanyMembership } from '../../../core/auth/auth.models';

@Component({
  selector: 'app-select-company',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen flex items-center justify-center bg-slate-100 dark:bg-slate-950 px-4 py-8">
      <div class="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-800 p-8">
        <div class="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-5 mb-6">
          <div>
            <h1 class="text-xl font-bold text-slate-900 dark:text-white">
              Seleccionar Empresa Operativa
            </h1>
            <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Hola, <span class="font-medium text-slate-700 dark:text-slate-200">{{ authService.currentUser()?.first_name || authService.currentUser()?.username }}</span>. Elige la empresa con la que deseas trabajar.
            </p>
          </div>

          <button
            type="button"
            (click)="authService.logout()"
            class="text-sm font-medium text-red-600 hover:text-red-700 dark:text-red-400"
          >
            Cerrar sesión
          </button>
        </div>

        @if (companies().length === 0) {
          <div class="text-center py-8">
            <p class="text-slate-600 dark:text-slate-400 text-sm mb-4">
              Tu usuario aún no tiene empresas activas asignadas.
            </p>
            <button
              type="button"
              (click)="reloadCompanies()"
              [disabled]="isReloading()"
              class="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 disabled:opacity-50"
            >
              {{ isReloading() ? 'Actualizando...' : 'Reintentar consulta' }}
            </button>
          </div>
        } @else {
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            @for (company of companies(); track company.id) {
              <button
                type="button"
                (click)="chooseCompany(company)"
                class="text-left p-5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-brand-500 dark:hover:border-brand-500 hover:bg-brand-50/40 dark:hover:bg-brand-950/20 transition-all group"
              >
                <div class="flex items-start justify-between gap-2">
                  <h2 class="font-semibold text-slate-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400">
                    {{ company.name }}
                  </h2>
                  @if (company.current_role) {
                    <span class="px-2 py-0.5 text-[11px] font-semibold rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {{ company.current_role }}
                    </span>
                  }
                </div>
                @if (company.tax_id) {
                  <p class="text-xs font-mono text-slate-500 dark:text-slate-400 mt-1.5">
                    ID Fiscal: {{ company.tax_id }}
                  </p>
                }
                @if (company.address) {
                  <p class="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">
                    {{ company.address }}
                  </p>
                }
              </button>
            }
          </div>
        }
      </div>
    </div>
  `,
})
export class SelectCompanyComponent {
  readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly companies = this.authService.companies;
  readonly isReloading = signal(false);

  chooseCompany(company: UserCompanyMembership): void {
    this.authService.selectCompany(company.id);
    this.router.navigate(['/dashboard']);
  }

  reloadCompanies(): void {
    this.isReloading.set(true);
    this.authService.fetchUserCompanies().subscribe({
      next: () => this.isReloading.set(false),
      error: () => this.isReloading.set(false),
    });
  }
}