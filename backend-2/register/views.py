from rest_framework import viewsets, filters
from django_filters.rest_framework import DjangoFilterBackend
from django.http import JsonResponse
from django.db.models import Value, CharField
from django.db.models.functions import Concat
from rest_framework.permissions import IsAuthenticated
from .models import (
    Country, State, Person, Tenant, Floor, Property, Price, Currency, Exchange, Building
)
from .serializers import (
    CountrySerializer, StateSerializer, PersonSerializer,
    TenantSerializer, FloorSerializer, PropertySerializer,
    BuildingSerializer, CurrencySerializer, PriceSerializer,
    ExchangeSerializer,
)

class CountryViewSet(viewsets.ModelViewSet):
    queryset = Country.objects.all()
    serializer_class = CountrySerializer
    permission_classes = [IsAuthenticated]
    
    # def get_queryset(self):
    #     return Country.objects.annotate(
    #         country_show_name=Concat(
    #             'country_name', Value(' ('), 'country_code', Value(')'),
    #             output_field=CharField()
    #         ),
    #     ).order_by('country_name')

    filter_backends = [filters.OrderingFilter, filters.SearchFilter]
    search_fields = ["country_name", "country_code"]
    ordering_fields = ['country_name', 'country_code', 'id']
    ordering = ['country_name']

class StateViewSet(viewsets.ModelViewSet):
    queryset = State.objects.all()
    serializer_class = StateSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter, filters.SearchFilter]
    filterset_fields = ['country_id']
    search_fields = ["state_name", "country__country_name"]
    ordering_fields = ['state_name', 'country__country_code']
    ordering = ['state_name', 'country__country_code']

class PersonViewSet(viewsets.ModelViewSet):
    queryset = Person.objects.select_related('country', 'state').all()
    serializer_class = PersonSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter, DjangoFilterBackend]
    filterset_fields = ['type', 'doc_type', 'country', 'state']
    search_fields = ["first_name", "last_name", "personal_id", 'email']

class TenantViewSet(viewsets.ModelViewSet):
    queryset = Tenant.objects.select_related('person').all()
    serializer_class = TenantSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter, DjangoFilterBackend]
    filterset_fields = ['is_active']
    search_fields = ["company_name", "company_id", "person__first_name", "person__last_name", "person__personal_id"]

class CurrencyViewSet(viewsets.ModelViewSet):
    queryset = Currency.objects.all()
    serializer_class = CurrencySerializer
    permission_classes = [IsAuthenticated]

class ExchangeViewSet(viewsets.ModelViewSet):
    queryset = Exchange.objects.select_related('currency').all()
    serializer_class = ExchangeSerializer
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['currency', 'date']





class BuildingViewSet(viewsets.ModelViewSet):
    queryset = Building.objects.select_related('owner', 'currency').all()
    serializer_class = BuildingSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter]
    search_fields = ['building_name', 'building_rif', 'owner__first_name', 'owner__personal_id']

class FloorViewSet(viewsets.ModelViewSet):
    queryset = Floor.objects.select_related('building').all()
    serializer_class = FloorSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['building'] 

class PropertyViewSet(viewsets.ModelViewSet):
    queryset = Property.objects.select_related('floor__building').prefetch_related('prices').all()
    serializer_class = PropertySerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter, DjangoFilterBackend]
    search_fields = ["number"]
    filterset_fields = ['floor', 'property_type', 'property_state', 'floor__building']

class PriceViewSet(viewsets.ModelViewSet):
    queryset = Price.objects.all()
    serializer_class = PriceSerializer
    permission_classes = [IsAuthenticated]


def mock_users_view(request):
    users_list = [
        {
            'name': 'Alice Johnson',
            'role': 'UX Designer',
            'avatar': 'https://i.pravatar.cc/150?img=47',
            'bio': 'Creative designer focused on delivering intuitive user experiences.'
        },
        {
            'name': 'Bob Smith',
            'role': 'Backend Developer',
            'avatar': 'https://i.pravatar.cc/150?img=13',
            'bio': 'Loves databases, APIs, and optimizing server performance.'
        },
        {
            'name': 'Charlie Davis',
            'role': 'Project Manager',
            'avatar': 'https://i.pravatar.cc/150?img=60',
            'bio': 'Organizing chaos and helping teams deliver great software.'
        }
    ]
    return JsonResponse(users_list, safe=False)