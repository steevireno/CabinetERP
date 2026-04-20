import { useEffect, useState, useCallback } from 'react';
import { Download, RefreshCw, AlertCircle, FileX } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { fmt, fmtDate } from './types';
import { getTableDef, getColumnDef, type CustomReportConfig, type ColumnDef } from './customReportTypes';

interface Props {
  config: CustomReportConfig;
  companyId: string;
}

function formatCellValue(value: unknown, col: ColumnDef): string {
  if (value === null || value === undefined) return '—';
  if (col.type === 'currency') return fmt(Number(value));
  if (col.type === 'date') return fmtDate(String(value));
  if (col.type === 'datetime') {
    const d = new Date(String(value));
    return d.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  }
  if (col.type === 'boolean') return value ? 'Yes' : 'No';
  if (col.type === 'number') return Number(value).toLocaleString();
  return String(value);
}

function StatusBadge({ value, colKey }: { value: string; colKey: string }) {
  const statusColors: Record<string, string> = {
    active: 'bg-green-100 text-green-700',
    inactive: 'bg-gray-100 text-gray-600',
    paid: 'bg-green-100 text-green-700',
    draft: 'bg-gray-100 text-gray-600',
    sent: 'bg-blue-100 text-blue-700',
    overdue: 'bg-red-100 text-red-700',
    partial: 'bg-amber-100 text-amber-700',
    cancelled: 'bg-red-100 text-red-600',
    void: 'bg-gray-100 text-gray-500',
    completed: 'bg-green-100 text-green-700',
    complete: 'bg-green-100 text-green-700',
    in_progress: 'bg-blue-100 text-blue-700',
    queued: 'bg-gray-100 text-gray-600',
    on_hold: 'bg-amber-100 text-amber-700',
    pending: 'bg-amber-100 text-amber-700',
    estimating: 'bg-sky-100 text-sky-700',
    approved: 'bg-teal-100 text-teal-700',
    in_production: 'bg-blue-100 text-blue-700',
    quality_check: 'bg-purple-100 text-purple-700',
    delivered: 'bg-green-100 text-green-700',
    invoiced: 'bg-indigo-100 text-indigo-700',
    won: 'bg-green-100 text-green-700',
    lost: 'bg-red-100 text-red-600',
    materials: 'bg-amber-100 text-amber-700',
    labor: 'bg-blue-100 text-blue-700',
    equipment: 'bg-orange-100 text-orange-700',
    overhead: 'bg-slate-100 text-slate-600',
    subcontractor: 'bg-teal-100 text-teal-700',
    other: 'bg-gray-100 text-gray-600',
  };
  const cls = statusColors[value?.toLowerCase()] ?? 'bg-gray-100 text-gray-600';
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${cls}`}>
      {value.replace(/_/g, ' ')}
    </span>
  );
}

export function CustomReportViewer({ config, companyId }: Props) {
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);

  const tableDef = getTableDef(config.tableId);

  const runQuery = useCallback(async () => {
    if (!tableDef || config.selectedColumns.length === 0) return;
    setLoading(true);
    setError(null);
    try {
      const selectCols = ['id', 'company_id', ...config.selectedColumns].join(',');
      let query = supabase
        .from(tableDef.supabaseTable as any)
        .select(selectCols, { count: 'exact' })
        .eq('company_id', companyId);

      for (const f of config.filters) {
        if (f.operator === 'is_null') {
          query = query.is(f.column, null);
        } else if (f.operator === 'is_not_null') {
          query = query.not(f.column, 'is', null);
        } else if (f.value !== '') {
          if (f.operator === 'eq') query = query.eq(f.column, f.value);
          else if (f.operator === 'neq') query = query.neq(f.column, f.value);
          else if (f.operator === 'gt') query = query.gt(f.column, f.value);
          else if (f.operator === 'gte') query = query.gte(f.column, f.value);
          else if (f.operator === 'lt') query = query.lt(f.column, f.value);
          else if (f.operator === 'lte') query = query.lte(f.column, f.value);
          else if (f.operator === 'like') query = query.like(f.column, `%${f.value}%`);
          else if (f.operator === 'ilike') query = query.ilike(f.column, `%${f.value}%`);
        }
      }

      for (const s of config.sorts) {
        query = query.order(s.column, { ascending: s.direction === 'asc' });
      }

      query = query.limit(500);

      const { data, error: err, count } = await query;
      if (err) throw err;
      setRows((data as Record<string, unknown>[]) ?? []);
      setTotal(count ?? 0);
    } catch (e: any) {
      setError(e?.message ?? 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, [config, companyId, tableDef]);

  useEffect(() => {
    runQuery();
  }, [runQuery]);

  const exportCSV = () => {
    if (!tableDef || rows.length === 0) return;
    const colDefs = config.selectedColumns.map(k => getColumnDef(tableDef, k)).filter(Boolean) as ColumnDef[];
    const headers = colDefs.map(c => c.label).join(',');
    const dataRows = rows.map(row =>
      colDefs.map(col => {
        const raw = formatCellValue(row[col.key], col);
        return `"${raw.replace(/"/g, '""')}"`;
      }).join(',')
    );
    const csv = [headers, ...dataRows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${tableDef.label.replace(/\s+/g, '_')}_report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!tableDef) return null;

  const colDefs = config.selectedColumns
    .map(k => getColumnDef(tableDef, k))
    .filter(Boolean) as ColumnDef[];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-500">
            {loading ? 'Loading...' : `${total.toLocaleString()} row${total !== 1 ? 's' : ''}${total > 500 ? ' (showing first 500)' : ''}`}
          </span>
          <button
            onClick={runQuery}
            disabled={loading}
            className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-700 transition-colors disabled:opacity-50"
          >
            <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
        <button
          onClick={exportCSV}
          disabled={rows.length === 0}
          className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-40"
        >
          <Download size={14} />
          Export CSV
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700">
          <AlertCircle size={18} />
          <p className="text-sm">{error}</p>
        </div>
      )}

      {!loading && !error && rows.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <FileX size={36} className="text-gray-300 mb-3" />
          <p className="text-gray-500 font-medium">No results found</p>
          <p className="text-gray-400 text-sm mt-1">Try adjusting your filters or selecting a different date range</p>
        </div>
      )}

      {rows.length > 0 && (
        <div className="border border-gray-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  {colDefs.map(col => (
                    <th key={col.key} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap">
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rows.map((row, i) => (
                  <tr key={i} className="hover:bg-gray-50 transition-colors">
                    {colDefs.map(col => {
                      const val = row[col.key];
                      return (
                        <td key={col.key} className="px-4 py-3 whitespace-nowrap">
                          {col.type === 'status' && val != null ? (
                            <StatusBadge value={String(val)} colKey={col.key} />
                          ) : (
                            <span className={`${col.type === 'currency' || col.type === 'number' ? 'font-medium text-gray-800' : 'text-gray-600'}`}>
                              {formatCellValue(val, col)}
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
