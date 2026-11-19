import { UserRole } from '../../core/auth/auth.models';

export type ContractExpirationPolicy = 'FIXED_YEAR_END' | 'CUSTOM_MONTHS';

export type PaymentMethodType =
  | 'CASH'
  | 'TRANSFER'
  | 'MOBILE_PAYMENT'
  | 'ZELLE'
  | 'CARD'
  | 'CHECK'
  | 'OTHER';

export interface CompanyProfile {
  id: number;
  name: string;
  tax_id: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  is_active: boolean;
}

export interface CompanySettings {
  id: number;
  contract_expiration_policy: ContractExpirationPolicy;
  policy_display?: string;
  default_contract_duration_months: number;
  auto_expire_contracts: boolean;
  grace_days: number;
  default_late_fee_percentage: string;
  auto_apply_late_fees: boolean;
  default_currency: number | null;
  default_currency_code?: string | null;
  contract_prefix: string;
  payment_order_prefix: string;
  invoice_prefix: string;
  expense_prefix: string;
  expense_payment_prefix: string;
  maintenance_order_prefix: string;
  updated_at?: string;
}

export interface Currency {
  id: number;
  code: string;
  name: string;
  symbol: string;
  is_base?: boolean;
  is_active: boolean;
}

export interface ExchangeRate {
  id: number;
  from_currency: number;
  from_currency_code?: string;
  to_currency: number;
  to_currency_code?: string;
  rate: string;
  effective_date: string;
  notes?: string | null;
  is_active?: boolean;
}

export interface Tax {
  id: number;
  code: string;
  name: string;
  rate: string;
  applies_to_foreign_currency: boolean;
  description?: string | null;
  is_active: boolean;
}

export interface PaymentMethod {
  id: number;
  name: string;
  method_type: PaymentMethodType;
  method_type_display?: string;
  currency: number;
  currency_code?: string;
  account_details?: string | null;
  requires_reference: boolean;
  is_active: boolean;
}

export interface CompanyMemberItem {
  id: number;
  user_id?: number;
  user?: {
    id: number;
    username: string;
    email: string;
    first_name: string;
    last_name: string;
  };
  username?: string;
  email?: string;
  full_name?: string;
  role: UserRole;
  is_active: boolean;
}

export interface PaginatedResult<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}