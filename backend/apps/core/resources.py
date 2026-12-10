from import_export import resources, fields
from import_export.widgets import ForeignKeyWidget, DateTimeWidget
from apps.core.models import Moneda, TasaCambio


class TasaCambioResource(resources.ModelResource):
    moneda_origen = fields.Field(
        column_name='moneda_origen',
        attribute='moneda_origen',
        widget=ForeignKeyWidget(Moneda, field='codigo'),
    )
    moneda_destino = fields.Field(
        column_name='moneda_destino',
        attribute='moneda_destino',
        widget=ForeignKeyWidget(Moneda, field='codigo'),
    )
    fecha_vigencia = fields.Field(
        column_name='fecha_vigencia',
        attribute='fecha_vigencia',
        widget=DateTimeWidget(format='%Y-%m-%d %H:%M:%S'),
    )

    class Meta:
        model = TasaCambio
        fields = ('moneda_origen', 'moneda_destino', 'tasa', 'fecha_vigencia')
        export_order = fields

    def before_save_instance(self, instance, row, **kwargs):
        instance.fuente = TasaCambio.Fuentes.CSV
        user = kwargs.get('user')
        if user and getattr(user, 'is_authenticated', False):
            instance.registrado_por = user