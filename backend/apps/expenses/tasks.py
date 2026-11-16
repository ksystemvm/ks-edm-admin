from celery import shared_task
from django.utils import timezone
from apps.expenses.models import Expense, ExpenseStatus


@shared_task
def mark_overdue_expenses_task():
    """
    Actualiza a OVERDUE los gastos pendientes cuya fecha de vencimiento (due_date) ya expiró.
    """
    today = timezone.now().date()
    updated = Expense.objects.filter(
        status=ExpenseStatus.PENDING,
        due_date__isnull=False,
        due_date__lt=today,
    ).update(status=ExpenseStatus.OVERDUE)
    return {'expenses_marked_overdue': updated, 'reference_date': str(today)}