from django.contrib import admin
from .models import (
    Rental, RentalDetail, RentalCharge, 
    Operations, CategoryOperations, ChargeConcept
)

admin.site.register(Rental)
admin.site.register(RentalDetail)
admin.site.register(RentalCharge)
admin.site.register(Operations)
admin.site.register(CategoryOperations)
admin.site.register(ChargeConcept)