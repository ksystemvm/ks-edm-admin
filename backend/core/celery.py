import os
from celery import Celery

# Establecer la configuración por defecto de Django para Celery
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings.development')

app = Celery('ks_rental_admin')

# Cargar configuraciones con prefijo CELERY_ desde settings.py
app.config_from_object('django.conf:settings', namespace='CELERY')

# Descubrir automáticamente tareas en el archivo tasks.py de cada app
app.autodiscover_tasks()


@app.task(bind=True, ignore_result=True)
def debug_task(self):
    """Tarea de prueba para verificar la conexión con Celery."""
    print(f'Request: {self.request!r}')