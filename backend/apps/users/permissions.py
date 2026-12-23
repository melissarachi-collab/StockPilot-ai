from rest_framework.permissions import SAFE_METHODS, BasePermission


class IsAdminOrReadOnly(BasePermission):
   def has_permission(self, request, view):
      if not request.user or not request.user.is_authenticated:
            return False
      if request.method in SAFE_METHODS:
            return True

      return request.user.role == "ADMIN"



class IsAdmin(BasePermission):

    def has_permission(self, request, view):

        return (
            request.user.is_authenticated
            and request.user.role == "ADMIN"
        )
