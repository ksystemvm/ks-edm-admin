from rest_framework import serializers
from apps.inmuebles.models import Propiedad
from apps.contratos.models import TipoConcepto, Contrato, ContratoConcepto


class TipoConceptoSerializer(serializers.ModelSerializer):
    class Meta:
        model = TipoConcepto
        fields = '__all__'


class ContratoConceptoSerializer(serializers.ModelSerializer):
    tipo_concepto_nombre = serializers.CharField(source='tipo_concepto.nombre', read_only=True)
    moneda_codigo = serializers.CharField(source='moneda.codigo', read_only=True)
    moneda_simbolo = serializers.CharField(source='moneda.simbolo', read_only=True)

    class Meta:
        model = ContratoConcepto
        fields = '__all__'


class ContratoSerializer(serializers.ModelSerializer):
    cliente_razon_social = serializers.CharField(source='cliente.razon_social', read_only=True)
    cliente_rif = serializers.CharField(source='cliente.rif_cedula', read_only=True)
    propiedad_codigo = serializers.CharField(source='propiedad.codigo_identificador', read_only=True)
    estado_display = serializers.CharField(source='get_estado_display', read_only=True)
    conceptos = ContratoConceptoSerializer(many=True, read_only=True)

    class Meta:
        model = Contrato
        fields = '__all__'

    def _sincronizar_estado_propiedad(self, contrato: Contrato):
        if contrato.estado == Contrato.Estados.ACTIVO:
            contrato.propiedad.estado = Propiedad.Estados.ALQUILADO
            contrato.propiedad.save(update_fields=['estado'])
        elif contrato.estado in [Contrato.Estados.VENCIDO, Contrato.Estados.RESCINDIDO]:
            tiene_otro_activo = Contrato.objects.filter(
                propiedad=contrato.propiedad, estado=Contrato.Estados.ACTIVO
            ).exclude(pk=contrato.pk).exists()
            if not tiene_otro_activo:
                contrato.propiedad.estado = Propiedad.Estados.DISPONIBLE
                contrato.propiedad.save(update_fields=['estado'])

    def create(self, validated_data):
        contrato = super().create(validated_data)
        self._sincronizar_estado_propiedad(contrato)
        return contrato

    def update(self, instance, validated_data):
        contrato = super().update(instance, validated_data)
        self._sincronizar_estado_propiedad(contrato)
        return contrato