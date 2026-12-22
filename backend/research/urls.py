from django.urls import path

from . import views

urlpatterns = [
    path("sources/", views.source_list, name="source_list"),
    path("sources/<int:pk>/", views.source_detail, name="source_detail"),
    path("api/search", views.api_search, name="api_search"),
    path("api/deadlines/compute", views.api_deadline_compute, name="api_deadline_compute"),
]
