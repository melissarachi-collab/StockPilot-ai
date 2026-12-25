from django.contrib import admin

# Register your models here.

#modifier
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import User


class CustomUserAdmin(UserAdmin):

    list_display = ("username", "email", "role", "is_active", "is_staff")

    fieldsets = UserAdmin.fieldsets + (
        ("Informations StockPilot", {"fields": ("role",)}),
    )

    add_fieldsets = UserAdmin.add_fieldsets + (
        ("Informations StockPilot", {"fields": ("email", "role")}),
    )


admin.site.register(User, CustomUserAdmin)
#modifier 