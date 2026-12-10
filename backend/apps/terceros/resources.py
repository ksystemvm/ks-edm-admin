from import_export import resources, fields
from import_export.widgets import ForeignKeyWidget
from apps.terceros.models import Contacto, Cliente, CategoriaBeneficiario, Beneficiario


class ContactoResource(resources.ModelResource):
    class Meta:
        model = Contacto
        import_id_fields = ('tipo_documento', 'numero_documento')
        fields = ('tipo_documento', 'numero_documento', 'nombres', 'apellidos', 'telefono', 'email', 'direccion')


class ClienteResource(resources.ModelResource):
    contacto_documento = fields.Field(
        column_name='contacto_numero_documento',
        attribute='contacto_principal',
        widget=ForeignKeyWidget(Contacto, field='numero_documento'),
    )

    class Meta:
        model = Cliente
        import_id_fields = ('rif_cedula',)
        fields = (
            'tipo_persona', 'rif_cedula', 'razon_social',
            'contacto_documento', 'telefono_empresa', 'email_facturacion', 'direccion_fiscal'
        )


class BeneficiarioResource(resources.ModelResource):
    categoria = fields.Field(
        column_name='categoria',
        attribute='categoria',
        widget=ForeignKeyWidget(CategoriaBeneficiario, field='nombre'),
    )

    class Meta:
        model = Beneficiario
        import_id_fields = ('rif_cedula',)
        fields = ('categoria', 'rif_cedula', 'nombre_razon_social', 'datos_bancarios')