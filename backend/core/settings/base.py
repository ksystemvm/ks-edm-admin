"""
Configuración base para el proyecto (KS Invoice System).
Estandarizado para Django 4.2 LTS y Python 3.12.
"""

import os
import sys
from datetime import timedelta
from pathlib import Path
from decouple import config
from celery.schedules import crontab
from corsheaders.defaults import default_headers


# Directorio raíz del proyecto
BASE_DIR = Path(__file__).resolve().parent.parent.parent

# Agregar la carpeta 'apps' al path de Python para permitir importaciones directas
# sys.path.insert(0, str(BASE_DIR / 'apps'))

# SECURITY WARNING: keep the secret key used in production secret!
SECRET_KEY = config('SECRET_KEY', default='django-insecure-key-default-dev')

INSTALLED_APPS = [
    # Apps de Django
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',

    # Librerías de terceros
    'rest_framework',
    'rest_framework_simplejwt',
    'corsheaders',
    'drf_spectacular',
    'drf_spectacular_sidecar',
    'django_filters',
    'django_celery_beat',

    # Módulos del sistema
    'apps.authentication',
    'apps.companies',
    'apps.register',
    'apps.building',
    'apps.contracts',
    'apps.billing',
    'apps.expenses',
    'apps.reports',
]

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.security.SecurityMiddleware',
    'whitenoise.middleware.WhiteNoiseMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'core.middleware.CompanyContextMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'core.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'core.wsgi.application'

AUTH_USER_MODEL = 'authentication.User'

AUTHENTICATION_BACKENDS = [
    # 'apps.authentication.backends.EmailOrUsernameModelBackend', # Backend personalizado primero
    'django.contrib.auth.backends.ModelBackend',                # Backend nativo por defecto
]


# Database
# https://docs.djangoproject.com/en/6.1/ref/settings/#databases

# DATABASES = {
#     'default': {
#         'ENGINE': 'django.db.backends.sqlite3',
#         'NAME': BASE_DIR / 'db.sqlite3',
#     }
# }


# Password validation
# https://docs.djangoproject.com/en/6.1/ref/settings/#auth-password-validators

AUTH_PASSWORD_VALIDATORS = [
    {
        'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator',
    },
]


# Internationalization
# Configuración de localización e idioma (Español)

LANGUAGE_CODE = 'es-ve'
TIME_ZONE = 'America/Caracas'
USE_I18N = True
USE_TZ = True

# Archivos estáticos y de medios
STATIC_URL = 'static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'
STATIC_ROOT.mkdir(parents=True, exist_ok=True)
STATICFILES_DIRS = [BASE_DIR / 'static']

MEDIA_URL = 'media/'
MEDIA_ROOT = BASE_DIR / 'media'

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

CORS_ALLOW_HEADERS = list(default_headers) + [
    "x-company-id",
]


# Email
# https://docs.djangoproject.com/en/6.1/topics/email/#topic-email-configuration

# MAILERS = {
#     'default': {
#         'BACKEND': 'django.core.mail.backends.console.EmailBackend',
#     },
# }

# Django REST Framework
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': (
        'rest_framework_simplejwt.authentication.JWTAuthentication',
    ),
    'DEFAULT_PERMISSION_CLASSES': (
        'rest_framework.permissions.IsAuthenticated',
    ),

    # Manejo de Excepciones
    'EXCEPTION_HANDLER': 'core.exceptions.custom_exception_handler',
    'DEFAULT_RENDERER_CLASSES': (
        'core.renderers.CustomJSONRenderer',
        'rest_framework.renderers.BrowsableAPIRenderer',
    ),
    'DEFAULT_SCHEMA_CLASS': 'drf_spectacular.openapi.AutoSchema',

    # Motores de filtrado predeterminados para todos los ViewSets
    'DEFAULT_FILTER_BACKENDS': (
        'django_filters.rest_framework.DjangoFilterBackend',
        'rest_framework.filters.SearchFilter',
        'rest_framework.filters.OrderingFilter',
    ),
    
    # Paginación global predeterminada
    'DEFAULT_PAGINATION_CLASS': 'core.pagination.StandardResultsSetPagination',
    'PAGE_SIZE': 10,
}

# Configuración de SimpleJWT para autenticación de API
SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(minutes=60),     # Duración del Token de Acceso
    'REFRESH_TOKEN_LIFETIME': timedelta(days=7),        # Duración del Token de Refresco
    'ROTATE_REFRESH_TOKENS': True,                       # Genera un nuevo Refresh Token al refrescar
    'BLACKLIST_AFTER_ROTATION': True,                   # Invalida el Refresh Token anterior
    'UPDATE_LAST_LOGIN': True,                           # Actualiza la fecha de último ingreso del usuario

    'ALGORITHM': 'HS256',
    'SIGNING_KEY': SECRET_KEY,
    # 'VERIFYING_KEY': None,
    # 'AUDIENCE': None,
    # 'ISSUER': None,
    'AUTH_HEADER_TYPES': ('Bearer',),                    # Encabezado en HTTP: Authorization: Bearer <token>
    'AUTH_HEADER_NAME': 'HTTP_AUTHORIZATION',
    'USER_ID_FIELD': 'id',
    'USER_ID_CLAIM': 'user_id',

    'AUTH_TOKEN_CLASSES': ('rest_framework_simplejwt.tokens.AccessToken',),
    'TOKEN_TYPE_CLAIM': 'token_type',
}


SPECTACULAR_SETTINGS = {
    'TITLE': 'KS Rental Admin API',
    'DESCRIPTION': 'API para la gestión de alquiler de locales, edificios y centros comerciales.',
    'VERSION': '1.0.0',
    'SERVE_INCLUDE_SCHEMA': False,
    'COMPONENT_SPLIT_REQUEST': True,

    # Servir recursos de Swagger localmente sin peticiones externas
    'SWAGGER_UI_DIST': 'SIDECAR',
    'SWAGGER_UI_FAVICON_HREF': 'SIDECAR',
    'REDOC_DIST': 'SIDECAR',

    # Soporte en Swagger para Bearer Token y Cabecera de Empresa
    'APPEND_COMPONENTS': {
        'securitySchemes': {
            'jwtAuth': {
                'type': 'http',
                'scheme': 'bearer',
                'bearerFormat': 'JWT',
            },
            'CompanyHeader': {
                'type': 'apiKey',
                'in': 'header',
                'name': 'x-company-id',
                'description': 'ID de la empresa activa sobre la que se opera',
            }
        }
    },

    # Configuración del esquema de seguridad JWT para Swagger UI
    # 'SECURITY_DEFINITIONS': {
    #     'jwtAuth': {
    #         'type': 'apiKey',
    #         'in': 'header',
    #         'name': 'Authorization',
    #         'description': 'Ingrese el token con el formato: Bearer <su_token_jwt>',
    #     }
    # },
    'SECURITY': [{'jwtAuth': [], 'CompanyHeader': []}],
    
    # Personalización visual de la documentación
    'SWAGGER_UI_SETTINGS': {
        'deepLinking': True,
        'persistAuthorization': True,  # Mantiene el token al recargar la página
        'displayOperationId': True,
    },
}

# Configuración de Celery & Redis
CELERY_BROKER_URL = os.environ.get('CELERY_BROKER_URL', 'redis://127.0.0.1:6379/0')
CELERY_RESULT_BACKEND = os.environ.get('CELERY_RESULT_BACKEND', 'redis://127.0.0.1:6379/0')
CELERY_ACCEPT_CONTENT = ['json']
CELERY_TASK_SERIALIZER = 'json'
CELERY_RESULT_SERIALIZER = 'json'
CELERY_TIMEZONE = TIME_ZONE
CELERY_BEAT_SCHEDULER = 'django_celery_beat.schedulers:DatabaseScheduler'

CELERY_BEAT_SCHEDULE = {
    # Generar facturas el primer día de cada mes a las 00:05 AM
    'generate-monthly-invoices-every-first-of-month': {
        'task': 'billing.generate_monthly_invoices',
        'schedule': crontab(day_of_month='1', hour='0', minute='5'),
    },
    # Revisar y marcar contratos vencidos todos los días a las 01:00 AM
    'update-expired-contracts-daily': {
        'task': 'contracts.update_expired_contracts',
        'schedule': crontab(hour='1', minute='0'),
    },
    # Enviar recordatorios de cobro los días 3 de cada mes a las 08:00 AM
    'send-payment-reminders-monthly': {
        'task': 'billing.send_payment_reminders',
        'schedule': crontab(day_of_month='3', hour='8', minute='0'),
    },
}


