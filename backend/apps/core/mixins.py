import csv
import io
import tablib
from django.http import HttpResponse
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.response import Response
from apps.core.permissions import IsOperadorOrAdminOrReadOnly


class CSVImportExportMixin:
    """
    Agrega los endpoints:
    - POST /<recurso>/importar-csv/  (soporta form-data: `file` y `dry_run=true|false`)
    - GET  /<recurso>/plantilla-csv/ (descarga archivo CSV con encabezados válidos)
    """
    resource_class = None

    def get_resource(self):
        if not self.resource_class:
            raise NotImplementedError("Debe definir `resource_class` en el ViewSet.")
        return self.resource_class()

    @action(
        detail=False,
        methods=['get'],
        url_path='plantilla-csv',
    )
    def plantilla_csv(self, request):
        resource = self.get_resource()
        headers = resource.get_export_headers()
        response = HttpResponse(content_type='text/csv; charset=utf-8')
        model_name = resource.Meta.model._meta.model_name
        response['Content-Disposition'] = f'attachment; filename="plantilla_{model_name}.csv"'
        response.write('\ufeff')  # BOM para apertura limpia en Excel
        writer = csv.writer(response)
        writer.writerow(headers)
        return response

    @action(
        detail=False,
        methods=['post'],
        url_path='importar-csv',
        parser_classes=[MultiPartParser, FormParser],
        permission_classes=[IsOperadorOrAdminOrReadOnly],
    )
    def importar_csv(self, request):
        archivo = request.FILES.get('file')
        if not archivo:
            return Response(
                {'detail': 'Debe adjuntar un archivo en el campo "file".'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        dry_run = str(request.data.get('dry_run', 'false')).lower() in ('true', '1', 'yes')
        raw_bytes = archivo.read()

        # Decodificación resiliente (UTF-8 con/sin BOM o Latin-1 de Excel)
        try:
            contenido = raw_bytes.decode('utf-8-sig')
        except UnicodeDecodeError:
            contenido = raw_bytes.decode('latin-1')

        # Detección automática de delimitador (; o ,)
        primera_linea = contenido.splitlines()[0] if contenido.splitlines() else ''
        delimitador = ';' if primera_linea.count(';') > primera_linea.count(',') else ','

        dataset = tablib.Dataset()
        try:
            dataset.load(io.StringIO(contenido), format='csv', delimiter=delimitador)
        except Exception as exc:
            return Response(
                {'detail': f'No se pudo leer el archivo CSV: {exc}'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        resource = self.get_resource()
        result = resource.import_data(
            dataset,
            dry_run=dry_run,
            raise_errors=False,
            user=request.user,
        )

        errores = []
        for row_idx, row_errors in result.row_errors():
            for err in row_errors:
                errores.append({
                    'fila': row_idx,
                    'error': str(err.error),
                    'datos': dict(err.row) if hasattr(err, 'row') else {},
                })

        for inv in getattr(result, 'invalid_rows', []):
            errores.append({
                'fila': inv.number,
                'error': str(inv.error_dict),
                'datos': inv.values,
            })

        return Response({
            'dry_run': dry_run,
            'tiene_errores': result.has_errors() or result.has_validation_errors(),
            'totales': dict(result.totals),
            'errores': errores,
        }, status=status.HTTP_200_OK if not errores else status.HTTP_400_BAD_REQUEST)