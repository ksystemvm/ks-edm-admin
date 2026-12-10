import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MaestrosService } from '../../core/services/maestros.service';
import { CsvImportResult } from '../../core/models/api.models';

@Component({
  selector: 'app-csv-import-modal',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <div class="w-full max-w-2xl rounded-xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        <div class="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h3 class="text-lg font-semibold text-slate-900">Importación Masiva CSV — {{ titulo() }}</h3>
          <button (click)="cerrar.emit()" class="text-slate-400 hover:text-slate-600 text-xl">&times;</button>
        </div>

        <div class="p-6 space-y-5">
          <div class="flex items-center justify-between rounded-lg bg-slate-50 p-4 border border-slate-200">
            <div>
              <p class="text-sm font-medium text-slate-800">1. Descarga la plantilla oficial</p>
              <p class="text-xs text-slate-500">Incluye los encabezados exactos requeridos por el sistema.</p>
            </div>
            <button
              type="button"
              (click)="descargarPlantilla()"
              class="rounded-lg border border-indigo-600 px-3.5 py-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-50"
            >
              Descargar Plantilla .CSV
            </button>
          </div>

          <div>
            <label class="block text-sm font-medium text-slate-700 mb-2">2. Selecciona el archivo CSV</label>
            <input
              type="file"
              accept=".csv,text/csv"
              (change)="onFileSelected($event)"
              class="block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-indigo-600 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-indigo-700"
            />
          </div>

          @if (resultado(); as res) {
            <div class="rounded-lg border p-4" [ngClass]="res.tiene_errores ? 'border-red-200 bg-red-50' : 'border-emerald-200 bg-emerald-50'">
              <p class="text-sm font-semibold" [ngClass]="res.tiene_errores ? 'text-red-800' : 'text-emerald-800'">
                {{ res.dry_run ? 'Resultado de Simulación (Sin guardar aún)' : 'Importación Completada' }}
              </p>
              <div class="mt-2 flex flex-wrap gap-3 text-xs">
                @for (item of res.totales | keyvalue; track item.key) {
                  <span class="rounded bg-white px-2.5 py-1 font-medium text-slate-700 shadow-xs">
                    {{ item.key }}: {{ item.value }}
                  </span>
                }
              </div>

              @if (res.errores.length > 0) {
                <div class="mt-3 max-h-40 overflow-y-auto rounded border border-red-200 bg-white p-2 text-xs text-red-700">
                  @for (err of res.errores; track $index) {
                    <div class="border-b border-red-100 py-1 last:border-0">
                      <strong>Fila {{ err.fila }}:</strong> {{ err.error }}
                    </div>
                  }
                </div>
              }
            </div>
          }
        </div>

        <div class="flex justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
          <button
            type="button"
            (click)="cerrar.emit()"
            class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            [disabled]="!archivo() || cargando()"
            (click)="procesar(true)"
            class="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
          >
            Validar Archivo
          </button>
          <button
            type="button"
            [disabled]="!archivo() || cargando() || resultado()?.tiene_errores"
            (click)="procesar(false)"
            class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            Confirmar e Importar
          </button>
        </div>
      </div>
    </div>
  `,
})
export class CsvImportModalComponent {
  private readonly maestrosService = inject(MaestrosService);

  readonly titulo = input.required<string>();
  readonly endpoint = input.required<string>();
  readonly cerrar = output<void>();
  readonly importado = output<void>();

  readonly archivo = signal<File | null>(null);
  readonly cargando = signal(false);
  readonly resultado = signal<CsvImportResult | null>(null);

  onFileSelected(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    this.archivo.set(inputEl.files?.[0] ?? null);
    this.resultado.set(null);
  }

  descargarPlantilla(): void {
    const ep = this.endpoint();
    this.maestrosService.descargarPlantillaCsv(ep).subscribe((blob) => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `plantilla_${ep.replace('/', '_')}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    });
  }

  procesar(dryRun: boolean): void {
    const file = this.archivo();
    if (!file) return;
    this.cargando.set(true);

    this.maestrosService.importarCsv(this.endpoint(), file, dryRun).subscribe({
      next: (res) => {
        this.resultado.set(res);
        this.cargando.set(false);
        if (!dryRun && !res.tiene_errores) {
          this.importado.emit();
        }
      },
      error: (err) => {
        this.cargando.set(false);
        if (err.error?.errores) {
          this.resultado.set(err.error);
        }
      },
    });
  }
}