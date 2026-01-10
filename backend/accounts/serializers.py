from rest_framework import serializers
from .models import User

class UserSerializer(serializers.ModelSerializer):
    fullname = serializers.CharField(read_only=True)

    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'first_name', 'last_name', 
            'is_staff', 'fullname', 'role', 'phone',
        ]
        read_only_fields = ['id', 'fullname', 'role'] 