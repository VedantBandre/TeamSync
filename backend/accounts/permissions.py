from rest_framework.permissions import BasePermission


def is_demo_user(user):
    return hasattr(user, "demo_identity")


class IsRegisteredAccount(BasePermission):
    message = "This feature requires a registered account."

    def has_permission(self, request, view):
        return request.user.is_authenticated and not is_demo_user(request.user)
