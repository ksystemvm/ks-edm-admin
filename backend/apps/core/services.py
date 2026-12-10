from decimal import Decimal, ROUND_HALF_UP
from statistics import median
import urllib3
import requests
from bs4 import BeautifulSoup
from django.utils import timezone
from apps.core.models import Moneda, TasaCambio

urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)


class ScraperTasasError(Exception):
    pass


def obtener_tasas_bcv() -> dict[str, Decimal]:
    """
    Extrae las tasas oficiales USD/VES y EUR/VES publicadas en la página del BCV.
    """
    url = 'https://www.bcv.org.ve/'
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    }
    try:
        response = requests.get(url, headers=headers, timeout=20, verify=False)
        response.raise_for_status()
    except requests.RequestException as exc:
        raise ScraperTasasError(f"Error conectando con BCV: {exc}") from exc

    soup = BeautifulSoup(response.text, 'html.parser')
    resultados = {}

    selectores = {'USD': '#dolar strong', 'EUR': '#euro strong'}
    for codigo, selector in selectores.items():
        elemento = soup.select_one(selector)
        if not elemento:
            raise ScraperTasasError(f"No se encontró el contenedor HTML para {codigo} en BCV.")
        texto_valor = elemento.get_text(strip=True).replace('.', '').replace(',', '.')
        resultados[codigo] = Decimal(texto_valor).quantize(Decimal('0.000001'), rounding=ROUND_HALF_UP)

    return resultados


def obtener_tasa_binance_p2p(filas: int = 10) -> Decimal:
    """
    Consulta el endpoint público de Binance P2P para USDT/VES filtrando comerciantes verificados
    y devuelve la mediana de los primeros anuncios para evitar valores atípicos.
    """
    url = 'https://p2p.binance.com/bapi/c2c/v2/friendly/c2c/adv/search'
    payload = {
        'fiat': 'VES',
        'page': 1,
        'rows': filas,
        'tradeType': 'BUY',
        'asset': 'USDT',
        'countries': [],
        'proMerchantAds': False,
        'shieldMerchantAds': False,
        'publisherType': 'merchant',
        'payTypes': [],
    }
    headers = {'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0'}

    try:
        response = requests.post(url, json=payload, headers=headers, timeout=20)
        response.raise_for_status()
        data = response.json()
    except (requests.RequestException, ValueError) as exc:
        raise ScraperTasasError(f"Error consultando Binance P2P: {exc}") from exc

    anuncios = data.get('data') or []
    precios = [Decimal(item['adv']['price']) for item in anuncios if item.get('adv', {}).get('price')]

    if not precios:
        raise ScraperTasasError("Binance P2P no devolvió anuncios válidos para USDT/VES.")

    valor_mediana = Decimal(str(median(precios))).quantize(Decimal('0.000001'), rounding=ROUND_HALF_UP)
    return valor_mediana


def sincronizar_tasas_automaticas(usuario=None) -> list[TasaCambio]:
    """
    Ejecuta la captura de BCV (USD, EUR) y Binance P2P (USDT) y guarda el histórico en TasaCambio.
    """
    ahora = timezone.now()
    ves = Moneda.objects.get(codigo='VES')
    registradas = []

    tasas_bcv = obtener_tasas_bcv()
    for codigo in ('USD', 'EUR'):
        moneda_origen = Moneda.objects.get(codigo=codigo)
        tasa_obj = TasaCambio.objects.create(
            moneda_origen=moneda_origen,
            moneda_destino=ves,
            tasa=tasas_bcv[codigo],
            fuente=TasaCambio.Fuentes.BCV,
            fecha_vigencia=ahora,
            registrado_por=usuario,
        )
        registradas.append(tasa_obj)

    usdt = Moneda.objects.get(codigo='USDT')
    tasa_usdt = obtener_tasa_binance_p2p()
    registradas.append(
        TasaCambio.objects.create(
            moneda_origen=usdt,
            moneda_destino=ves,
            tasa=tasa_usdt,
            fuente=TasaCambio.Fuentes.BINANCE_P2P,
            fecha_vigencia=ahora,
            registrado_por=usuario,
        )
    )

    return registradas