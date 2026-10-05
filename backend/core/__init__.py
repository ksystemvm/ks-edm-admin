import pymysql
from .celery import app as celery_app

# Instala PyMySQL como el driver oficial de MySQLdb para Django
pymysql.install_as_MySQLdb()

__all__ = ('celery_app',)