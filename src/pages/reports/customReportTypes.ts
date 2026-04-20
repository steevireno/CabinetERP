export type FilterOperator =
  | 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte'
  | 'like' | 'ilike' | 'is_null' | 'is_not_null';

export type SortDirection = 'asc' | 'desc';
export type ColumnType = 'text' | 'number' | 'currency' | 'date' | 'datetime' | 'boolean' | 'status';

export interface ColumnDef {
  key: string;
  label: string;
  type: ColumnType;
  filterable?: boolean;
  sortable?: boolean;
}

export interface TableDef {
  id: string;
  label: string;
  supabaseTable: string;
  module: string;
  columns: ColumnDef[];
  defaultSelect?: string;
}

export interface ReportFilter {
  column: string;
  operator: FilterOperator;
  value: string;
}

export interface ReportSort {
  column: string;
  direction: SortDirection;
}

export interface CustomReportConfig {
  tableId: string;
  selectedColumns: string[];
  filters: ReportFilter[];
  sorts: ReportSort[];
}

export interface SavedCustomReport {
  id: string;
  company_id: string;
  name: string;
  description: string;
  config: CustomReportConfig;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export const OPERATOR_LABELS: Record<FilterOperator, string> = {
  eq: 'equals',
  neq: 'not equals',
  gt: 'greater than',
  gte: 'greater than or equal',
  lt: 'less than',
  lte: 'less than or equal',
  like: 'contains',
  ilike: 'contains (case insensitive)',
  is_null: 'is empty',
  is_not_null: 'is not empty',
};

export const AVAILABLE_TABLES: TableDef[] = [
  {
    id: 'projects',
    label: 'Projects',
    supabaseTable: 'projects',
    module: 'Projects',
    columns: [
      { key: 'name', label: 'Project Name', type: 'text', filterable: true, sortable: true },
      { key: 'client_name', label: 'Client', type: 'text', filterable: true, sortable: true },
      { key: 'status', label: 'Status', type: 'status', filterable: true, sortable: true },
      { key: 'priority', label: 'Priority', type: 'text', filterable: true, sortable: true },
      { key: 'start_date', label: 'Start Date', type: 'date', filterable: true, sortable: true },
      { key: 'due_date', label: 'Due Date', type: 'date', filterable: true, sortable: true },
      { key: 'completed_date', label: 'Completed Date', type: 'date', filterable: true, sortable: true },
      { key: 'estimated_value', label: 'Estimated Value', type: 'currency', filterable: true, sortable: true },
      { key: 'actual_cost', label: 'Actual Cost', type: 'currency', filterable: true, sortable: true },
      { key: 'sell_price', label: 'Sell Price', type: 'currency', filterable: true, sortable: true },
      { key: 'client_email', label: 'Client Email', type: 'text', filterable: true, sortable: true },
      { key: 'client_phone', label: 'Client Phone', type: 'text', filterable: true, sortable: false },
      { key: 'description', label: 'Description', type: 'text', filterable: true, sortable: false },
      { key: 'created_at', label: 'Created At', type: 'datetime', filterable: true, sortable: true },
    ],
  },
  {
    id: 'invoices',
    label: 'Invoices',
    supabaseTable: 'invoices',
    module: 'Accounting',
    columns: [
      { key: 'invoice_number', label: 'Invoice #', type: 'text', filterable: true, sortable: true },
      { key: 'client_name', label: 'Client', type: 'text', filterable: true, sortable: true },
      { key: 'status', label: 'Status', type: 'status', filterable: true, sortable: true },
      { key: 'issue_date', label: 'Issue Date', type: 'date', filterable: true, sortable: true },
      { key: 'due_date', label: 'Due Date', type: 'date', filterable: true, sortable: true },
      { key: 'paid_date', label: 'Paid Date', type: 'date', filterable: true, sortable: true },
      { key: 'subtotal', label: 'Subtotal', type: 'currency', filterable: true, sortable: true },
      { key: 'tax_amount', label: 'Tax Amount', type: 'currency', filterable: true, sortable: true },
      { key: 'total', label: 'Total', type: 'currency', filterable: true, sortable: true },
      { key: 'amount_paid', label: 'Amount Paid', type: 'currency', filterable: true, sortable: true },
      { key: 'balance_due', label: 'Balance Due', type: 'currency', filterable: true, sortable: true },
      { key: 'client_email', label: 'Client Email', type: 'text', filterable: true, sortable: false },
      { key: 'created_at', label: 'Created At', type: 'datetime', filterable: true, sortable: true },
    ],
  },
  {
    id: 'expenses',
    label: 'Expenses',
    supabaseTable: 'expenses',
    module: 'Accounting',
    columns: [
      { key: 'description', label: 'Description', type: 'text', filterable: true, sortable: true },
      { key: 'category', label: 'Category', type: 'status', filterable: true, sortable: true },
      { key: 'amount', label: 'Amount', type: 'currency', filterable: true, sortable: true },
      { key: 'expense_date', label: 'Expense Date', type: 'date', filterable: true, sortable: true },
      { key: 'notes', label: 'Notes', type: 'text', filterable: true, sortable: false },
      { key: 'created_at', label: 'Created At', type: 'datetime', filterable: true, sortable: true },
    ],
  },
  {
    id: 'purchase_orders',
    label: 'Purchase Orders',
    supabaseTable: 'purchase_orders',
    module: 'Purchasing',
    columns: [
      { key: 'po_number', label: 'PO Number', type: 'text', filterable: true, sortable: true },
      { key: 'status', label: 'Status', type: 'status', filterable: true, sortable: true },
      { key: 'issued_date', label: 'Issued Date', type: 'date', filterable: true, sortable: true },
      { key: 'expected_date', label: 'Expected Date', type: 'date', filterable: true, sortable: true },
      { key: 'received_date', label: 'Received Date', type: 'date', filterable: true, sortable: true },
      { key: 'subtotal', label: 'Subtotal', type: 'currency', filterable: true, sortable: true },
      { key: 'tax', label: 'Tax', type: 'currency', filterable: true, sortable: true },
      { key: 'total', label: 'Total', type: 'currency', filterable: true, sortable: true },
      { key: 'notes', label: 'Notes', type: 'text', filterable: false, sortable: false },
      { key: 'created_at', label: 'Created At', type: 'datetime', filterable: true, sortable: true },
    ],
  },
  {
    id: 'shop_jobs',
    label: 'Shop Jobs',
    supabaseTable: 'shop_jobs',
    module: 'Shop Floor',
    columns: [
      { key: 'name', label: 'Job Name', type: 'text', filterable: true, sortable: true },
      { key: 'status', label: 'Status', type: 'status', filterable: true, sortable: true },
      { key: 'description', label: 'Description', type: 'text', filterable: true, sortable: false },
      { key: 'estimated_hours', label: 'Estimated Hours', type: 'number', filterable: true, sortable: true },
      { key: 'actual_hours', label: 'Actual Hours', type: 'number', filterable: true, sortable: true },
      { key: 'started_at', label: 'Started At', type: 'datetime', filterable: true, sortable: true },
      { key: 'completed_at', label: 'Completed At', type: 'datetime', filterable: true, sortable: true },
      { key: 'created_at', label: 'Created At', type: 'datetime', filterable: true, sortable: true },
    ],
  },
  {
    id: 'vendors',
    label: 'Vendors',
    supabaseTable: 'vendors',
    module: 'Purchasing',
    columns: [
      { key: 'name', label: 'Vendor Name', type: 'text', filterable: true, sortable: true },
      { key: 'contact_name', label: 'Contact Name', type: 'text', filterable: true, sortable: true },
      { key: 'email', label: 'Email', type: 'text', filterable: true, sortable: true },
      { key: 'phone', label: 'Phone', type: 'text', filterable: false, sortable: false },
      { key: 'city', label: 'City', type: 'text', filterable: true, sortable: true },
      { key: 'state', label: 'State', type: 'text', filterable: true, sortable: true },
      { key: 'payment_terms', label: 'Payment Terms', type: 'text', filterable: true, sortable: true },
      { key: 'is_active', label: 'Active', type: 'boolean', filterable: true, sortable: true },
      { key: 'created_at', label: 'Created At', type: 'datetime', filterable: true, sortable: true },
    ],
  },
  {
    id: 'opportunities',
    label: 'Opportunities',
    supabaseTable: 'opportunities',
    module: 'CRM',
    columns: [
      { key: 'title', label: 'Title', type: 'text', filterable: true, sortable: true },
      { key: 'client_name', label: 'Client', type: 'text', filterable: true, sortable: true },
      { key: 'stage', label: 'Stage', type: 'status', filterable: true, sortable: true },
      { key: 'estimated_value', label: 'Estimated Value', type: 'currency', filterable: true, sortable: true },
      { key: 'probability', label: 'Probability %', type: 'number', filterable: true, sortable: true },
      { key: 'next_follow_up', label: 'Follow Up Date', type: 'date', filterable: true, sortable: true },
      { key: 'client_email', label: 'Client Email', type: 'text', filterable: true, sortable: false },
      { key: 'client_phone', label: 'Client Phone', type: 'text', filterable: false, sortable: false },
      { key: 'source', label: 'Source', type: 'text', filterable: true, sortable: true },
      { key: 'created_at', label: 'Created At', type: 'datetime', filterable: true, sortable: true },
    ],
  },
  {
    id: 'product_library',
    label: 'Product Library',
    supabaseTable: 'product_library',
    module: 'Library',
    columns: [
      { key: 'name', label: 'Product Name', type: 'text', filterable: true, sortable: true },
      { key: 'sku', label: 'SKU', type: 'text', filterable: true, sortable: true },
      { key: 'category', label: 'Category', type: 'text', filterable: true, sortable: true },
      { key: 'unit', label: 'Unit', type: 'text', filterable: true, sortable: true },
      { key: 'unit_cost', label: 'Unit Cost', type: 'currency', filterable: true, sortable: true },
      { key: 'markup_pct', label: 'Markup %', type: 'number', filterable: true, sortable: true },
      { key: 'sell_price', label: 'Sell Price', type: 'currency', filterable: true, sortable: true },
      { key: 'is_active', label: 'Active', type: 'boolean', filterable: true, sortable: true },
      { key: 'created_at', label: 'Created At', type: 'datetime', filterable: true, sortable: true },
    ],
  },
];

export function getTableDef(tableId: string): TableDef | undefined {
  return AVAILABLE_TABLES.find(t => t.id === tableId);
}

export function getColumnDef(tableDef: TableDef, columnKey: string): ColumnDef | undefined {
  return tableDef.columns.find(c => c.key === columnKey);
}
