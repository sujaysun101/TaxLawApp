import os

from celery import Celery

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "taxlaw.settings")

app = Celery("taxlaw")
app.config_from_object("django.conf:settings", namespace="CELERY")
app.autodiscover_tasks()
