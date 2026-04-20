import { BarChart3, TrendingUp, Users, ShoppingCart, Factory, Receipt, Briefcase, RefreshCw, Printer, Sliders } from 'lucide-react';
import type { ReportType } from './types';

interface Props {
  active: ReportType;
  onChange: (t: ReportType) => void;
  dateRange: { from: string; to: string };
  onDateRangeChange: (r: { from: string; to: string }) => void;
  onPrint: () => void;
  onRefresh: () => void;
}

const STANDARD_REPORTS: { id: ReportType; label: string; icon: React.ComponentType<{ size?: number; className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
  { id: 'pl', label: 'P&L Statement', icon: TrendingUp },
  { id: 'ar', label: 'Accounts Receivable', icon: Users },
  { id: 'ap', label: 'Accounts Payable', icon: ShoppingCart },
  { id: 'production', label: 'Production', icon: Factory },
  { id: 'expenses', label: 'Expense Detail', icon: Receipt },
  { id: 'job_profitability', label: 'Job Profitability', icon: Briefcase },
];

export function ReportSelector({ active, onChange, dateRange, onDateRangeChange, onPrint, onRefresh }: Props) {
  return (
    <div className="border-b border-gray-200 bg-white print:hidden">
      <div className="flex items-center gap-1 px-6 pt-3 overflow-x-auto">
        {STANDARD_REPORTS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => onChange(id)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-t-lg text-sm font-medium whitespace-nowrap border-b-2 transition-all ${
              active === id
                ? 'border-blue-600 text-blue-700 bg-blue-50'
                : 'border-transparent text-gray-500 hover:text-gray-800 hover:bg-gray-50'
            }`}
          >
            <Icon size={15} />
            {label}
          </button>
        ))}
        <div className="w-px h-5 bg-gray-200 mx-1 flex-shrink-0" />
        <button
          onClick={() => onChange('custom')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-t-lg text-sm font-medium whitespace-nowrap border-b-2 transition-all ${
            active === 'custom'
              ? 'border-blue-600 text-blue-700 bg-blue-50'
              : 'border-transparent text-gray-500 hover:text-gray-800 hover:bg-gray-50'
          }`}
        >
          <Sliders size={15} />
          Custom Reports
        </button>
      </div>
      {active !== 'custom' && (
        <div className="flex items-center gap-3 px-6 py-3">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <label className="font-medium">From</label>
            <input
              type="date"
              value={dateRange.from}
              onChange={e => onDateRangeChange({ ...dateRange, from: e.target.value })}
              className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <label className="font-medium">To</label>
            <input
              type="date"
              value={dateRange.to}
              onChange={e => onDateRangeChange({ ...dateRange, to: e.target.value })}
              className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button
              onClick={onRefresh}
              className="flex items-center gap-2 px-3 py-1.5 text-sm text-gray-600 hover:text-gray-900 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <RefreshCw size={14} />
              Refresh
            </button>
            <button
              onClick={onPrint}
              className="flex items-center gap-2 px-4 py-1.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
            >
              <Printer size={14} />
              Print / PDF
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
