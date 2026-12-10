from django.core.management.base import BaseCommand
from apps.core.services import sincronizar_tasas_automaticas, ScraperTasasError


class Command(BaseCommand):
    help = 'Captura las tasas vigentes desde BCV (USD/EUR) y Binance P2P (USDT) hacia VES.'

    def handle(self, *args, **options):
        try:
            tasas = sincronizar_tasas_automaticas()
            for t in tasas:
                self.stdout.write(self.style.SUCCESS(f"Registrada: {t}"))
        except ScraperTasasError as exc:
            self.stderr.write(self.style.ERROR(str(exc)))