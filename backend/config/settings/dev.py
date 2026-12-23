from .base import *

DEBUG = True
ALLOWED_HOSTS = ['localhost', '127.0.0.1', '192.168.110.50', '192.168.68.67']
CORS_ALLOW_ALL_ORIGINS = True

DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.sqlite3',
        'NAME': BASE_DIR / 'db.sqlite3',
    }
}



CORS_ALLOWED_ORIGINS = [
    "http://localhost:4200",
    "http://127.0.0.1:4200",
    "http://192.168.110.50:4200",
    "http://192.168.68.67:4200",
]

