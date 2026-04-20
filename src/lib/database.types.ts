export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      companies: {
        Row: {
          id: string;
          name: string;
          slug: string;
          address: string;
          city: string;
          state: string;
          zip: string;
          phone: string;
          email: string;
          website: string;
          logo_url: string;
          is_active: boolean;
          max_users: number;
          subscription_plan: string;
          subscription_status: string;
          trial_ends_at: string | null;
          admin_notes: string;
          created_at: string;
          catalog_matching_enabled: boolean;
          log_retention_days: number | null;
          timezone: string;
          stripe_customer_id: string | null;
          stripe_subscription_id: string | null;
          billing_email: string | null;
        };
        Insert: Partial<Database['public']['Tables']['companies']['Row']> & { name: string; slug: string };
        Update: Partial<Database['public']['Tables']['companies']['Row']>;
      };
      platform_admins: {
        Row: {
          id: string;
          user_id: string;
          email: string;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['platform_admins']['Row']> & { user_id: string; email: string };
        Update: Partial<Database['public']['Tables']['platform_admins']['Row']>;
      };
      profiles: {
        Row: {
          id: string;
          company_id: string | null;
          first_name: string;
          last_name: string;
          email: string;
          role: string;
          avatar_url: string;
          is_active: boolean;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['profiles']['Row']> & { id: string };
        Update: Partial<Database['public']['Tables']['profiles']['Row']>;
      };
      projects: {
        Row: {
          id: string;
          company_id: string;
          name: string;
          client_name: string;
          client_email: string;
          client_phone: string;
          client_address: string;
          description: string;
          status: string;
          priority: string;
          start_date: string | null;
          due_date: string | null;
          completed_date: string | null;
          estimated_value: number;
          actual_cost: number;
          sell_price: number;
          notes: string;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['projects']['Row']> & { company_id: string; name: string };
        Update: Partial<Database['public']['Tables']['projects']['Row']>;
      };
      takeoffs: {
        Row: {
          id: string;
          company_id: string;
          project_id: string;
          name: string;
          file_url: string;
          file_name: string;
          status: string;
          ai_confidence: number;
          notes: string;
          created_by: string | null;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['takeoffs']['Row']> & { company_id: string; project_id: string; name: string };
        Update: Partial<Database['public']['Tables']['takeoffs']['Row']>;
      };
      takeoff_items: {
        Row: {
          id: string;
          takeoff_id: string;
          company_id: string;
          category: string;
          description: string;
          quantity: number;
          unit: string;
          width: number | null;
          height: number | null;
          depth: number | null;
          notes: string;
          unit_cost: number;
          is_confirmed: boolean;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['takeoff_items']['Row']> & { takeoff_id: string; company_id: string; category: string; description: string };
        Update: Partial<Database['public']['Tables']['takeoff_items']['Row']>;
      };
      vendors: {
        Row: {
          id: string;
          company_id: string;
          name: string;
          contact_name: string;
          email: string;
          phone: string;
          address: string;
          city: string;
          state: string;
          zip: string;
          account_number: string;
          payment_terms: string;
          notes: string;
          is_active: boolean;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['vendors']['Row']> & { company_id: string; name: string };
        Update: Partial<Database['public']['Tables']['vendors']['Row']>;
      };
      purchase_orders: {
        Row: {
          id: string;
          company_id: string;
          project_id: string | null;
          vendor_id: string;
          po_number: string;
          status: string;
          issued_date: string;
          expected_date: string | null;
          received_date: string | null;
          subtotal: number;
          tax: number;
          total: number;
          notes: string;
          email_sent_at: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['purchase_orders']['Row']> & { company_id: string; vendor_id: string; po_number: string };
        Update: Partial<Database['public']['Tables']['purchase_orders']['Row']>;
      };
      po_line_items: {
        Row: {
          id: string;
          purchase_order_id: string;
          company_id: string;
          catalog_item_id: string | null;
          description: string;
          quantity: number;
          unit: string;
          unit_cost: number;
          total: number;
          received_quantity: number;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['po_line_items']['Row']> & { purchase_order_id: string; company_id: string; description: string };
        Update: Partial<Database['public']['Tables']['po_line_items']['Row']>;
      };
      bom_items: {
        Row: {
          id: string;
          company_id: string;
          project_id: string;
          takeoff_item_id: string | null;
          catalog_item_id: string | null;
          description: string;
          category: string;
          quantity: number;
          unit: string;
          unit_cost: number;
          total_cost: number;
          vendor_id: string | null;
          status: string;
          notes: string;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['bom_items']['Row']> & { company_id: string; project_id: string; description: string };
        Update: Partial<Database['public']['Tables']['bom_items']['Row']>;
      };
      shop_stages: {
        Row: {
          id: string;
          company_id: string;
          name: string;
          description: string;
          sort_order: number;
          color: string;
          is_active: boolean;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['shop_stages']['Row']> & { company_id: string; name: string };
        Update: Partial<Database['public']['Tables']['shop_stages']['Row']>;
      };
      shop_jobs: {
        Row: {
          id: string;
          company_id: string;
          project_id: string;
          stage_id: string | null;
          assigned_to: string | null;
          name: string;
          description: string;
          status: string;
          started_at: string | null;
          completed_at: string | null;
          estimated_hours: number;
          actual_hours: number;
          notes: string;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['shop_jobs']['Row']> & { company_id: string; project_id: string; name: string };
        Update: Partial<Database['public']['Tables']['shop_jobs']['Row']>;
      };
      invoices: {
        Row: {
          id: string;
          company_id: string;
          project_id: string | null;
          invoice_number: string;
          client_name: string;
          client_email: string;
          client_address: string;
          status: string;
          issue_date: string;
          due_date: string | null;
          paid_date: string | null;
          subtotal: number;
          tax_rate: number;
          tax_amount: number;
          discount: number;
          total: number;
          amount_paid: number;
          balance_due: number;
          notes: string;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['invoices']['Row']> & { company_id: string; invoice_number: string; client_name: string };
        Update: Partial<Database['public']['Tables']['invoices']['Row']>;
      };
      invoice_line_items: {
        Row: {
          id: string;
          invoice_id: string;
          company_id: string;
          description: string;
          quantity: number;
          unit_price: number;
          total: number;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['invoice_line_items']['Row']> & { invoice_id: string; company_id: string; description: string };
        Update: Partial<Database['public']['Tables']['invoice_line_items']['Row']>;
      };
      expenses: {
        Row: {
          id: string;
          company_id: string;
          project_id: string | null;
          vendor_id: string | null;
          category: string;
          description: string;
          amount: number;
          expense_date: string;
          receipt_url: string;
          notes: string;
          created_by: string | null;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['expenses']['Row']> & { company_id: string; description: string };
        Update: Partial<Database['public']['Tables']['expenses']['Row']>;
      };
      takeoff_item_documents: {
        Row: {
          id: string;
          takeoff_item_id: string;
          company_id: string;
          file_name: string;
          file_url: string;
          file_type: string;
          notes: string;
          uploaded_by: string | null;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['takeoff_item_documents']['Row']> & { takeoff_item_id: string; company_id: string; file_name: string; file_url: string };
        Update: Partial<Database['public']['Tables']['takeoff_item_documents']['Row']>;
      };
      awi_catalog: {
        Row: {
          id: string;
          sku: string;
          name: string;
          description: string;
          category: string;
          subcategory: string;
          unit: string;
          base_cost: number;
          notes: string;
          is_active: boolean;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['awi_catalog']['Row']> & { sku: string; name: string };
        Update: Partial<Database['public']['Tables']['awi_catalog']['Row']>;
      };
      product_library: {
        Row: {
          id: string;
          company_id: string;
          sku: string | null;
          name: string;
          description: string | null;
          category: string | null;
          unit: string;
          unit_cost: number;
          markup_pct: number | null;
          sell_price: number | null;
          vendor_id: string | null;
          is_active: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['product_library']['Row']> & { company_id: string; name: string };
        Update: Partial<Database['public']['Tables']['product_library']['Row']>;
      };
    };
  };
}

export type Company = Database['public']['Tables']['companies']['Row'];
export type Profile = Database['public']['Tables']['profiles']['Row'];
export type Project = Database['public']['Tables']['projects']['Row'];
export type Takeoff = Database['public']['Tables']['takeoffs']['Row'];
export type TakeoffItem = Database['public']['Tables']['takeoff_items']['Row'];
export type Vendor = Database['public']['Tables']['vendors']['Row'];
export type PurchaseOrder = Database['public']['Tables']['purchase_orders']['Row'];
export type PoLineItem = Database['public']['Tables']['po_line_items']['Row'];
export type BomItem = Database['public']['Tables']['bom_items']['Row'];
export type ShopStage = Database['public']['Tables']['shop_stages']['Row'];
export type ShopJob = Database['public']['Tables']['shop_jobs']['Row'];
export type Invoice = Database['public']['Tables']['invoices']['Row'];
export type InvoiceLineItem = Database['public']['Tables']['invoice_line_items']['Row'];
export type Expense = Database['public']['Tables']['expenses']['Row'];
export type TakeoffItemDocument = Database['public']['Tables']['takeoff_item_documents']['Row'];
export type AwiCatalogItem = Database['public']['Tables']['awi_catalog']['Row'];
export type ProductLibraryItem = Database['public']['Tables']['product_library']['Row'];
