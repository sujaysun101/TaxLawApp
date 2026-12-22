import json
from datetime import date

from django.contrib.auth.decorators import login_required
from django.http import JsonResponse
from django.shortcuts import get_object_or_404, render
from django.views.decorators.http import require_GET, require_POST

from .models import AccessAudit, Source
from .services import compute_due_date, search_sources


def _error(status: int, code: str, message: str) -> JsonResponse:
    return JsonResponse({"error": {"code": code, "message": message}}, status=status)


@login_required
@require_GET
def source_list(request):
    query = request.GET.get("q", "")
    sources = search_sources(query)
    return render(request, "research/source_list.html", {"sources": sources, "q": query})


@login_required
@require_GET
def source_detail(request, pk: int):
    source = get_object_or_404(Source, pk=pk)
    AccessAudit.objects.create(source=source, user=request.user, action="view_source")
    return render(request, "research/source_detail.html", {"source": source})


@login_required
@require_GET
def api_search(request):
    query = request.GET.get("q", "")
    results = [
        {"id": s.id, "citation": s.citation, "title": s.title, "source_type": s.source_type}
        for s in search_sources(query)[:50]
    ]
    return JsonResponse({"results": results})


@login_required
@require_POST
def api_deadline_compute(request):
    try:
        body = json.loads(request.body or "{}")
        start = date.fromisoformat(body["start_date"])
        days = int(body["days"])
        method = str(body["method"]).upper()
    except (KeyError, ValueError, TypeError) as exc:
        return _error(400, "bad_request", f"invalid deadline input: {exc}")
    try:
        due = compute_due_date(start, days, method)
    except ValueError as exc:
        return _error(422, "invalid_deadline", str(exc))
    return JsonResponse({
        "start_date": start.isoformat(),
        "days": days,
        "method": method,
        "due_date": due.isoformat(),
    })
