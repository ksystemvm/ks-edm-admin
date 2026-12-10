import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AplicacionPagoInput,
  DashboardResumen,
  MetodoPago,
  Movimiento,
  PaginatedResponse,
  PeriodoCargo,
  TipoMovimiento,
} from '../models/api.models';

export interface CrearMovimientoPayload {
  tipo_movimiento: TipoMovimiento;
  fecha_operacion: string;
  cliente?: number | null;
  beneficiario?: number | null;
  moneda: number;
  monto: number;
  valor_tasa_aplicada?: number;
  metodo_pago: MetodoPago;
  referencia?: string;
  observaciones?: string;
  aplicaciones?: AplicacionPagoInput[];
}

@Injectable({ providedIn: 'root' })
export class FinanzasService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/finanzas`;

  getDashboard(): Observable<DashboardResumen> {
    return this.http.get<DashboardResumen>(`${this.baseUrl}/dashboard/`);
  }

  getPeriodosCargo(filtros: Record<string, string | number> = {}): Observable<PaginatedResponse<PeriodoCargo>> {
    let params = new HttpParams();
    Object.entries(filtros).forEach(([key, val]) => {
      if (val !== '' && val !== null && val !== undefined) {
        params = params.set(key, String(val));
      }
    });
    return this.http.get<PaginatedResponse<PeriodoCargo>>(`${this.baseUrl}/periodos-cargo/`, { params });
  }

  generarCargosMensuales(fechaHasta?: string): Observable<{
    mes_referencia: string;
    cargos_creados: number;
    cargos_existentes: number;
  }> {
    return this.http.post<{
      mes_referencia: string;
      cargos_creados: number;
      cargos_existentes: number;
    }>(`${this.baseUrl}/periodos-cargo/generar-cargos/`, {
      fecha_hasta: fechaHasta || null,
    });
  }

  exonerarMora(
    periodoId: number,
    payload: { motivo: string; fecha_limite_prorroga?: string | null }
  ): Observable<{ mensaje: string; periodo: PeriodoCargo }> {
    return this.http.post<{ mensaje: string; periodo: PeriodoCargo }>(
      `${this.baseUrl}/periodos-cargo/${periodoId}/exonerar-mora/`,
      payload
    );
  }

  getMovimientos(filtros: Record<string, string | number> = {}): Observable<PaginatedResponse<Movimiento>> {
    let params = new HttpParams();
    Object.entries(filtros).forEach(([key, val]) => {
      if (val !== '' && val !== null && val !== undefined) {
        params = params.set(key, String(val));
      }
    });
    return this.http.get<PaginatedResponse<Movimiento>>(`${this.baseUrl}/movimientos/`, { params });
  }

  registrarMovimiento(payload: CrearMovimientoPayload): Observable<Movimiento> {
    return this.http.post<Movimiento>(`${this.baseUrl}/movimientos/`, payload);
  }

  anularMovimiento(movimientoId: number): Observable<{ mensaje: string }> {
    return this.http.post<{ mensaje: string }>(`${this.baseUrl}/movimientos/${movimientoId}/anular/`, {});
  }
}