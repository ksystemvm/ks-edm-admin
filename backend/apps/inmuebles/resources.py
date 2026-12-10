from import_export import resources, fields
from import_export.widgets import ForeignKeyWidget
from apps.inmuebles.models import Edificio, Piso, TipoPropiedad, Propiedad


class PisoResource(resources.ModelResource):
    edificio = fields.Field(
        column_name='edificio_rif',
        attribute='edificio',
        widget=ForeignKeyWidget(Edificio, field='rif'),
    )

    class Meta:
        model = Piso
        import_id_fields = ('edificio', 'numero_nivel')
        fields = ('edificio', 'numero_nivel', 'orden', 'descripcion')


class PropiedadResource(resources.ModelResource):
    edificio = fields.Field(
        column_name='edificio_rif',
        attribute='edificio',
        widget=ForeignKeyWidget(Edificio, field='rif'),
    )
    piso = fields.Field(
        column_name='piso_nivel',
        attribute='piso',
        widget=ForeignKeyWidget(Piso, field='numero_nivel'),
    )
    tipo = fields.Field(
        column_name='tipo_propiedad',
        attribute='tipo',
        widget=ForeignKeyWidget(TipoPropiedad, field='nombre'),
    )

    class Meta:
        model = Propiedad
        import_id_fields = ('edificio', 'codigo_identificador')
        fields = ('edificio', 'piso', 'tipo', 'codigo_identificador', 'area_m2', 'estado', 'observaciones')