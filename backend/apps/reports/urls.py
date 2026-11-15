from rest_framework.routers import DefaultRouter
from apps.reports.views import DocumentPrintLogViewSet, ReportViewSet

router = DefaultRouter()
router.register(r'documents', ReportViewSet, basename='report-document')
router.register(r'print-logs', DocumentPrintLogViewSet, basename='document-print-log')

urlpatterns = router.urls