
from rest_framework_simplejwt.views import TokenObtainPairView

from rest_framework.response import Response
from rest_framework import status
from rest_framework.views import APIView
from .models import User

from .serializers import (
    CustomTokenObtainPairSerializer,
    LogoutSerializer,
     UserCreateSerializer,
)
from rest_framework.permissions import AllowAny
from .permissions import IsAdmin
class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer


class LogoutView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LogoutSerializer(data=request.data)

        serializer.is_valid(raise_exception=True)

        serializer.save()

        return Response(
            {"detail": "Déconnexion réussie."},
            status=status.HTTP_205_RESET_CONTENT
        )



class UserCreateView(APIView):

    permission_classes = [IsAdmin]

    def post(self, request):

        serializer = UserCreateSerializer(data=request.data)

        serializer.is_valid(raise_exception=True)

        user = serializer.save()

        return Response(
            {
                "message": "Utilisateur créé avec succès.",
                "user": UserCreateSerializer(user).data
            },
            status=status.HTTP_201_CREATED
        )

   
class UserListView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        users = User.objects.all().order_by("id")

        serializer = UserCreateSerializer(
            users,
            many=True
        )

        return Response(serializer.data)

class UserDetailView(APIView):
    permission_classes = [IsAdmin]

    def get_object(self, pk):
        try:
            return User.objects.get(pk=pk)
        except User.DoesNotExist:
            return None

    def patch(self, request, pk):
        user = self.get_object(pk)

        if user is None:
            return Response(
                {"detail": "Utilisateur introuvable."},
                status=status.HTTP_404_NOT_FOUND
            )

        if "is_active" in request.data:
            user.is_active = request.data["is_active"]

        if "email" in request.data:
            user.email = request.data["email"]

        if "role" in request.data:
            user.role = request.data["role"]

        user.save()

        serializer = UserCreateSerializer(user)

        return Response(serializer.data)

    def delete(self, request, pk):
        user = self.get_object(pk)

        if user is None:
            return Response(
                {"detail": "Utilisateur introuvable."},
                status=status.HTTP_404_NOT_FOUND
            )

        # Empêcher la suppression de son propre compte
        if user.id == request.user.id:
            return Response(
                {"detail": "Vous ne pouvez pas supprimer votre propre compte."},
                status=status.HTTP_400_BAD_REQUEST
            )

        user.delete()

        return Response(
            {"detail": "Utilisateur supprimé avec succès."},
            status=status.HTTP_200_OK
        )