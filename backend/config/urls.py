"""
URL configuration for config project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.0/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from .health import health
from django.contrib import admin
from django.urls import path, include
from rest_framework.routers import DefaultRouter

from accounts.views import RegisterView, CurrentUserView
from accounts.deletion import AccountDeletionView
from accounts.demo import DemoView

from organizations.views import OrganizationViewSet, MembershipViewSet
from organizations.invitations import InvitationViewSet, InvitationLookupView, InvitationAcceptView
from projects.views import ProjectViewSet
from tasks.views import TaskViewSet

from accounts.security import (LoginView, RefreshView, LogoutView, PasswordChangeView,
    VerifyRequestView, VerifyConfirmView, ResetRequestView, ResetConfirmView)

router = DefaultRouter()
router.register(r"organizations", OrganizationViewSet)
router.register(r"memberships", MembershipViewSet)
router.register(r"projects", ProjectViewSet)
router.register(r"tasks", TaskViewSet)
router.register(r"invitations", InvitationViewSet)

urlpatterns = [
    path('admin/', admin.site.urls),
    path('health/', health),
]

urlpatterns += [
    path("api/invitations/preview/", InvitationLookupView.as_view()),
    path("api/invitations/accept/", InvitationAcceptView.as_view()),
    path("api/register/", RegisterView.as_view(), name="register"),
    path("api/demo/", DemoView.as_view(), name="demo"),
    path("api/me/", CurrentUserView.as_view(), name="current-user"),
    path("api/account/deletion/", AccountDeletionView.as_view()),
    path("api/token/", LoginView.as_view()),
    path("api/token/refresh/", RefreshView.as_view()),
    path("api/logout/", LogoutView.as_view()),
    path("api/password/change/", PasswordChangeView.as_view()),
    path("api/email/verify/request/", VerifyRequestView.as_view()),
    path("api/email/verify/confirm/", VerifyConfirmView.as_view()),
    path("api/password/reset/request/", ResetRequestView.as_view()),
    path("api/password/reset/confirm/", ResetConfirmView.as_view()),
]

urlpatterns += [path("api/", include(router.urls))]
