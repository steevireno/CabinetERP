import { useEffect, useState, useRef } from 'react';
import { Layout } from '../../components/layout/Layout';
import { Header } from '../../components/layout/Header';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { ReportSelector } from './ReportSelector';
import { PLReport } from './PLReport';
import { ARReport } from './ARReport';
import { APReport } from './APReport';
import { ProductionReport } from './ProductionReport';
import { ExpenseReport } from './ExpenseReport';
import { JobProfitabilityReport } from './JobProfitabilityReport';
import { ReportDashboard } from './ReportDashboard';
import { CustomReports } from './CustomReports';
import type { ReportType, ReportData } from './types';

export function ReportsPage() {
  const { company, loading: authLoading } = useAuth();
  const [activeReport, setActiveReport] = useState<ReportType>('dashboard');
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const printRef = useRef<HTMLDivElement>(null);

  const [dateRange, setDateRange] = useState({
    from: new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0],
    to: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    if (authLoading) return;
    if (!company?.id) {
      setLoading(false);
      return;
    }
    fetchData();
  }, [company?.id, authLoading, dateRange]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [invRes, expRes, projRes, poRes, shopRes] = await Promise.all([
        supabase.from('invoices').select('*, invoice_line_items(*)').eq('company_id', company!.id),
        supabase.from('expenses').select('*').eq('company_id', company!.id),
        supabase.from('projects').select('*').eq('company_id', company!.id),
        supabase.from('purchase_orders').select('*, po_line_items(*)').eq('company_id', company!.id),
        supabase.from('shop_jobs').select('*, shop_stages(name, color)').eq('company_id', company!.id),
      ]);

      setData({
        invoices: invRes.data ?? [],
        expenses: expRes.data ?? [],
        projects: projRes.data ?? [],
        purchaseOrders: poRes.data ?? [],
        shopJobs: shopRes.data ?? [],
        dateRange,
        company: company!,
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <Layout>
      <Header title="Reports" subtitle="Financial, production, and operational reports" />
      <div className="flex flex-col gap-0 flex-1 min-h-0">
        <ReportSelector
          active={activeReport}
          onChange={setActiveReport}
          dateRange={dateRange}
          onDateRangeChange={setDateRange}
          onPrint={handlePrint}
          onRefresh={fetchData}
        />
        <div ref={printRef} className="flex-1 overflow-auto p-6 print:p-0">
          {activeReport === 'custom' ? (
            <CustomReports />
          ) : loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="flex flex-col items-center gap-3">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600" />
                <p className="text-sm text-gray-500">Loading report data...</p>
              </div>
            </div>
          ) : data ? (
            <>
              {activeReport === 'dashboard' && <ReportDashboard data={data} />}
              {activeReport === 'pl' && <PLReport data={data} />}
              {activeReport === 'ar' && <ARReport data={data} />}
              {activeReport === 'ap' && <APReport data={data} />}
              {activeReport === 'production' && <ProductionReport data={data} />}
              {activeReport === 'expenses' && <ExpenseReport data={data} />}
              {activeReport === 'job_profitability' && <JobProfitabilityReport data={data} />}
            </>
          ) : null}
        </div>
      </div>
    </Layout>
  );
}
