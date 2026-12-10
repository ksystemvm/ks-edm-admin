# """
# Carga automáticamente la configuración requerida según la variable DJANGO_ENV.
# """

# from decouple import config

# env = config('DJANGO_ENV', default='development')

# if env == 'production':
#     from .prod import *
# else:
#     from .dev import *