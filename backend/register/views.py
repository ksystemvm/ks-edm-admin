from rest_framework import viewsets, filters
from rest_framework.permissions import IsAuthenticated
from .models import (
    Country, State, Person, Tenant, Floor, Property, Price, Currency, Building
)
from .serializers import (
    CountrySerializer, PersonSerializer
)

class CountryViewSet(viewsets.ModelViewSet):
    queryset = Country.objects.all()
    serializer_class = CountrySerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter]
    search_fields = ["name", "code"]

class PersonViewSet(viewsets.ModelViewSet):
    queryset = Person.objects.all().order_by('last_name')
    serializer_class = PersonSerializer
    permission_classes = [IsAuthenticated]