import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FolderOpen, DollarSign, ShoppingCart, Factory, TrendingUp, Clock,
  AlertCircle, CheckCircle2, Plus, FileText, Zap, ArrowRightLeft,
} from 'lucide-react';
import { Layout } from '../components/layout/Layout';
import { Header } from '../components/layout/Header';
import { StatCard } from '../components/ui/StatCard';
import { projectStatusBadge } from '../components/ui/Badge';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import type { Project } from '../lib/database.types';

interface DashboardStats {
  totalProjects: number;
  activeProjects: number;
  pendingPOs: number;
  shopJobsInProgress: number;
  totalRevenue: number;
  outstandingInvoices: number;
}

interface ActivityItem {
  id: string;
  entity_type: string;
  action: string;
  detail: string;
  created_at: string;
  actor?: { first_name: string; last_name: string } | null;
}

function activityIcon(entity_type: string, action: string) {
  if (action === 'status_changed' && entity_type === 'project') return { Icon: ArrowRightLeft, color: 'text-blue-500' };
  if (entity_type === 'project') return { Icon: FolderOpen, color: 'text-blue-500' };
  if (entity_type === 'invoice') return { Icon: FileText, color: 'text-teal-500' };
  if (entity_type === 'purchase_order') return { Icon: ShoppingCart, color: 'text-amber-500' };
  if (entity_type === 'shop_job' && action === 'status_changed') return { Icon: CheckCircle2, color: 'text-emerald-500' };
  if (entity_type === 'shop_job') return { Icon: Factory, color: 'text-orange-500' };
  if (entity_type === 'takeoff') return { Icon: Zap, color: 'text-blue-400' };
  return { Icon: AlertCircle, color: 'text-gray-400' };
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return mins <= 1 ? 'just now' : `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function Dashboard() {
  const { company, profile, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats>({
    totalProjects: 0, activeProjects: 0, pendingPOs: 0,
    shopJobsInProgress: 0, totalRevenue: 0, outstandingInvoices: 0,
  });
  const [recentProjects, setRecentProjects] = useState<Project[]>([]);
  const [activityItems, setActivityItems] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!company?.id) { setLoading(false); return; }
    fetchDashboardData();
  }, [company?.id, authLoading]);

  const fetchDashboardData = async () => {
    const cid = company!.id;
    const [projects, pos, shopJobs, invoices, activity] = await Promise.all([
      supabase.from('projects').select('*').eq('company_id', cid).order('created_at', { ascending: false }),
      supabase.from('purchase_orders').select('id, status').eq('company_id', cid),
      supabase.from('shop_jobs').select('id, status').eq('company_id', cid),
      supabase.from('invoices').select('total, status').eq('company_id', cid),
      supabase
        .from('activity_log')
        .select('id, entity_type, action, detail, created_at, actor_id')
        .eq('company_id', cid)
        .order('created_at', { ascending: false })
        .limit(20),
    ]);

    const projectData = projects.data ?? [];
    const poData = pos.data ?? [];
    const shopData = shopJobs.data ?? [];
    const invoiceData = invoices.data ?? [];
    const rawActivity = activity.data ?? [];

    const actorIds = [...new Set(rawActivity.map(a => a.actor_id).filter(Boolean))] as string[];
    let actorMap: Record<string, { first_name: string; last_name: string }> = {};
    if (actorIds.length > 0) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, first_name, last_name')
        .in('id', actorIds);
      (profiles ?? []).forEach(p => { actorMap[p.id] = { first_name: p.first_name, last_name: p.last_name }; });
    }

    const enrichedActivity: ActivityItem[] = rawActivity.map(a => ({
      ...a,
      actor: a.actor_id ? actorMap[a.actor_id] ?? null : null,
    }));

    const totalRevenue = invoiceData.filter(i => i.status === 'paid').reduce((s, i) => s + i.total, 0);
    const outstandingInvoices = invoiceData
      .filter(i => ['sent', 'partial', 'overdue'].includes(i.status))
      .reduce((s, i) => s + i.total, 0);

    setStats({
      totalProjects: projectData.length,
      activeProjects: projectData.filter(p => ['approved', 'in_production', 'quality_check'].includes(p.status)).length,
      pendingPOs: poData.filter(p => ['draft', 'sent'].includes(p.status)).length,
      shopJobsInProgress: shopData.filter(s => s.status === 'in_progress').length,
      totalRevenue,
      outstandingInvoices,
    });
    setRecentProjects(projectData.slice(0, 6));
    setActivityItems(enrichedActivity);
    setLoading(false);
  };

  const formatCurrency = (v: number) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(v);

  return (
    <Layout>
      <Header
        title={`Good morning, ${profile?.first_name ?? 'there'}`}
        subtitle={`Here's what's happening at ${company?.name ?? 'your shop'} today.`}
        actions={
          <button
            onClick={() => navigate('/projects')}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            <Plus size={16} />
            New Project
          </button>
        }
      />
      <div className="flex-1 overflow-y-auto px-8 py-6 space-y-6">
        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
              <StatCard title="Total Projects" value={stats.totalProjects} icon={<FolderOpen size={20} />} color="bg-blue-500" />
              <StatCard title="Active Projects" value={stats.activeProjects} icon={<TrendingUp size={20} />} color="bg-emerald-500" />
              <StatCard title="Pending POs" value={stats.pendingPOs} icon={<ShoppingCart size={20} />} color="bg-amber-500" />
              <StatCard title="Jobs In Progress" value={stats.shopJobsInProgress} icon={<Factory size={20} />} color="bg-orange-500" />
              <StatCard title="Total Revenue" value={formatCurrency(stats.totalRevenue)} icon={<DollarSign size={20} />} color="bg-teal-500" />
              <StatCard title="Outstanding" value={formatCurrency(stats.outstandingInvoices)} subtitle="Unpaid invoices" icon={<Clock size={20} />} color="bg-red-500" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 shadow-sm">
                <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                  <h2 className="font-semibold text-gray-900">Recent Projects</h2>
                  <button onClick={() => navigate('/projects')} className="text-xs text-blue-600 hover:text-blue-700 font-medium">View all</button>
                </div>
                <div className="divide-y divide-gray-50">
                  {recentProjects.length === 0 ? (
                    <div className="px-6 py-8 text-center text-gray-400 text-sm">
                      No projects yet.{' '}
                      <button onClick={() => navigate('/projects')} className="text-blue-600 hover:underline">Create your first project</button>
                    </div>
                  ) : (
                    recentProjects.map(p => (
                      <div
                        key={p.id}
                        onClick={() => navigate(`/projects/${p.id}`)}
                        className="px-6 py-3.5 flex items-center justify-between hover:bg-gray-50 cursor-pointer transition-colors"
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-gray-900 truncate">{p.name}</p>
                          <p className="text-xs text-gray-400 truncate">{p.client_name || 'No client'}</p>
                        </div>
                        <div className="flex items-center gap-4 flex-shrink-0 ml-4">
                          <span className="text-sm font-medium text-gray-700 hidden sm:block">
                            {formatCurrency(p.sell_price || p.estimated_value)}
                          </span>
                          {projectStatusBadge(p.status)}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col">
                <div className="px-6 py-4 border-b border-gray-100">
                  <h2 className="font-semibold text-gray-900">Recent Activity</h2>
                </div>
                <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
                  {activityItems.length === 0 ? (
                    <p className="text-xs text-gray-400 text-center py-6">No activity yet. Start by creating a project.</p>
                  ) : (
                    activityItems.map(item => {
                      const { Icon, color } = activityIcon(item.entity_type, item.action);
                      return (
                        <div key={item.id} className="flex items-start gap-3">
                          <Icon size={15} className={`${color} mt-0.5 flex-shrink-0`} />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs text-gray-700 leading-snug">{item.detail}</p>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <p className="text-xs text-gray-400">{timeAgo(item.created_at)}</p>
                              {item.actor && (
                                <>
                                  <span className="text-gray-300 text-xs">·</span>
                                  <p className="text-xs text-gray-400">
                                    {item.actor.first_name} {item.actor.last_name}
                                  </p>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { label: 'AI Takeoff', desc: 'Upload a blueprint for instant cabinet takeoff', color: 'from-blue-500 to-blue-600', path: '/takeoff' },
                { label: 'Shop Floor', desc: 'Track your active build jobs in real time', color: 'from-orange-500 to-orange-600', path: '/shop' },
                { label: 'Create Invoice', desc: 'Bill a client and track payment', color: 'from-teal-500 to-teal-600', path: '/accounting' },
              ].map(card => (
                <button
                  key={card.label}
                  onClick={() => navigate(card.path)}
                  className={`bg-gradient-to-br ${card.color} text-white rounded-xl p-5 text-left hover:opacity-90 transition-opacity shadow-sm`}
                >
                  <p className="font-semibold text-base">{card.label}</p>
                  <p className="text-sm text-white/70 mt-1">{card.desc}</p>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
