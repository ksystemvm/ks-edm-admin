from django.core.management.base import BaseCommand
from django.utils import timezone
from apps.finanzas.models import PeriodoCargo


class Command(BaseCommand):
    help = 'Evalúa diariamente (desde el día 6) los períodos pendientes/abonados y aplica mora del 5% si pagaron <70%.'

    def handle(self, *args, **options):
        hoy = timezone.localdate()
        pendientes = PeriodoCargo.objects.filter(
            estado__in=[PeriodoCargo.Estados.PENDIENTE, PeriodoCargo.Estados.ABONADO],
            contrato_concepto__aplica_mora=True,
        ).select_related('contrato', 'contrato_concepto')

        con_mora = 0
        for periodo in pendientes:
            mora_previa = periodo.monto_mora
            periodo.evaluar_y_aplicar_mora(fecha_referencia=hoy)
            if mora_previa == 0 and periodo.monto_mora > 0:
                con_mora += 1

        self.stdout.write(self.style.SUCCESS(
            f"Evaluación completada ({hoy}): {pendientes.count()} períodos revisados, {con_mora} nuevas moras aplicadas."
        ))