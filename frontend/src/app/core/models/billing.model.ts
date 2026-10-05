export type InvoiceStatus = 'PENDING' | 'PARTIALLY_PAID' | 'PAID' | 'OVERDUE' | 'CANCELLED';
export type PaymentMethod = 'BANK_TRANSFER' | 'CASH' | 'MOBILE_PAYMENT' | 'CREDIT_CARD';

export interface InvoiceDetail {
  id?: number;
  concept: string;
  amount: number;
}

export interface Payment {
  id?: number;
  invoice: number;
  paymentMethod: PaymentMethod;
  paymentMethodDisplay?: string;
  amountPaid: number;
  currency: number;
  currencyCode?: string;
  referenceNumber: string;
  paymentDate: string;
  receiptVoucher?: File | string | null;
  isVerified: boolean;
}

export interface Invoice {
  id: number;
  company: number;
  contract: number;
  contractNumber?: string;
  tenantName?: string;
  propertyCode?: string;
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  currencyCode: string;
  currencySymbol: string;
  rentSubtotal: number;
  maintenanceSubtotal: number;
  surveillanceSubtotal: number;
  lateFeeAmount: number;
  totalAmount: number;
  balanceDue: number;
  status: InvoiceStatus;
  statusDisplay: string;
  details: InvoiceDetail[];
  payments: Payment[];
}

export interface CreatePaymentPayload {
  invoice: number;
  paymentMethod: PaymentMethod;
  amountPaid: number;
  currency: number;
  referenceNumber: string;
  paymentDate: string;
  receiptVoucher?: File | null;
}