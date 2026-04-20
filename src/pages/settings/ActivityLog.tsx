import { useEffect, useState, useCallback } from 'react';
import { Activity, Clock, Save, Trash2, RefreshCw, ChevronLeft, ChevronRight, Info } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { Company } from '../../lib/database.types';

interface ActivityEntry {
  id: string;
  actor_id: string | null;
  entity_type: string;
  entity_id: string | null;
  entity_name: string | null;
  action: string;
  detail: string;
  meta: Record<string, unknown>;
  created_at: string;
  actor?: { first_name: string | null; last_name: string | null } | null;
}

const ENTITY_COLORS: Record<string, string> = {
  project: 'bg-blue-100 text-blue-700',
  invoice: 'bg-emerald-100 text-emerald-700',
  purchase_order: 'bg-amber-100 text-amber-700',
  shop_job: 'bg-orange-100 text-orange-700',
  takeoff: 'bg-sky-100 text-sky-700',
};

const ACTION_COLORS: Record<string, string> = {
  created: 'bg-emerald-50 text-emerald-600',
  status_changed: 'bg-blue-50 text-blue-600',
  updated: 'bg-gray-100 text-gray-600',
  deleted: 'bg-red-50 text-red-600',
};

const PAGE_SIZE = 25;

function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(iso).toLocaleDateString();
}

function formatAbsolute(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

interface Props {
  company: Company;
}

export function ActivityLog({ company }: Props) {
  const [entries, setEntries] = useState<ActivityEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [retentionDays, setRetentionDays] = useState<string>(
    company.log_retention_days != null ? String(company.log_retention_days) : ''
  );
  const [noEndDate, setNoEndDate] = useState(company.log_retention_days == null);
  const [savingRetention, setSavingRetention] = useState(false);
  const [retentionSaved, setRetentionSaved] = useState(false);

  const entityTypes = ['all', 'project', 'invoice', 'purchase_order', 'shop_job', 'takeoff'];

  const fetchEntries = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from('activity_log')
      .select('*', { count: 'exact' })
      .eq('company_id', company.id)
      .order('created_at', { ascending: false })
      .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);

    if (filter !== 'all') query = query.eq('entity_type', filter);

    const { data, count } = await query;
    const rows = (data ?? []) as ActivityEntry[];

    const actorIds = [...new Set(rows.map(r => r.actor_id).filter(Boolean))] as string[];
    let profileMap: Record<string, { first_name: string | null; last_name: string | null }> = {};
    if (actorIds.length > 0) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, first_name, last_name')
        .in('id', actorIds);
      (profiles ?? []).forEach(p => { profileMap[p.id] = { first_name: p.first_name, last_name: p.last_name }; });
    }

    setEntries(rows.map(r => ({ ...r, actor: r.actor_id ? (profileMap[r.actor_id] ?? null) : null })));
    setTotal(count ?? 0);
    setLoading(false);
  }, [company.id, page, filter]);

  useEffect(() => { fetchEntries(); }, [fetchEntries]);

  const saveRetention = async () => {
    setSavingRetention(true);
    const days = noEndDate ? null : (retentionDays === '' ? null : parseInt(retentionDays, 10));
    await supabase.from('companies').update({ log_retention_days: days }).eq('id', company.id);
    setSavingRetention(false);
    setRetentionSaved(true);
    setTimeout(() => setRetentionSaved(false), 2500);
  };

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h3 className="font-semibold text-gray-900 flex items-center gap-2 mb-4">
          <Clock size={16} className="text-gray-500" /> Log Retention Policy
        </h3>
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm font-medium text-gray-700 mb-1">Retain logs for</label>
            <div className="flex items-center gap-3">
              <input
                type="number"
                min="1"
                max="3650"
                value={retentionDays}
                onChange={e => setRetentionDays(e.target.value)}
                disabled={noEndDate}
                placeholder="e.g. 90"
                className="w-28 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50 disabled:text-gray-400"
              />
              <span className="text-sm text-gray-500">days</span>
            </div>
          </div>
          <div className="flex items-center gap-2 pb-2">
            <button
              type="button"
              role="switch"
              aria-checked={noEndDate}
              onClick={() => setNoEndDate(v => !v)}
              className={`relative w-11 h-6 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${noEndDate ? 'bg-blue-600' : 'bg-gray-300'}`}
            >
              <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${noEndDate ? 'translate-x-5' : 'translate-x-0'}`} />
            </button>
            <span className="text-sm text-gray-700">No end date</span>
          </div>
          <button
            onClick={saveRetention}
            disabled={savingRetention || (!noEndDate && retentionDays === '')}
            className="flex items-center gap-2 bg-blue-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            {retentionSaved ? <><span className="text-emerald-200">✓</span> Saved</> : <><Save size={14} /> Save</>}
          </button>
        </div>
        {!noEndDate && retentionDays !== '' && (
          <p className="mt-3 text-xs text-gray-400 flex items-center gap-1.5">
            <Info size={12} /> Activity entries older than {retentionDays} day{parseInt(retentionDays) !== 1 ? 's' : ''} will be automatically purged.
          </p>
        )}
        {noEndDate && (
          <p className="mt-3 text-xs text-gray-400 flex items-center gap-1.5">
            <Info size={12} /> All activity will be retained indefinitely.
          </p>
        )}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <Activity size={16} className="text-gray-500" />
            <span className="font-semibold text-gray-900 text-sm">Activity Log</span>
            <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">{total.toLocaleString()} events</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1">
              {entityTypes.map(t => (
                <button
                  key={t}
                  onClick={() => { setFilter(t); setPage(0); }}
                  className={`text-xs px-2.5 py-1 rounded-full font-medium transition-colors ${filter === t ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
                >
                  {t === 'all' ? 'All' : t.replace('_', ' ')}
                </button>
              ))}
            </div>
            <button onClick={fetchEntries} className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors" title="Refresh">
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16 text-gray-400 text-sm gap-2">
            <RefreshCw size={15} className="animate-spin" /> Loading activity...
          </div>
        ) : entries.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <Activity size={32} className="mb-2 opacity-30" />
            <p className="text-sm">No activity logged yet</p>
            <p className="text-xs mt-1 text-gray-300">Events will appear here as users work in the system</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {entries.map(entry => (
              <div key={entry.id} className="flex items-start gap-4 px-5 py-3.5 hover:bg-gray-50 transition-colors group">
                <div className="flex-shrink-0 mt-0.5">
                  <div className={`w-2 h-2 rounded-full mt-1.5 ${entry.action === 'created' ? 'bg-emerald-400' : entry.action === 'status_changed' ? 'bg-blue-400' : entry.action === 'deleted' ? 'bg-red-400' : 'bg-gray-300'}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-800 leading-snug">{entry.detail}</p>
                  <div className="flex items-center flex-wrap gap-2 mt-1.5">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${ENTITY_COLORS[entry.entity_type] ?? 'bg-gray-100 text-gray-600'}`}>
                      {entry.entity_type.replace('_', ' ')}
                    </span>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${ACTION_COLORS[entry.action] ?? 'bg-gray-100 text-gray-500'}`}>
                      {entry.action.replace('_', ' ')}
                    </span>
                    {entry.meta && Object.keys(entry.meta).length > 0 && entry.meta.old_status && (
                      <span className="text-xs text-gray-400">
                        {String(entry.meta.old_status)} → {String(entry.meta.new_status)}
                      </span>
                    )}
                    {entry.actor ? (
                      <span className="text-xs text-gray-500 flex items-center gap-1">
                        <span className="w-4 h-4 rounded-full bg-gray-200 text-gray-600 flex items-center justify-center text-[9px] font-bold flex-shrink-0">
                          {(entry.actor.first_name?.[0] ?? '?').toUpperCase()}
                        </span>
                        {entry.actor.first_name} {entry.actor.last_name}
                      </span>
                    ) : (
                      <span className="text-xs text-gray-300 italic">System</span>
                    )}
                  </div>
                </div>
                <div className="flex-shrink-0 text-right">
                  <span
                    className="text-xs text-gray-400 whitespace-nowrap"
                    title={formatAbsolute(entry.created_at)}
                  >
                    {formatRelativeTime(entry.created_at)}
                  </span>
                  <p className="text-xs text-gray-300 mt-0.5 hidden group-hover:block">
                    {formatAbsolute(entry.created_at)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100 bg-gray-50">
            <span className="text-xs text-gray-500">
              Showing {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, total)} of {total.toLocaleString()}
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage(p => Math.max(0, p - 1))}
                disabled={page === 0}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors border border-transparent hover:border-gray-200"
              >
                <ChevronLeft size={14} />
              </button>
              <span className="text-xs text-gray-500 px-2">Page {page + 1} of {totalPages}</span>
              <button
                onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                disabled={page >= totalPages - 1}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors border border-transparent hover:border-gray-200"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {total > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
          <Trash2 size={15} className="text-amber-500 mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm font-medium text-amber-800">Purge old entries</p>
            <p className="text-xs text-amber-600 mt-0.5">
              Set a retention period above and entries beyond that age will be automatically removed during the next scheduled cleanup.
              {noEndDate && ' Currently set to retain indefinitely.'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
