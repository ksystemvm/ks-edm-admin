export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}



export interface TasaVigenteItem {
  tasa: number;
  fuente: 'BCV' | 'BINANCE_P2P' | 'MANUAL' | 'CSV';
  fecha_vigencia: string;
}

export interface AuditoriaIntegridad {
  ok: boolean;
  total_alertas: number;
  propiedades_alquiladas_sin_contrato: Array<{ id: number; codigo: string; edificio: string }>;
  contratos_activos_sin_cargo_en_mes: Array<{
    contrato_id: number;
    codigo_contrato: string;
    cliente: string;
    propiedad: string;
  }>;
  propiedades_estado_desincronizado: Array<{
    contrato: string;
    propiedad: string;
    estado_actual: string;
  }>;
}

export interface DashboardResumen {
  fecha_corte: string;
  mes_actual: string;
  tasas_vigentes: Record<string, TasaVigenteItem>;
  ocupacion: {
    total: number;
    alquiladas: number;
    disponibles: number;
    mantenimiento: number;
    porcentaje_ocupacion: number;
  };
  flujo_caja_mes_usd: {
    ingresos: number;
    egresos: number | null;
    balance_neto: number | null;
  };
  resumen_cartera_por_moneda: Array<{
    moneda__codigo: string;
    moneda__simbolo: string;
    total_facturado: number;
    total_mora: number;
    total_cobrado: number;
  }>;
  estados_cargos_mes_actual: Record<string, number>;
  top_cuentas_por_cobrar: Array<{
    contrato__id: number;
    contrato__codigo_contrato: string;
    contrato__cliente__razon_social: string;
    contrato__propiedad__codigo_identificador: string;
    moneda__codigo: string;
    deuda_total: number;
    mora_acumulada: number;
  }>;
  auditoria_integridad: AuditoriaIntegridad;
}

export interface PeriodoCargo {
  id: number;
  contrato: number;
  contrato_codigo: string;
  cliente_id: number;
  cliente_razon_social: string;
  propiedad_codigo: string;
  contrato_concepto: number;
  concepto_nombre: string;
  periodo: string;
  moneda: number;
  moneda_codigo: string;
  moneda_simbolo: string;
  monto_original: number;
  monto_mora: number;
  monto_pagado: number;
  total_a_pagar: number;
  saldo_pendiente: number;
  monto_minimo_sin_mora: number;
  estado: 'PENDIENTE' | 'ABONADO' | 'SOLVENTE' | 'ANULADO';
  mora_exonerada: boolean;
  fecha_limite_prorroga: string | null;
  exonerado_por: number | null;
  exonerado_por_nombre: string | null;
  motivo_exoneracion: string;
  fecha_exoneracion: string | null;
}

export interface CsvImportResult {
  dry_run: boolean;
  tiene_errores: boolean;
  totales: Record<string, number>;
  errores: Array<{
    fila: number;
    error: string;
    datos: Record<string, unknown>;
  }>;
}

export interface Moneda {
  id: number;
  codigo: string;
  nombre: string;
  simbolo: string;
  es_moneda_base: boolean;
  activa: boolean;
}

export interface Cliente {
  id: number;
  tipo_persona: 'NATURAL' | 'JURIDICA';
  rif_cedula: string;
  razon_social: string;
  contacto_principal: number;
  contacto_nombre: string;
  contacto_documento: string;
  telefono_empresa: string;
  email_facturacion: string;
  direccion_fiscal: string;
  activo: boolean;
}

export interface Beneficiario {
  id: number;
  categoria: number;
  categoria_nombre: string;
  rif_cedula: string;
  nombre_razon_social: string;
  contacto: number | null;
  contacto_nombre: string | null;
  datos_bancarios: string;
  activo: boolean;
}

export type TipoMovimiento = 'ENTRADA_PAGO' | 'SALIDA_GASTO' | 'CARGO';

export type MetodoPago =
  | 'TRANSFERENCIA'
  | 'PAGO_MOVIL'
  | 'ZELLE'
  | 'EFECTIVO_USD'
  | 'EFECTIVO_VES'
  | 'USDT'
  | 'OTRO';

export interface DetallePagoPeriodo {
  id: number;
  periodo_cargo: number;
  periodo: string;
  concepto: string;
  moneda_cargo: string;
  monto_aplicado: number;
  tasa_conversion_aplicada: number;
}

export interface Movimiento {
  id: number;
  tipo_movimiento: TipoMovimiento;
  fecha_operacion: string;
  cliente: number | null;
  cliente_nombre: string | null;
  beneficiario: number | null;
  beneficiario_nombre: string | null;
  moneda: number;
  moneda_codigo: string;
  moneda_simbolo: string;
  monto: number;
  tasa_cambio: number | null;
  valor_tasa_aplicada: number;
  monto_equivalente_base: number;
  metodo_pago: MetodoPago;
  referencia: string;
  observaciones: string;
  registrado_por: number;
  registrado_por_nombre: string;
  anulado: boolean;
  detalles_pago: DetallePagoPeriodo[];
  created_at: string;
}

export interface AplicacionPagoInput {
  periodo_cargo: number;
  monto_aplicado: number;
  tasa_conversion?: number;
}

export interface Contacto {
  id: number;
  tipo_documento: 'V' | 'E' | 'P';
  numero_documento: string;
  documento_completo: string;
  nombres: string;
  apellidos: string;
  nombre_completo: string;
  telefono: string;
  email: string;
  direccion: string;
  activo: boolean;
}

export interface CategoriaBeneficiario {
  id: number;
  nombre: string;
  descripcion: string;
}

export interface Edificio {
  id: number;
  nombre: string;
  rif: string;
  direccion: string;
  representante_legal: number | null;
  representante_nombre?: string;
}

export interface Piso {
  id: number;
  edificio: number;
  edificio_nombre: string;
  numero_nivel: string;
  orden: number;
  descripcion: string;
}

export interface TipoPropiedad {
  id: number;
  nombre: string;
  descripcion: string;
}

export type EstadoPropiedad = 'DISPONIBLE' | 'ALQUILADO' | 'MANTENIMIENTO' | 'INACTIVO';

export interface Propiedad {
  id: number;
  edificio: number;
  edificio_nombre: string;
  piso: number;
  piso_nivel: string;
  tipo: number;
  tipo_nombre: string;
  codigo_identificador: string;
  area_m2: number;
  estado: EstadoPropiedad;
  estado_display: string;
  observaciones: string;
}

export interface TipoConcepto {
  id: number;
  nombre: string;
  es_predefinido: boolean;
  aplica_mora_por_defecto: boolean;
}

export interface ContratoConcepto {
  id: number;
  contrato: number;
  tipo_concepto: number;
  tipo_concepto_nombre: string;
  moneda: number;
  moneda_codigo: string;
  moneda_simbolo: string;
  monto: number;
  fecha_inicio: string;
  fecha_fin: string | null;
  aplica_mora: boolean;
  activo: boolean;
}

export type EstadoContrato = 'BORRADOR' | 'ACTIVO' | 'VENCIDO' | 'RESCINDIDO';

export interface Contrato {
  id: number;
  codigo_contrato: string;
  cliente: number;
  cliente_razon_social: string;
  cliente_rif: string;
  propiedad: number;
  propiedad_codigo: string;
  fecha_inicio: string;
  fecha_fin: string | null;
  estado: EstadoContrato;
  estado_display: string;
  porcentaje_mora: number;
  dia_corte_mora: number;
  porcentaje_exencion_mora: number;
  observaciones: string;
  conceptos: ContratoConcepto[];
}

export interface TasaCambio {
  id: number;
  moneda_origen: number;
  moneda_origen_codigo: string;
  moneda_destino: number;
  moneda_destino_codigo: string;
  tasa: number;
  fuente: 'BCV' | 'BINANCE_P2P' | 'MANUAL' | 'CSV';
  fuente_display: string;
  fecha_vigencia: string;
  registrado_por: number | null;
}
