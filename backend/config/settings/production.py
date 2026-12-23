from .base import *  # noqa: F401,F403
import os
from django.core.exceptions import ImproperlyConfigured


# ==========================================================
# 1. PRODUCTION CONFIGURATION
# ==========================================================

DEBUG = False

SECRET_KEY = os.getenv("DJANGO_SECRET_KEY")

if not SECRET_KEY:
    raise ImproperlyConfigured(
        "DJANGO_SECRET_KEY doit être définie en production."
    )


# ==========================================================
# 2. ALLOWED HOSTS
# ==========================================================

ALLOWED_HOSTS = [
    host.strip()
    for host in os.getenv("ALLOWED_HOSTS", "").split(",")
    if host.strip()
]

if not ALLOWED_HOSTS:
    raise ImproperlyConfigured(
        "ALLOWED_HOSTS doit contenir au moins un nom d'hôte."
    )


# ==========================================================
# 3. CORS AND CSRF
# ==========================================================

CORS_ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.getenv("CORS_ALLOWED_ORIGINS", "").split(",")
    if origin.strip()
]

CSRF_TRUSTED_ORIGINS = [
    origin.strip()
    for origin in os.getenv("CSRF_TRUSTED_ORIGINS", "").split(",")
    if origin.strip()
]


# ==========================================================
# 4. SECURITY
# ==========================================================

SECURE_SSL_REDIRECT = True

SESSION_COOKIE_SECURE = True

CSRF_COOKIE_SECURE = True

SECURE_CONTENT_TYPE_NOSNIFF = True

SECURE_REFERRER_POLICY = "strict-origin-when-cross-origin"

X_FRAME_OPTIONS = "DENY"

SECURE_HSTS_SECONDS = 31536000

SECURE_HSTS_INCLUDE_SUBDOMAINS = True

SECURE_HSTS_PRELOAD = False


# ==========================================================
# 5. STATIC FILES
# ==========================================================

STATIC_ROOT = BASE_DIR / "staticfiles"


# ==========================================================
# 6. EMAIL CONFIGURATION
# ==========================================================

EMAIL_BACKEND = "django.core.mail.backends.smtp.EmailBackend"