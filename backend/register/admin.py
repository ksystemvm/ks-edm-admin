from django.contrib import admin
from .models import (
    Country, State, Person, Tenant, Floor, Currency, Building, Property, Price
)

admin.site.register(Country)
admin.site.register(State)
admin.site.register(Person)
admin.site.register(Tenant)
admin.site.register(Floor)
admin.site.register(Currency)
admin.site.register(Building)
admin.site.register(Property)
admin.site.register(Price)
# Register your models here.
