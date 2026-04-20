import { useEffect, useState } from 'react';
import {
  Factory, Clock, CheckCircle2, PauseCircle, ChevronRight,
  User, LayoutGrid, List, Zap, TrendingUp, AlertCircle
} from 'lucide-react';
import { Layout } from '../../components/layout/Layout';
import { Header } from '../../components/layout/Header';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import type { ShopJob, ShopStage, Project, Profile } from '../../lib/database.types';

const STATUS_META: Record<string, { label: string; icon: React.ElementType; dot: string; badge: string; bar: string }> = {
  queued:      { label: 'Queued',      icon: Clock,         dot: 'bg-gray-400',    badge: 'bg-gray-100 text-gray-600 border-gray-200',     bar: 'bg-gray-300' },
  in_progress: { label: 'In Progress', icon: Zap,           dot: 'bg-blue-500',    badge: 'bg-blue-50 text-blue-700 border-blue-200',       bar: 'bg-blue-500' },
  on_hold:     { label: 'On Hold',     icon: PauseCircle,   dot: 'bg-amber-400',   badge: 'bg-amber-50 text-amber-700 border-amber-200',    bar: 'bg-amber-400' },
  complete:    { label: 'Complete',    icon: CheckCircle2,  dot: 'bg-emerald-500', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', bar: 'bg-emerald-500' },
};

function hoursLabel(h: number) {
  if (!h) return null;
  return h >= 1 ? `${h}h` : `${Math.round(h * 60)}m`;
}

function dateDelta(iso: string | null) {
  if (!iso) return null;
  const d = Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);
  if (d < 0) return { label: `${Math.abs(d)}d overdue`, danger: true };
  if (d === 0) return { label: 'Due today', danger: true };
  return { label: `Due in ${d}d`, danger: false };
}

interface KanbanCardProps {
  job: ShopJob;
  stages: ShopStage[];
  projectName: string;
  workerName: string | null;
  onUpdateStatus: (job: ShopJob, status: string) => void;
  onMoveStage: (job: ShopJob, stageId: string) => void;
}

function KanbanCard({ job, stages, projectName, workerName, onUpdateStatus, onMoveStage }: KanbanCardProps) {
  const meta = STATUS_META[job.status] ?? STATUS_META.queued;
  const StatusIcon = meta.icon;
  const due = dateDelta(job.due_date ?? null);
  const progressPct = job.estimated_hours > 0
    ? Math.min(100, Math.round((job.actual_hours / job.estimated_hours) * 100))
    : null;

  return (
    <div className={`bg-white rounded-xl border shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden group ${job.status === 'complete' ? 'opacity-60' : ''}`}>
      <div className="h-1 w-full" style={{ backgroundColor: stages.find(s => s.id === job.stage_id)?.color ?? '#e5e7eb' }} />
      <div className="p-4">
        <div className="flex items-start justify-between gap-2 mb-2">
          <p className="text-sm font-semibold text-gray-900 leading-snug flex-1">{job.name}</p>
          <span className={`inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-semibold border flex-shrink-0 ${meta.badge}`}>
            <StatusIcon size={9} />
            {meta.label}
          </span>
        </div>

        <p className="text-xs text-gray-500 mb-3 font-medium">{projectName}</p>

        {job.description && (
          <p className="text-xs text-gray-400 mb-3 line-clamp-2 leading-relaxed">{job.description}</p>
        )}

        <div className="flex flex-wrap gap-2 mb-3">
          {workerName && (
            <span className="inline-flex items-center gap-1.5 text-[11px] text-gray-600 bg-gray-50 border border-gray-100 px-2 py-1 rounded-lg">
              <span className="w-4 h-4 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 text-[9px] font-bold flex-shrink-0">
                {workerName[0]}
              </span>
              {workerName}
            </span>
          )}
          {job.estimated_hours > 0 && (
            <span className="inline-flex items-center gap-1 text-[11px] text-gray-500 bg-gray-50 border border-gray-100 px-2 py-1 rounded-lg">
              <Clock size={10} />
              {hoursLabel(job.estimated_hours)} est.
            </span>
          )}
          {due && (
            <span className={`inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded-lg border font-medium ${due.danger ? 'bg-red-50 text-red-600 border-red-200' : 'bg-gray-50 text-gray-500 border-gray-100'}`}>
              <AlertCircle size={10} />
              {due.label}
            </span>
          )}
        </div>

        {progressPct !== null && (
          <div className="mb-3">
            <div className="flex justify-between items-center mb-1">
              <span className="text-[10px] text-gray-400">Progress</span>
              <span className="text-[10px] font-semibold text-gray-600">{progressPct}%</span>
            </div>
            <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${meta.bar}`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex items-center gap-1.5 pt-2 border-t border-gray-50">
          {job.status === 'queued' && (
            <button
              onClick={() => onUpdateStatus(job, 'in_progress')}
              className="flex-1 text-[11px] py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold transition-colors flex items-center justify-center gap-1"
            >
              <Zap size={10} /> Start
            </button>
          )}
          {job.status === 'in_progress' && (
            <button
              onClick={() => onUpdateStatus(job, 'complete')}
              className="flex-1 text-[11px] py-1.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 font-semibold transition-colors flex items-center justify-center gap-1"
            >
              <CheckCircle2 size={10} /> Complete
            </button>
          )}
          {job.status === 'in_progress' && (
            <button
              onClick={() => onUpdateStatus(job, 'on_hold')}
              className="text-[11px] py-1.5 px-2 bg-amber-50 text-amber-600 border border-amber-200 rounded-lg hover:bg-amber-100 font-semibold transition-colors"
            >
              Hold
            </button>
          )}
          {job.status === 'on_hold' && (
            <button
              onClick={() => onUpdateStatus(job, 'in_progress')}
              className="flex-1 text-[11px] py-1.5 bg-blue-50 text-blue-600 border border-blue-200 rounded-lg hover:bg-blue-100 font-semibold transition-colors flex items-center justify-center gap-1"
            >
              Resume
            </button>
          )}
          {job.status !== 'complete' && (
            <select
              value={job.stage_id ?? ''}
              onChange={e => onMoveStage(job, e.target.value)}
              className="text-[11px] border border-gray-200 rounded-lg px-1.5 py-1.5 text-gray-500 focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
            >
              <option value="">Move...</option>
              {stages.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          )}
        </div>
      </div>
    </div>
  );
}

interface StageColumnProps {
  stage: ShopStage;
  jobs: ShopJob[];
  stages: ShopStage[];
  projectName: (id: string) => string;
  workerName: (id: string | null) => string | null;
  onUpdateStatus: (job: ShopJob, status: string) => void;
  onMoveStage: (job: ShopJob, stageId: string) => void;
  totalJobs: number;
}

function StageColumn({ stage, jobs, stages, projectName, workerName, onUpdateStatus, onMoveStage, totalJobs }: StageColumnProps) {
  const complete = jobs.filter(j => j.status === 'complete').length;
  const inProgress = jobs.filter(j => j.status === 'in_progress').length;
  const pct = jobs.length > 0 ? Math.round((complete / jobs.length) * 100) : 0;

  return (
    <div className="w-72 flex-shrink-0 flex flex-col">
      <div className="mb-3 rounded-xl border border-gray-100 bg-white shadow-sm overflow-hidden">
        <div className="h-1 w-full" style={{ backgroundColor: stage.color }} />
        <div className="p-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: stage.color }} />
            <span className="text-sm font-bold text-gray-800 flex-1 leading-tight">{stage.name}</span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full text-white flex-shrink-0" style={{ backgroundColor: stage.color }}>
              {jobs.length}
            </span>
          </div>
          {inProgress > 0 && (
            <div className="flex items-center gap-1 mb-2">
              <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse" />
              <span className="text-[10px] text-blue-600 font-medium">{inProgress} in progress</span>
            </div>
          )}
          <div className="h-1 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{ width: `${pct}%`, backgroundColor: stage.color }}
            />
          </div>
          {jobs.length > 0 && (
            <p className="text-[10px] text-gray-400 mt-1">{complete}/{jobs.length} complete</p>
          )}
        </div>
      </div>

      <div className="space-y-2.5 min-h-[120px] flex-1">
        {jobs.length === 0 ? (
          <div className="border-2 border-dashed border-gray-100 rounded-xl h-24 flex items-center justify-center">
            <p className="text-xs text-gray-300">No jobs</p>
          </div>
        ) : jobs.map(job => (
          <KanbanCard
            key={job.id}
            job={job}
            stages={stages}
            projectName={projectName(job.project_id)}
            workerName={workerName(job.assigned_to)}
            onUpdateStatus={onUpdateStatus}
            onMoveStage={onMoveStage}
          />
        ))}
      </div>
    </div>
  );
}

export function ShopFloor() {
  const { company, loading: authLoading } = useAuth();
  const [stages, setStages] = useState<ShopStage[]>([]);
  const [jobs, setJobs] = useState<ShopJob[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [workers, setWorkers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'kanban' | 'list'>('kanban');

  useEffect(() => {
    if (authLoading) return;
    if (!company?.id) { setLoading(false); return; }
    fetchData();
  }, [company?.id, authLoading]);

  const fetchData = async () => {
    const [stagesRes, jobsRes, projRes, workersRes] = await Promise.all([
      supabase.from('shop_stages').select('*').eq('company_id', company!.id).order('sort_order'),
      supabase.from('shop_jobs').select('*').eq('company_id', company!.id).order('created_at', { ascending: false }),
      supabase.from('projects').select('id, name').eq('company_id', company!.id),
      supabase.from('profiles').select('id, first_name, last_name, role').eq('company_id', company!.id).eq('is_active', true),
    ]);

    let stageData = stagesRes.data ?? [];
    if (stageData.length === 0) {
      const DEFAULT_STAGES = [
        { name: 'Cut List',          color: '#3b82f6', sort_order: 0 },
        { name: 'CNC / Machining',   color: '#6366f1', sort_order: 1 },
        { name: 'Assembly',          color: '#f59e0b', sort_order: 2 },
        { name: 'Finishing',         color: '#10b981', sort_order: 3 },
        { name: 'Quality Check',     color: '#ec4899', sort_order: 4 },
        { name: 'Delivery / Install',color: '#06b6d4', sort_order: 5 },
      ];
      await supabase.from('shop_stages').upsert(
        DEFAULT_STAGES.map(s => ({ ...s, company_id: company!.id })),
        { onConflict: 'company_id,name', ignoreDuplicates: true }
      );
      const { data: freshStages } = await supabase
        .from('shop_stages').select('*').eq('company_id', company!.id).order('sort_order');
      stageData = freshStages ?? [];
    }

    setStages(stageData);
    setJobs(jobsRes.data ?? []);
    setProjects(projRes.data ?? []);
    setWorkers(workersRes.data ?? []);
    setLoading(false);
  };

  const updateJobStatus = async (job: ShopJob, status: string) => {
    const updates: Partial<ShopJob> = { status };
    if (status === 'in_progress' && !job.started_at) updates.started_at = new Date().toISOString();
    if (status === 'complete') {
      updates.completed_at = new Date().toISOString();
      const currentStageIndex = stages.findIndex(s => s.id === job.stage_id);
      const nextStage = currentStageIndex >= 0 && currentStageIndex < stages.length - 1
        ? stages[currentStageIndex + 1] : null;
      if (nextStage) {
        updates.stage_id = nextStage.id;
        updates.status = 'queued';
        delete updates.completed_at;
      }
    }
    await supabase.from('shop_jobs').update(updates).eq('id', job.id);
    setJobs(js => js.map(j => j.id === job.id ? { ...j, ...updates } : j));
  };

  const moveToStage = async (job: ShopJob, stageId: string) => {
    await supabase.from('shop_jobs').update({ stage_id: stageId }).eq('id', job.id);
    setJobs(js => js.map(j => j.id === job.id ? { ...j, stage_id: stageId } : j));
  };

  const projectName = (id: string) => projects.find(p => p.id === id)?.name ?? '—';
  const workerName = (id: string | null) => {
    if (!id) return null;
    const w = workers.find(w => w.id === id);
    return w ? `${w.first_name} ${w.last_name}` : null;
  };

  const totalJobs = jobs.length;
  const inProgressCount = jobs.filter(j => j.status === 'in_progress').length;
  const completeCount = jobs.filter(j => j.status === 'complete').length;
  const onHoldCount = jobs.filter(j => j.status === 'on_hold').length;
  const overallPct = totalJobs > 0 ? Math.round((completeCount / totalJobs) * 100) : 0;

  return (
    <Layout>
      <Header
        title="Production"
        subtitle="Track jobs through your shop build process"
        actions={
          <div className="flex bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => setView('kanban')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${view === 'kanban' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
            >
              <LayoutGrid size={13} /> Kanban
            </button>
            <button
              onClick={() => setView('list')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${view === 'list' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
            >
              <List size={13} /> List
            </button>
          </div>
        }
      />

      <div className="flex-1 overflow-auto px-6 py-6">
        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <SummaryCard label="Total Jobs" value={totalJobs} icon={Factory} color="text-gray-600" bg="bg-gray-50" border="border-gray-200" />
              <SummaryCard label="In Progress" value={inProgressCount} icon={Zap} color="text-blue-600" bg="bg-blue-50" border="border-blue-100" pulse />
              <SummaryCard label="On Hold" value={onHoldCount} icon={PauseCircle} color="text-amber-600" bg="bg-amber-50" border="border-amber-100" />
              <div className="bg-white rounded-xl border border-emerald-100 p-4 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-emerald-50 rounded-lg flex items-center justify-center">
                      <TrendingUp size={16} className="text-emerald-600" />
                    </div>
                    <div>
                      <p className="text-[11px] text-gray-500 font-medium">Overall Progress</p>
                      <p className="text-xl font-bold text-emerald-600">{overallPct}%</p>
                    </div>
                  </div>
                  <span className="text-xs text-gray-400">{completeCount}/{totalJobs}</span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full transition-all duration-700"
                    style={{ width: `${overallPct}%` }}
                  />
                </div>
              </div>
            </div>

            {view === 'kanban' ? (
              <div className="flex gap-4 min-w-max pb-4 items-start">
                {stages.map((stage, i) => (
                  <StageColumn
                    key={stage.id}
                    stage={stage}
                    jobs={jobs.filter(j => j.stage_id === stage.id)}
                    stages={stages}
                    projectName={projectName}
                    workerName={workerName}
                    onUpdateStatus={updateJobStatus}
                    onMoveStage={moveToStage}
                    totalJobs={totalJobs}
                  />
                ))}
                {jobs.filter(j => !j.stage_id).length > 0 && (
                  <div className="w-72 flex-shrink-0 flex flex-col">
                    <div className="mb-3 rounded-xl border border-dashed border-gray-200 bg-gray-50 p-3 flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full bg-gray-300 flex-shrink-0" />
                      <span className="text-sm font-bold text-gray-500 flex-1">Unassigned</span>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-gray-200 text-gray-600">
                        {jobs.filter(j => !j.stage_id).length}
                      </span>
                    </div>
                    <div className="space-y-2.5">
                      {jobs.filter(j => !j.stage_id).map(job => (
                        <KanbanCard
                          key={job.id}
                          job={job}
                          stages={stages}
                          projectName={projectName(job.project_id)}
                          workerName={workerName(job.assigned_to)}
                          onUpdateStatus={updateJobStatus}
                          onMoveStage={moveToStage}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Job</th>
                      <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Project</th>
                      <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Stage</th>
                      <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Assigned</th>
                      <th className="text-center px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                      <th className="text-center px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Progress</th>
                      <th className="text-right px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Est. Hrs</th>
                      <th className="text-center px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {jobs.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-5 py-14 text-center">
                          <Factory size={32} className="text-gray-200 mx-auto mb-3" />
                          <p className="text-sm font-medium text-gray-400">No production jobs yet</p>
                          <p className="text-xs text-gray-300 mt-1">Create jobs from the Projects page</p>
                        </td>
                      </tr>
                    ) : jobs.map(job => {
                      const stage = stages.find(s => s.id === job.stage_id);
                      const meta = STATUS_META[job.status] ?? STATUS_META.queued;
                      const StatusIcon = meta.icon;
                      const pct = job.estimated_hours > 0
                        ? Math.min(100, Math.round((job.actual_hours / job.estimated_hours) * 100))
                        : null;
                      return (
                        <tr key={job.id} className={`hover:bg-gray-50 transition-colors ${job.status === 'complete' ? 'opacity-60' : ''}`}>
                          <td className="px-5 py-3.5">
                            <p className="font-semibold text-gray-900">{job.name}</p>
                            {job.description && <p className="text-xs text-gray-400 truncate max-w-[200px] mt-0.5">{job.description}</p>}
                          </td>
                          <td className="px-5 py-3.5 text-sm text-gray-600">{projectName(job.project_id)}</td>
                          <td className="px-5 py-3.5">
                            {stage ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                                <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: stage.color }} />
                                {stage.name}
                              </span>
                            ) : <span className="text-xs text-gray-300">—</span>}
                          </td>
                          <td className="px-5 py-3.5">
                            {workerName(job.assigned_to) ? (
                              <span className="inline-flex items-center gap-1.5 text-xs text-gray-600">
                                <span className="w-5 h-5 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 text-[9px] font-bold">
                                  {workerName(job.assigned_to)?.[0]}
                                </span>
                                {workerName(job.assigned_to)}
                              </span>
                            ) : <span className="text-xs text-gray-300">—</span>}
                          </td>
                          <td className="px-5 py-3.5 text-center">
                            <span className={`inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full font-semibold border ${meta.badge}`}>
                              <StatusIcon size={9} />
                              {meta.label}
                            </span>
                          </td>
                          <td className="px-5 py-3.5">
                            {pct !== null ? (
                              <div className="flex items-center gap-2 min-w-[80px]">
                                <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                  <div className={`h-full rounded-full ${meta.bar}`} style={{ width: `${pct}%` }} />
                                </div>
                                <span className="text-[10px] text-gray-500 font-medium w-7 text-right">{pct}%</span>
                              </div>
                            ) : <span className="text-xs text-gray-300 block text-center">—</span>}
                          </td>
                          <td className="px-5 py-3.5 text-right text-sm text-gray-600">
                            {job.estimated_hours > 0 ? `${job.estimated_hours}h` : <span className="text-gray-300">—</span>}
                          </td>
                          <td className="px-5 py-3.5 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              {job.status === 'queued' && (
                                <button onClick={() => updateJobStatus(job, 'in_progress')} className="text-xs bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700 font-semibold transition-colors">Start</button>
                              )}
                              {job.status === 'in_progress' && (
                                <>
                                  <button onClick={() => updateJobStatus(job, 'complete')} className="text-xs bg-emerald-600 text-white px-3 py-1.5 rounded-lg hover:bg-emerald-700 font-semibold transition-colors">Complete</button>
                                  <button onClick={() => updateJobStatus(job, 'on_hold')} className="text-xs bg-amber-50 text-amber-600 border border-amber-200 px-2 py-1.5 rounded-lg hover:bg-amber-100 font-semibold transition-colors">Hold</button>
                                </>
                              )}
                              {job.status === 'on_hold' && (
                                <button onClick={() => updateJobStatus(job, 'in_progress')} className="text-xs bg-blue-50 text-blue-600 border border-blue-200 px-3 py-1.5 rounded-lg hover:bg-blue-100 font-semibold transition-colors">Resume</button>
                              )}
                              {job.status === 'complete' && (
                                <span className="text-xs text-emerald-600 flex items-center gap-1 font-medium">
                                  <CheckCircle2 size={12} /> Done
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}

interface SummaryCardProps {
  label: string;
  value: number;
  icon: React.ElementType;
  color: string;
  bg: string;
  border: string;
  pulse?: boolean;
}

function SummaryCard({ label, value, icon: Icon, color, bg, border, pulse }: SummaryCardProps) {
  return (
    <div className={`bg-white rounded-xl border ${border} p-4 flex items-center gap-3`}>
      <div className={`w-9 h-9 ${bg} rounded-lg flex items-center justify-center flex-shrink-0 relative`}>
        <Icon size={18} className={color} />
        {pulse && value > 0 && <span className="absolute top-0.5 right-0.5 w-2 h-2 bg-blue-500 rounded-full animate-ping" />}
      </div>
      <div>
        <p className="text-[11px] text-gray-500 font-medium">{label}</p>
        <p className={`text-2xl font-bold ${color}`}>{value}</p>
      </div>
    </div>
  );
}
