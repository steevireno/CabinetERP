import { Bell, X, CheckCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useState, useRef, useEffect, useCallback } from 'react';
import { supabase } from '../../lib/supabase';

interface HeaderProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

interface ActivityEntry {
  id: string;
  entity_type: string;
  action: string;
  detail: string;
  created_at: string;
  profiles: { first_name: string | null; last_name: string | null } | null;
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return 'Yesterday';
  return `${days}d ago`;
}

const ENTITY_COLOR: Record<string, string> = {
  project: 'bg-blue-500',
  invoice: 'bg-emerald-500',
  purchase_order: 'bg-amber-500',
  shop_job: 'bg-sky-500',
  takeoff: 'bg-rose-500',
};

const LS_KEY = 'notif_last_seen_at';

function getLastSeenAt(): string | null {
  return localStorage.getItem(LS_KEY);
}

function setLastSeenAt(iso: string) {
  localStorage.setItem(LS_KEY, iso);
}

export function Header({ title, subtitle, actions }: HeaderProps) {
  const { profile } = useAuth();
  const [open, setOpen] = useState(false);
  const [activities, setActivities] = useState<ActivityEntry[]>([]);
  const [lastSeenAt, setLastSeenAtState] = useState<string | null>(null);
  const [hasNew, setHasNew] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stored = getLastSeenAt();
    setLastSeenAtState(stored);
  }, []);

  const fetchActivities = useCallback(async () => {
    const { data } = await supabase
      .from('activity_log')
      .select('id, entity_type, action, detail, created_at, profiles:actor_id(first_name, last_name)')
      .order('created_at', { ascending: false })
      .limit(30);
    if (data) {
      setActivities(data as ActivityEntry[]);
      const stored = getLastSeenAt();
      if (!stored && data.length > 0) {
        const unread = data.length;
        setHasNew(unread > 0);
      } else if (stored && data.length > 0) {
        const unread = data.filter(a => new Date(a.created_at) > new Date(stored)).length;
        setHasNew(unread > 0);
      }
    }
  }, []);

  useEffect(() => {
    fetchActivities();

    const channel = supabase
      .channel('header-activity-log')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'activity_log' }, async () => {
        await fetchActivities();
        if (!open) setHasNew(true);
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [fetchActivities, open]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const openPanel = () => {
    setOpen(o => !o);
  };

  const markAllRead = () => {
    const now = new Date().toISOString();
    setLastSeenAt(now);
    setLastSeenAtState(now);
    setHasNew(false);
  };

  const dismiss = (id: string) => {
    setActivities(prev => prev.filter(a => a.id !== id));
  };

  const unreadCount = lastSeenAt
    ? activities.filter(a => new Date(a.created_at) > new Date(lastSeenAt)).length
    : activities.length;

  return (
    <header className="bg-white border-b border-gray-200 px-8 py-4 flex items-center justify-between flex-shrink-0">
      <div>
        <h1 className="text-xl font-bold text-gray-900">{title}</h1>
        {subtitle && <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-3">
        {actions}

        <div className="relative" ref={ref}>
          <button
            onClick={openPanel}
            className="relative p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <Bell
              size={18}
              className={hasNew && unreadCount > 0 ? 'animate-[wiggle_0.5s_ease-in-out]' : ''}
            />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[16px] h-4 px-0.5 bg-red-500 rounded-full text-white text-[9px] font-bold flex items-center justify-center leading-none">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
            {hasNew && unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-red-400 rounded-full opacity-75 animate-ping pointer-events-none" />
            )}
          </button>

          {open && (
            <div className="absolute right-0 top-full mt-2 w-96 bg-white rounded-xl border border-gray-200 shadow-2xl z-50 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-gray-50">
                <div className="flex items-center gap-2">
                  <Bell size={14} className="text-gray-500" />
                  <span className="text-sm font-semibold text-gray-900">Recent Activity</span>
                  {unreadCount > 0 && (
                    <span className="px-1.5 py-0.5 bg-red-100 text-red-600 text-[10px] font-bold rounded-full">
                      {unreadCount} new
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllRead}
                    className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-medium transition-colors"
                  >
                    <CheckCheck size={12} />
                    Mark all read
                  </button>
                )}
              </div>

              {activities.length === 0 ? (
                <div className="px-4 py-10 text-center">
                  <Bell size={28} className="text-gray-200 mx-auto mb-2" />
                  <p className="text-sm text-gray-400 font-medium">No activity yet</p>
                  <p className="text-xs text-gray-300 mt-1">Actions across your account will appear here</p>
                </div>
              ) : (
                <div className="divide-y divide-gray-50 max-h-[420px] overflow-y-auto">
                  {activities.map(a => {
                    const isUnread = lastSeenAt
                      ? new Date(a.created_at) > new Date(lastSeenAt)
                      : true;
                    const actorName = a.profiles
                      ? [a.profiles.first_name, a.profiles.last_name].filter(Boolean).join(' ')
                      : null;
                    const label = a.entity_type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
                    return (
                      <div
                        key={a.id}
                        className={`px-4 py-3 hover:bg-gray-50 transition-colors group ${isUnread ? 'bg-blue-50/50' : ''}`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="flex-shrink-0 mt-0.5">
                            <div className={`w-2 h-2 rounded-full mt-1 ${isUnread ? (ENTITY_COLOR[a.entity_type] ?? 'bg-gray-400') : 'bg-gray-200'}`} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 mb-0.5">
                              <span className={`text-[10px] font-semibold uppercase tracking-wide ${isUnread ? 'text-blue-600' : 'text-gray-400'}`}>
                                {label}
                              </span>
                            </div>
                            <p className={`text-xs leading-relaxed ${isUnread ? 'text-gray-800 font-medium' : 'text-gray-500'}`}>
                              {a.detail}
                            </p>
                            <p className="text-[10px] text-gray-400 mt-1">
                              {timeAgo(a.created_at)}
                              {actorName ? ` · ${actorName}` : ''}
                            </p>
                          </div>
                          <button
                            onClick={e => { e.stopPropagation(); dismiss(a.id); }}
                            className="opacity-0 group-hover:opacity-100 p-0.5 text-gray-300 hover:text-gray-500 transition-all flex-shrink-0 mt-0.5 rounded"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="px-4 py-2.5 border-t border-gray-100 bg-gray-50">
                <p className="text-[11px] text-gray-400 text-center">
                  {unreadCount > 0
                    ? `${unreadCount} unread · showing last ${activities.length} events`
                    : `All caught up · showing last ${activities.length} events`}
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-700 text-sm font-bold">
          {profile?.first_name?.[0]?.toUpperCase() ?? '?'}
        </div>
      </div>
    </header>
  );
}
