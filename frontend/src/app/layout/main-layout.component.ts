import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/services/auth.service';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen flex bg-slate-100">
      <!-- Sidebar -->
      <aside class="w-64 bg-slate-900 text-slate-200 flex flex-col shrink-0">
        <div class="px-6 py-5 border-b border-slate-800">
          <span class="text-xl font-bold tracking-tight text-white">KS Rental Admin</span>
          <p class="text-xs text-slate-400 mt-0.5">Gestión Comercial & Cobranza</p>
        </div>

        <nav class="flex-1 px-3 py-4 space-y-1 text-sm">
          <a
            routerLink="/dashboard"
            routerLinkActive="bg-indigo-600 text-white"
            class="flex items-center gap-3 rounded-lg px-3 py-2.5 font-medium hover:bg-slate-800 transition"
          >
            Dashboard Financiero
          </a>
          <a
            routerLink="/estado-cuenta"
            routerLinkActive="bg-indigo-600 text-white"
            class="flex items-center gap-3 rounded-lg px-3 py-2.5 font-medium hover:bg-slate-800 transition"
          >
            Períodos y Cobranza
          </a>
          <a
            routerLink="/movimientos"
            routerLinkActive="bg-indigo-600 text-white"
            class="flex items-center gap-3 rounded-lg px-3 py-2.5 font-medium hover:bg-slate-800 transition"
          >
            Caja y Movimientos
          </a>
          <a
            routerLink="/contratos"
            routerLinkActive="bg-indigo-600 text-white"
            class="flex items-center gap-3 rounded-lg px-3 py-2.5 font-medium hover:bg-slate-800 transition"
          >
            Contratos y Conceptos
          </a>
          <a
            routerLink="/propiedades"
            routerLinkActive="bg-indigo-600 text-white"
            class="flex items-center gap-3 rounded-lg px-3 py-2.5 font-medium hover:bg-slate-800 transition"
          >
            Edificio y Propiedades
          </a>
          <a
            routerLink="/terceros"
            routerLinkActive="bg-indigo-600 text-white"
            class="flex items-center gap-3 rounded-lg px-3 py-2.5 font-medium hover:bg-slate-800 transition"
          >
            Clientes y Beneficiarios
          </a>
          <a
            routerLink="/tasas"
            routerLinkActive="bg-indigo-600 text-white"
            class="flex items-center gap-3 rounded-lg px-3 py-2.5 font-medium hover:bg-slate-800 transition"
          >
            Tasas BCV / Binance
          </a>

          @if (auth.isAdmin()) {
            <div class="pt-3 mt-3 border-t border-slate-800">
              <p class="px-3 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Administración</p>
              <a
                routerLink="/usuarios"
                routerLinkActive="bg-indigo-600 text-white"
                class="flex items-center gap-3 rounded-lg px-3 py-2.5 font-medium hover:bg-slate-800 transition"
              >
                Usuarios y Roles
              </a>
            </div>
          }
        </nav>

        <div class="p-4 border-t border-slate-800 bg-slate-950/50">
          @if (auth.currentUser(); as user) {
            <div class="flex items-center justify-between">
              <div>
                <p class="text-sm font-semibold text-white">{{ user.first_name || user.username }}</p>
                <span class="inline-block mt-0.5 rounded bg-indigo-500/20 px-2 py-0.5 text-[11px] font-medium text-indigo-300">
                  {{ user.rol_display }}
                </span>
              </div>
              <button
                (click)="auth.logout()"
                class="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-red-600 hover:text-white transition"
              >
                Salir
              </button>
            </div>
          }
        </div>
      </aside>

      <!-- Main Content -->
      <main class="flex-1 overflow-y-auto p-6 lg:p-8">
        <router-outlet />
      </main>
    </div>
  `,
})
export class MainLayoutComponent {
  readonly auth = inject(AuthService);
}