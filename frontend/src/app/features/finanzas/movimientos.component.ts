import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FinanzasService, CrearMovimientoPayload } from '../../core/services/finanzas.service';
import { MaestrosService } from '../../core/services/maestros.service';
import { AuthService } from '../../core/services/auth.service';
import {
  AplicacionPagoInput,
  Beneficiario,
  Cliente,
  MetodoPago,
  Moneda,
  Movimiento,
  PeriodoCargo,
  TasaVigenteItem,
  TipoMovimiento,
} from '../../core/models/api.models';

@Component({
  selector: 'app-movimientos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './movimientos.component.html',
})
export class MovimientosComponent implements OnInit {
  private readonly finanzasService = inject(FinanzasService);
  private readonly maestrosService = inject(MaestrosService);
  readonly auth = inject(AuthService);

  // Listado y filtros
  readonly movimientos = signal<Movimiento[]>([]);
  readonly filtroBusqueda = signal('');
  readonly filtroTipo = signal('');

  // Catálogos auxiliares
  readonly monedas = signal<Moneda[]>([]);
  readonly clientes = signal<Cliente[]>([]);
  readonly beneficiarios = signal<Beneficiario[]>([]);
  readonly tasasVigentes = signal<Record<string, TasaVigenteItem>>({});

  // Estado del modal
  readonly modalAbierto = signal(false);
  readonly guardando = signal(false);
  readonly errorFormulario = signal('');

  // Campos reactivos del formulario
  readonly tipoMovimiento = signal<TipoMovimiento>('ENTRADA_PAGO');
  readonly fechaOperacion = signal(new Date().toISOString().slice(0, 10));
  readonly clienteId = signal<number | null>(null);
  readonly beneficiarioId = signal<number | null>(null);
  readonly monedaId = signal<number | null>(null);
  readonly montoOperacion = signal<number>(0);
  readonly tasaVsUsd = signal<number>(1);
  readonly metodoPago = signal<MetodoPago>('TRANSFERENCIA');
  readonly referencia = signal('');
  readonly observaciones = signal('');

  // Conciliación de períodos
  readonly periodosCliente = signal<PeriodoCargo[]>([]);
  readonly cargandoPeriodos = signal(false);
  readonly asignaciones = signal<Record<number, number>>({});

  readonly monedaSeleccionada = computed(() =>
    this.monedas().find((m) => m.id === this.monedaId()) ?? null
  );

  // Convierte el monto ingresado a moneda base USD (para VES: monto / tasa_ves)
  readonly equivalenteUsd = computed(() => {
    const monto = Number(this.montoOperacion()) || 0;
    const codigo = this.monedaSeleccionada()?.codigo;
    const tasa = Number(this.tasaVsUsd()) || 1;
    if (monto <= 0) return 0;
    if (codigo === 'USD') return Number(monto.toFixed(2));
    if (codigo === 'VES') return Number((monto / tasa).toFixed(2));
    return Number((monto * tasa).toFixed(2));
  });

  readonly totalAsignadoUsd = computed(() => {
    const map = this.asignaciones();
    const suma = Object.values(map).reduce((acc, val) => acc + (Number(val) || 0), 0);
    return Number(suma.toFixed(2));
  });

  readonly saldoSinAsignarUsd = computed(() =>
    Number(Math.max(0, this.equivalenteUsd() - this.totalAsignadoUsd()).toFixed(2))
  );

  readonly formularioValido = computed(() => {
    if (!this.monedaId() || this.montoOperacion() <= 0 || !this.fechaOperacion()) return false;
    const tipo = this.tipoMovimiento();
    if (tipo === 'SALIDA_GASTO') return this.beneficiarioId() !== null;
    if (tipo === 'CARGO') return this.clienteId() !== null;
    return this.clienteId() !== null && this.totalAsignadoUsd() > 0;
  });

  ngOnInit(): void {
    this.cargarMovimientos();
    this.cargarCatalogos();
  }

  cargarMovimientos(): void {
    this.finanzasService
      .getMovimientos({ search: this.filtroBusqueda(), tipo_movimiento: this.filtroTipo() })
      .subscribe((res) => this.movimientos.set(res.results));
  }

  cargarCatalogos(): void {
    this.maestrosService.listar<Moneda>('core/monedas', { page_size: 50 }).subscribe((res) => {
      this.monedas.set(res.results);
      const base = res.results.find((m) => m.es_moneda_base) ?? res.results[0];
      if (base && !this.monedaId()) {
        this.monedaId.set(base.id);
      }
    });

    this.maestrosService
      .listar<Cliente>('terceros/clientes', { page_size: 500, activo: 'true' })
      .subscribe((res) => this.clientes.set(res.results));

    if (this.auth.isAdmin()) {
      this.maestrosService
        .listar<Beneficiario>('terceros/beneficiarios', { page_size: 500, activo: 'true' })
        .subscribe((res) => this.beneficiarios.set(res.results));
    }

    this.finanzasService.getDashboard().subscribe((dash) => {
      this.tasasVigentes.set(dash.tasas_vigentes);
    });
  }

  abrirModalNuevo(): void {
    this.errorFormulario.set('');
    this.tipoMovimiento.set('ENTRADA_PAGO');
    this.clienteId.set(null);
    this.beneficiarioId.set(null);
    this.montoOperacion.set(0);
    this.referencia.set('');
    this.observaciones.set('');
    this.periodosCliente.set([]);
    this.asignaciones.set({});
    const usd = this.monedas().find((m) => m.codigo === 'USD');
    if (usd) {
      this.monedaId.set(usd.id);
      this.tasaVsUsd.set(1);
    }
    this.modalAbierto.set(true);
  }

  onCambiarTipo(nuevoTipo: TipoMovimiento): void {
    this.tipoMovimiento.set(nuevoTipo);
    this.asignaciones.set({});
    if (nuevoTipo === 'ENTRADA_PAGO' && this.clienteId()) {
      this.cargarPeriodosPendientes(this.clienteId()!);
    }
  }

  onCambiarMoneda(nuevoId: number): void {
    this.monedaId.set(nuevoId);
    const mon = this.monedas().find((m) => m.id === nuevoId);
    const tasas = this.tasasVigentes();

    if (!mon || mon.codigo === 'USD') {
      this.tasaVsUsd.set(1);
    } else if (mon.codigo === 'VES') {
      this.tasaVsUsd.set(Number(tasas['USD']?.tasa || 1));
    } else if (mon.codigo === 'USDT') {
      const vesUsd = Number(tasas['USD']?.tasa || 1);
      const vesUsdt = Number(tasas['USDT']?.tasa || vesUsd);
      this.tasaVsUsd.set(Number((vesUsdt / vesUsd).toFixed(4)));
    } else if (mon.codigo === 'EUR') {
      const vesUsd = Number(tasas['USD']?.tasa || 1);
      const vesEur = Number(tasas['EUR']?.tasa || vesUsd);
      this.tasaVsUsd.set(Number((vesEur / vesUsd).toFixed(4)));
    }
  }

  onSeleccionarCliente(id: number | null): void {
    this.clienteId.set(id);
    this.asignaciones.set({});
    if (id && this.tipoMovimiento() === 'ENTRADA_PAGO') {
      this.cargarPeriodosPendientes(id);
    } else {
      this.periodosCliente.set([]);
    }
  }

  cargarPeriodosPendientes(clienteId: number): void {
    this.cargandoPeriodos.set(true);
    this.finanzasService
      .getPeriodosCargo({ contrato__cliente: clienteId, page_size: 200 })
      .subscribe({
        next: (res) => {
          const pendientes = res.results
            .filter((p) => p.estado === 'PENDIENTE' || p.estado === 'ABONADO')
            .sort((a, b) => a.periodo.localeCompare(b.periodo));
          this.periodosCliente.set(pendientes);
          this.cargandoPeriodos.set(false);
        },
        error: () => this.cargandoPeriodos.set(false),
      });
  }

  actualizarAsignacion(periodoId: number, valor: number, maxSaldo: number): void {
    const limpio = Math.max(0, Math.min(Number(valor) || 0, maxSaldo));
    this.asignaciones.update((prev) => ({ ...prev, [periodoId]: limpio }));
  }

  autoDistribuirPago(): void {
    let disponible = this.equivalenteUsd();
    const nuevoMapa: Record<number, number> = {};

    for (const p of this.periodosCliente()) {
      if (disponible <= 0) break;
      const aplicar = Math.min(disponible, Number(p.saldo_pendiente));
      nuevoMapa[p.id] = Number(aplicar.toFixed(2));
      disponible = Number((disponible - aplicar).toFixed(2));
    }
    this.asignaciones.set(nuevoMapa);
  }

  guardarMovimiento(): void {
    if (!this.formularioValido() || !this.monedaId()) return;
    this.guardando.set(true);
    this.errorFormulario.set('');

    const tipo = this.tipoMovimiento();
    const mon = this.monedaSeleccionada();
    const tasaIngresada = Number(this.tasaVsUsd()) || 1;
    // El backend multiplica monto * valor_tasa_aplicada para obtener equivalente USD
    const factorABaseUsd =
      mon?.codigo === 'VES' ? Number((1 / tasaIngresada).toFixed(6)) : tasaIngresada;

    const aplicaciones: AplicacionPagoInput[] =
      tipo === 'ENTRADA_PAGO'
        ? Object.entries(this.asignaciones())
            .filter(([, monto]) => monto > 0)
            .map(([id, monto]) => ({
              periodo_cargo: Number(id),
              monto_aplicado: monto,
              tasa_conversion: factorABaseUsd,
            }))
        : [];

    const payload: CrearMovimientoPayload = {
      tipo_movimiento: tipo,
      fecha_operacion: this.fechaOperacion(),
      cliente: tipo !== 'SALIDA_GASTO' ? this.clienteId() : null,
      beneficiario: tipo === 'SALIDA_GASTO' ? this.beneficiarioId() : null,
      moneda: this.monedaId()!,
      monto: Number(this.montoOperacion()),
      valor_tasa_aplicada: factorABaseUsd,
      metodo_pago: this.metodoPago(),
      referencia: this.referencia().trim(),
      observaciones: this.observaciones().trim(),
      aplicaciones,
    };

    this.finanzasService.registrarMovimiento(payload).subscribe({
      next: () => {
        this.guardando.set(false);
        this.modalAbierto.set(false);
        this.cargarMovimientos();
      },
      error: (err) => {
        this.guardando.set(false);
        this.errorFormulario.set(
          err.error?.detail || JSON.stringify(err.error) || 'Error al registrar el movimiento.'
        );
      },
    });
  }

  anular(mov: Movimiento): void {
    if (!confirm(`¿Seguro que deseas anular el movimiento #${mov.id} por ${mov.moneda_simbolo} ${mov.monto}?`)) {
      return;
    }
    this.finanzasService.anularMovimiento(mov.id).subscribe(() => this.cargarMovimientos());
  }

  etiquetaTipo(tipo: TipoMovimiento): string {
    const mapa: Record<TipoMovimiento, string> = {
      ENTRADA_PAGO: 'Entrada (Pago)',
      SALIDA_GASTO: 'Salida (Gasto)',
      CARGO: 'Cargo Adicional',
    };
    return mapa[tipo] ?? tipo;
  }
}