# import io
# from django.template.loader import get_template
# from django.http import HttpResponse
# from xhtml2pdf import pisa


# def render_to_pdf(template_src: str, context_dict: dict = None):
#     """
#     Renderiza una plantilla HTML con su contexto de datos y la convierte a un arreglo de bytes PDF.
#     """
#     if context_dict is None:
#         context_dict = {}
        
#     template = get_template(template_src)
#     html = template.render(context_dict)
#     result = io.BytesIO()
    
#     # Generar el PDF en memoria
#     pdf = pisa.pisaDocument(io.BytesIO(html.encode("UTF-8")), result)
    
#     if not pdf.err:
#         return result.getvalue()
#     return None