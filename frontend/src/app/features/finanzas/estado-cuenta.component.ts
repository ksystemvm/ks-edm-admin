import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FinanzasService } from '../../core/services/finanzas.service';
import { AuthService } from '../../core/services/auth.service';
import { PeriodoCargo } from '../../core/models/api.models';

@Component({
  selector: 'app-estado-cuenta',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-slate-900">Períodos de Cargo y Solvencia</h1>
          <p class="text-sm text-slate-500">
            Corte día 6 (5% mora sobre original si el abono previo es menor al 70%)
          </p>
        </div>

        @if (auth.puedeEditar()) {
          <button
            (click)="generarCargos()"
            [disabled]="generando()"
            class="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {{ generando() ? 'Generando...' : 'Generar Cargos del Mes' }}
          </button>
        }
      </div>

      <!-- Filtros -->
      <div class="flex flex-wrap gap-3 bg-white p-4 rounded-xl border border-slate-200">
        <input
          type="text"
          [(ngModel)]="filtroBusqueda"
          (keyup.enter)="cargarPeriodos()"
          placeholder="Buscar por contrato, cliente o local..."
          class="flex-1 min-w-[220px] rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
        />
        <select
          [(ngModel)]="filtroEstado"
          (change)="cargarPeriodos()"
          class="rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
        >
          <option value="">Todos los estados</option>
          <option value="PENDIENTE">Pendiente</option>
          <option value="ABONADO">Abonado</option>
          <option value="SOLVENTE">Solvente</option>
        </select>
        <button
          (click)="cargarPeriodos()"
          class="rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
        >
          Filtrar
        </button>
      </div>

      <!-- Tabla de Períodos -->
      <div class="rounded-xl bg-white shadow-xs border border-slate-200 overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead class="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th class="px-4 py-3">Período</th>
                <th class="px-4 py-3">Inquilino / Local</th>
                <th class="px-4 py-3">Concepto</th>
                <th class="px-4 py-3 text-right">Original (70% mín.)</th>
                <th class="px-4 py-3 text-right">Mora (5%)</th>
                <th class="px-4 py-3 text-right">Pagado</th>
                <th class="px-4 py-3 text-right">Saldo</th>
                <th class="px-4 py-3 text-center">Estado</th>
                @if (auth.isAdmin()) {
                  <th class="px-4 py-3 text-center">Acción Admin</th>
                }
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200">
              @for (p of periodos(); track p.id) {
                <tr class="hover:bg-slate-50">
                  <td class="px-4 py-3 font-medium whitespace-nowrap">{{ p.periodo | date:'yyyy-MM' }}</td>
                  <td class="px-4 py-3">
                    <div class="font-medium text-slate-900">{{ p.cliente_razon_social }}</div>
                    <div class="text-xs text-slate-500">{{ p.contrato_codigo }} · {{ p.propiedad_codigo }}</div>
                  </td>
                  <td class="px-4 py-3">{{ p.concepto_nombre }}</td>
                  <td class="px-4 py-3 text-right">
                    <div>{{ p.moneda_simbolo }} {{ p.monto_original | number:'1.2-2' }}</div>
                    <div class="text-[11px] text-slate-400">
                      70%: {{ p.moneda_simbolo }} {{ p.monto_minimo_sin_mora | number:'1.2-2' }}
                    </div>
                  </td>
                  <td class="px-4 py-3 text-right">
                    @if (p.monto_mora > 0) {
                      <span class="font-semibold text-rose-600">
                        {{ p.moneda_simbolo }} {{ p.monto_mora | number:'1.2-2' }}
                      </span>
                    } @else if (p.mora_exonerada) {
                      <span class="rounded bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700" [title]="p.motivo_exoneracion">
                        Exonerada
                      </span>
                    } @else if (p.fecha_limite_prorroga) {
                      <span class="rounded bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                        Prórroga: {{ p.fecha_limite_prorroga }}
                      </span>
                    } @else {
                      <span class="text-slate-400">0.00</span>
                    }
                  </td>
                  <td class="px-4 py-3 text-right text-emerald-700">
                    {{ p.moneda_simbolo }} {{ p.monto_pagado | number:'1.2-2' }}
                  </td>
                  <td class="px-4 py-3 text-right font-bold">
                    {{ p.moneda_simbolo }} {{ p.saldo_pendiente | number:'1.2-2' }}
                  </td>
                  <td class="px-4 py-3 text-center">
                    <span
                      class="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                      [ngClass]="{
                        'bg-emerald-100 text-emerald-800': p.estado === 'SOLVENTE',
                        'bg-amber-100 text-amber-800': p.estado === 'ABONADO',
                        'bg-rose-100 text-rose-800': p.estado === 'PENDIENTE'
                      }"
                    >
                      {{ p.estado }}
                    </span>
                  </td>

                  @if (auth.isAdmin()) {
                    <td class="px-4 py-3 text-center">
                      @if (p.estado !== 'SOLVENTE' && p.estado !== 'ANULADO') {
                        <button
                          (click)="abrirModalExoneracion(p)"
                          class="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                        >
                          Prórroga / Exonerar
                        </button>
                      }
                    </td>
                  }
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      <!-- Modal Exclusivo ADMIN -->
      @if (periodoSeleccionado(); as sel) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div class="w-full max-w-lg rounded-xl bg-white p-6 shadow-2xl space-y-4">
            <h3 class="text-lg font-bold text-slate-900">
              Autorización de Prórroga / Exoneración de Mora
            </h3>
            <p class="text-xs text-slate-500">
              Contrato <strong>{{ sel.contrato_codigo }}</strong> — {{ sel.concepto_nombre }} ({{ sel.periodo | date:'yyyy-MM' }})
            </p>

            <div>
              <label class="block text-sm font-medium text-slate-700 mb-1">Tipo de Beneficio</label>
              <select
                [(ngModel)]="tipoExoneracion"
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="PRORROGA">Prórroga temporal (extender fecha límite sin mora)</option>
                <option value="DEFINITIVA">Exoneración definitiva de mora para este período</option>
              </select>
            </div>

            @if (tipoExoneracion() === 'PRORROGA') {
              <div>
                <label class="block text-sm font-medium text-slate-700 mb-1">Nueva Fecha Límite de Pago</label>
                <input
                  type="date"
                  [(ngModel)]="fechaProrroga"
                  class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            }

            <div>
              <label class="block text-sm font-medium text-slate-700 mb-1">Motivo de Autorización (Auditoría)</label>
              <textarea
                [(ngModel)]="motivoExoneracion"
                rows="3"
                placeholder="Ej: Acuerdo de pago aprobado por gerencia..."
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              ></textarea>
            </div>

            <div class="flex justify-end gap-3 pt-2">
              <button
                (click)="periodoSeleccionado.set(null)"
                class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
              >
                Cancelar
              </button>
              <button
                [disabled]="!formularioExoneracionValido()"
                (click)="confirmarExoneracion()"
                class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                Guardar Autorización
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class EstadoCuentaComponent implements OnInit {
  private readonly finanzasService = inject(FinanzasService);
  readonly auth = inject(AuthService);

  readonly periodos = signal<PeriodoCargo[]>([]);
  readonly generando = signal(false);
  readonly periodoSeleccionado = signal<PeriodoCargo | null>(null);

  readonly filtroBusqueda = signal('');
  readonly filtroEstado = signal('');
  readonly tipoExoneracion = signal<'PRORROGA' | 'DEFINITIVA'>('PRORROGA');
  readonly fechaProrroga = signal('');
  readonly motivoExoneracion = signal('');

  readonly formularioExoneracionValido = computed(() => {
    const motivoOk = this.motivoExoneracion().trim().length > 0;
    if (this.tipoExoneracion() === 'PRORROGA') {
      return motivoOk && this.fechaProrroga().length > 0;
    }
    return motivoOk;
  });

  ngOnInit(): void {
    this.cargarPeriodos();
  }

  cargarPeriodos(): void {
    this.finanzasService
      .getPeriodosCargo({ search: this.filtroBusqueda(), estado: this.filtroEstado() })
      .subscribe((res) => this.periodos.set(res.results));
  }

  generarCargos(): void {
    this.generando.set(true);
    this.finanzasService.generarCargosMensuales().subscribe({
      next: () => {
        this.generando.set(false);
        this.cargarPeriodos();
      },
      error: () => this.generando.set(false),
    });
  }

  abrirModalExoneracion(periodo: PeriodoCargo): void {
    this.periodoSeleccionado.set(periodo);
    this.tipoExoneracion.set('PRORROGA');
    this.fechaProrroga.set('');
    this.motivoExoneracion.set('');
  }

  confirmarExoneracion(): void {
    const sel = this.periodoSeleccionado();
    if (!sel || !this.formularioExoneracionValido()) return;

    this.finanzasService
      .exonerarMora(sel.id, {
        motivo: this.motivoExoneracion().trim(),
        fecha_limite_prorroga: this.tipoExoneracion() === 'PRORROGA' ? this.fechaProrroga() : null,
      })
      .subscribe(() => {
        this.periodoSeleccionado.set(null);
        this.cargarPeriodos();
      });
  }
}