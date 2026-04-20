import { useState, useEffect } from 'react';
import { Plus, Save, Trash2, Play, ChevronLeft, CreditCard as Edit2, X, Check, BookOpen } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { CustomReportBuilder } from './CustomReportBuilder';
import { CustomReportViewer } from './CustomReportViewer';
import { AVAILABLE_TABLES, getTableDef, type CustomReportConfig, type SavedCustomReport } from './customReportTypes';

type Mode = 'list' | 'build' | 'view';

const DEFAULT_CONFIG: CustomReportConfig = {
  tableId: 'projects',
  selectedColumns: ['name', 'client_name', 'status', 'estimated_value', 'due_date'],
  filters: [],
  sorts: [{ column: 'created_at', direction: 'desc' }],
};

export function CustomReports() {
  const { company, profile } = useAuth();
  const [mode, setMode] = useState<Mode>('list');
  const [saved, setSaved] = useState<SavedCustomReport[]>([]);
  const [loadingSaved, setLoadingSaved] = useState(true);

  const [config, setConfig] = useState<CustomReportConfig>(DEFAULT_CONFIG);
  const [editingReport, setEditingReport] = useState<SavedCustomReport | null>(null);
  const [reportName, setReportName] = useState('');
  const [reportDesc, setReportDesc] = useState('');
  const [editingName, setEditingName] = useState(false);
  const [saving, setSaving] = useState(false);
  const [hasRun, setHasRun] = useState(false);

  useEffect(() => {
    if (company?.id) fetchSaved();
  }, [company?.id]);

  const fetchSaved = async () => {
    setLoadingSaved(true);
    const { data } = await supabase
      .from('custom_reports')
      .select('*')
      .eq('company_id', company!.id)
      .order('updated_at', { ascending: false });
    setSaved((data as SavedCustomReport[]) ?? []);
    setLoadingSaved(false);
  };

  const newReport = () => {
    setEditingReport(null);
    setConfig(DEFAULT_CONFIG);
    setReportName('New Custom Report');
    setReportDesc('');
    setHasRun(false);
    setMode('build');
  };

  const openReport = (report: SavedCustomReport) => {
    setEditingReport(report);
    setConfig(report.config);
    setReportName(report.name);
    setReportDesc(report.description);
    setHasRun(false);
    setMode('build');
  };

  const runReport = () => {
    setHasRun(true);
    setMode('view');
  };

  const saveReport = async () => {
    if (!company?.id || !reportName.trim()) return;
    setSaving(true);
    if (editingReport) {
      await supabase.from('custom_reports').update({
        name: reportName.trim(),
        description: reportDesc.trim(),
        config,
        updated_at: new Date().toISOString(),
      }).eq('id', editingReport.id);
    } else {
      const { data } = await supabase.from('custom_reports').insert({
        company_id: company.id,
        name: reportName.trim(),
        description: reportDesc.trim(),
        config,
        created_by: profile?.id ?? null,
      }).select().maybeSingle();
      if (data) setEditingReport(data as SavedCustomReport);
    }
    await fetchSaved();
    setSaving(false);
  };

  const deleteReport = async (id: string) => {
    await supabase.from('custom_reports').delete().eq('id', id);
    setSaved(prev => prev.filter(r => r.id !== id));
  };

  const tableDef = getTableDef(config.tableId);

  if (mode === 'view') {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMode('build')}
              className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 transition-colors"
            >
              <ChevronLeft size={16} />
              Back to Builder
            </button>
            <div className="w-px h-4 bg-gray-200" />
            <h3 className="text-base font-semibold text-gray-800">{reportName}</h3>
            {tableDef && (
              <span className="text-xs text-gray-400">— {tableDef.label}</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={saveReport}
              disabled={saving}
              className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50"
            >
              <Save size={14} />
              {saving ? 'Saving...' : 'Save Report'}
            </button>
          </div>
        </div>
        {company?.id && (
          <CustomReportViewer config={config} companyId={company.id} />
        )}
      </div>
    );
  }

  if (mode === 'build') {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMode('list')}
              className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 transition-colors"
            >
              <ChevronLeft size={16} />
              My Reports
            </button>
            <div className="w-px h-4 bg-gray-200" />
            {editingName ? (
              <div className="flex items-center gap-2">
                <input
                  autoFocus
                  value={reportName}
                  onChange={e => setReportName(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') setEditingName(false); if (e.key === 'Escape') setEditingName(false); }}
                  className="border border-blue-400 rounded-lg px-2 py-1 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button onClick={() => setEditingName(false)} className="p-1 text-green-600 hover:text-green-700">
                  <Check size={14} />
                </button>
                <button onClick={() => setEditingName(false)} className="p-1 text-gray-400 hover:text-gray-600">
                  <X size={14} />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setEditingName(true)}
                className="flex items-center gap-1.5 text-base font-semibold text-gray-800 hover:text-gray-600 transition-colors group"
              >
                {reportName}
                <Edit2 size={13} className="text-gray-400 group-hover:text-gray-600" />
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={saveReport}
              disabled={saving}
              className="flex items-center gap-2 px-3 py-1.5 text-sm text-gray-600 hover:text-gray-900 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              <Save size={14} />
              {saving ? 'Saving...' : 'Save'}
            </button>
            <button
              onClick={runReport}
              className="flex items-center gap-2 px-4 py-1.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
            >
              <Play size={14} />
              Run Report
            </button>
          </div>
        </div>

        {reportDesc !== undefined && (
          <input
            value={reportDesc}
            onChange={e => setReportDesc(e.target.value)}
            placeholder="Add a description (optional)..."
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-600 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        )}

        <CustomReportBuilder config={config} onChange={setConfig} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-gray-800">Custom Reports</h3>
          <p className="text-sm text-gray-500 mt-0.5">Build and save reports from any data in your account</p>
        </div>
        <button
          onClick={newReport}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
        >
          <Plus size={16} />
          New Report
        </button>
      </div>

      {loadingSaved ? (
        <div className="flex items-center justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      ) : saved.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center border-2 border-dashed border-gray-200 rounded-2xl">
          <BookOpen size={40} className="text-gray-300 mb-4" />
          <p className="text-gray-600 font-semibold text-lg">No custom reports yet</p>
          <p className="text-gray-400 text-sm mt-1 max-w-xs">
            Create your first report by choosing a data source, picking columns, and applying filters.
          </p>
          <button
            onClick={newReport}
            className="mt-5 flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
          >
            <Plus size={16} />
            Create your first report
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {saved.map(report => {
            const tDef = getTableDef(report.config.tableId);
            const colCount = report.config.selectedColumns.length;
            const filterCount = report.config.filters.length;
            return (
              <div
                key={report.id}
                className="group bg-white border border-gray-200 rounded-xl p-4 hover:border-blue-300 hover:shadow-md transition-all cursor-pointer"
                onClick={() => openReport(report)}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-gray-800 truncate group-hover:text-blue-700 transition-colors">
                      {report.name}
                    </h4>
                    {report.description && (
                      <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{report.description}</p>
                    )}
                  </div>
                  <button
                    onClick={e => { e.stopPropagation(); deleteReport(report.id); }}
                    className="p-1.5 text-gray-300 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100 flex-shrink-0"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <div className="mt-3 flex items-center gap-2 flex-wrap">
                  {tDef && (
                    <span className="text-xs bg-blue-50 text-blue-600 border border-blue-100 px-2 py-0.5 rounded-full font-medium">
                      {tDef.label}
                    </span>
                  )}
                  <span className="text-xs text-gray-400">{colCount} column{colCount !== 1 ? 's' : ''}</span>
                  {filterCount > 0 && (
                    <span className="text-xs text-gray-400">{filterCount} filter{filterCount !== 1 ? 's' : ''}</span>
                  )}
                </div>
                <div className="mt-2 text-xs text-gray-400">
                  Updated {new Date(report.updated_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </div>
              </div>
            );
          })}
          <button
            onClick={newReport}
            className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-gray-200 rounded-xl p-8 text-gray-400 hover:border-blue-300 hover:text-blue-500 transition-all"
          >
            <Plus size={24} />
            <span className="text-sm font-medium">New Report</span>
          </button>
        </div>
      )}
    </div>
  );
}
