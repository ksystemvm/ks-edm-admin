from django.core.management.base import BaseCommand
from apps.finanzas.services import generar_cargos_y_auditar


class Command(BaseCommand):
    help = 'Genera los cargos mensuales de contratos activos y ejecuta auditoría de ocupación.'

    def handle(self, *args, **options):
        resultado = generar_cargos_y_auditar()
        self.stdout.write(self.style.SUCCESS(
            f"Período {resultado['mes_referencia']}: "
            f"{resultado['cargos_creados']} creados, {resultado['cargos_existentes']} ya existentes."
        ))
        auditoria = resultado['auditoria']
        if not auditoria['ok']:
            self.stderr.write(self.style.WARNING(
                f"Alertas de auditoría detectadas ({auditoria['total_alertas']}): {auditoria}"
            ))
        else:
            self.stdout.write(self.style.SUCCESS("Auditoría OK: Todos los inquilinos tienen sus cargos al día."))