from django.contrib import admin
from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from apps.users.views import (
    CustomTokenObtainPairView,
    LogoutView,
      UserCreateView,
    UserListView,
    UserDetailView

)
from django.urls import path, include


urlpatterns = [
    path("admin/", admin.site.urls),
      path(
        "api/auth/login/",
        CustomTokenObtainPairView.as_view(),
        name="token_obtain_pair"
    ),

    path(
        "api/auth/refresh/",
        TokenRefreshView.as_view(),
        name="token_refresh"
    ),

    path(
    "api/auth/logout/",
    LogoutView.as_view(),
    name="logout"
),
    path(
        "api/users/",
        UserCreateView.as_view(),
        name="user_create"
    ),
    path(
    "api/users/list/",
    UserListView.as_view(),
    name="user-list"
),
path(
    "api/users/<int:pk>/",
    UserDetailView.as_view(),
    name="user-detail"
),
path(
    "api/inventory/", include("apps.inventory.urls")),

]

