#!/usr/bin/env python
import os
import sys
from dotenv import load_dotenv


def main():
    load_dotenv()
    os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings.dev')
    try:
        from django.core.management import execute_from_command_line
    except ImportError as exc:
        raise ImportError(
            "No se pudo importar Django. Verifica que el entorno virtual esté activo."
        ) from exc
    execute_from_command_line(sys.argv)


if __name__ == '__main__':
    main()