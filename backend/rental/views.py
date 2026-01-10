from rest_framework import viewsets
from .models import Rental
from .serializers import RentalSerializer # Asume que RentalSerializer está definido

class RentalViewSet(viewsets.ModelViewSet):
    """
    Proporciona endpoints CRUD para el modelo Rental (Arrendamientos).
    """
    queryset = Rental.objects.all().order_by('-created_at')
    serializer_class = RentalSerializer