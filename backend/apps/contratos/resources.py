from import_export import resources, fields
from import_export.widgets import ForeignKeyWidget
from apps.core.models import Moneda
from apps.terceros.models import Cliente
from apps.inmuebles.models import Propiedad
from apps.contratos.models import Contrato, TipoConcepto, ContratoConcepto


class ContratoResource(resources.ModelResource):
    cliente = fields.Field(
        column_name='cliente_rif_cedula',
        attribute='cliente',
        widget=ForeignKeyWidget(Cliente, field='rif_cedula'),
    )
    propiedad = fields.Field(
        column_name='propiedad_codigo',
        attribute='propiedad',
        widget=ForeignKeyWidget(Propiedad, field='codigo_identificador'),
    )

    def after_save_instance(self, instance, row, **kwargs):
        if kwargs.get('dry_run'):
            return
        if instance.estado == Contrato.Estados.ACTIVO:
            instance.propiedad.estado = Propiedad.Estados.ALQUILADO
            instance.propiedad.save(update_fields=['estado'])

    class Meta:
        model = Contrato
        import_id_fields = ('codigo_contrato',)
        fields = (
            'codigo_contrato', 'cliente', 'propiedad', 'fecha_inicio', 'fecha_fin',
            'estado', 'porcentaje_mora', 'dia_corte_mora', 'porcentaje_exencion_mora', 'observaciones'
        )


class ContratoConceptoResource(resources.ModelResource):
    contrato = fields.Field(
        column_name='codigo_contrato',
        attribute='contrato',
        widget=ForeignKeyWidget(Contrato, field='codigo_contrato'),
    )
    tipo_concepto = fields.Field(
        column_name='tipo_concepto',
        attribute='tipo_concepto',
        widget=ForeignKeyWidget(TipoConcepto, field='nombre'),
    )
    moneda = fields.Field(
        column_name='moneda_codigo',
        attribute='moneda',
        widget=ForeignKeyWidget(Moneda, field='codigo'),
    )

    class Meta:
        model = ContratoConcepto
        fields = (
            'contrato', 'tipo_concepto', 'moneda', 'monto',
            'fecha_inicio', 'fecha_fin', 'aplica_mora', 'activo'
        )