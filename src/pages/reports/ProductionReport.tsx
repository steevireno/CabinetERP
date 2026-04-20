import { fmt, fmtDate } from './types';
import type { ReportData } from './types';
import { ReportHeader } from './ReportHeader';

interface Props { data: ReportData }

export function ProductionReport({ data }: Props) {
  const { shopJobs, projects, dateRange, company } = data;

  const projMap: Record<string, any> = {};
  projects.forEach((p: any) => { projMap[p.id] = p; });

  const totalJobs = shopJobs.length;
  const completed = shopJobs.filter((j: any) => j.status === 'completed');
  const inProgress = shopJobs.filter((j: any) => j.status === 'in_progress');
  const pending = shopJobs.filter((j: any) => j.status === 'pending');

  const totalEstHours = shopJobs.reduce((s: number, j: any) => s + (j.estimated_hours ?? 0), 0);
  const totalActHours = shopJobs.reduce((s: number, j: any) => s + (j.actual_hours ?? 0), 0);
  const efficiencyPct = totalEstHours > 0 ? ((totalEstHours / Math.max(totalActHours, 0.01)) * 100).toFixed(0) : 'N/A';

  const byStage: Record<string, { name: string; color: string; count: number; estHrs: number; actHrs: number }> = {};
  shopJobs.forEach((j: any) => {
    const stage = j.shop_stages ?? { name: 'Unassigned', color: '#6b7280' };
    const key = stage.name;
    if (!byStage[key]) byStage[key] = { name: key, color: stage.color, count: 0, estHrs: 0, actHrs: 0 };
    byStage[key].count += 1;
    byStage[key].estHrs += j.estimated_hours ?? 0;
    byStage[key].actHrs += j.actual_hours ?? 0;
  });

  const STATUS_COLORS: Record<string, string> = {
    pending: 'bg-gray-100 text-gray-600',
    in_progress: 'bg-blue-100 text-blue-700',
    completed: 'bg-emerald-100 text-emerald-700',
    on_hold: 'bg-amber-100 text-amber-700',
  };

  return (
    <div className="max-w-4xl mx-auto bg-white rounded-xl border border-gray-200 shadow-sm p-8 print:shadow-none print:border-none print:rounded-none print:max-w-none">
      <ReportHeader title="Production Report" subtitle="Shop floor job status and hours tracking" company={company} dateRange={dateRange} />

      <div className="grid grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total Jobs', value: String(totalJobs) },
          { label: 'Completed', value: String(completed.length) },
          { label: 'In Progress', value: String(inProgress.length) },
          { label: 'Pending', value: String(pending.length) },
        ].map(({ label, value }) => (
          <div key={label} className="bg-gray-50 rounded-lg p-4 border border-gray-100 text-center">
            <p className="text-xs text-gray-500 font-semibold uppercase tracking-wide mb-1">{label}</p>
            <p className="text-2xl font-bold text-gray-900">{value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-4 mb-8">
        <div className="bg-gray-50 rounded-lg p-4 border border-gray-100">
          <p className="text-xs text-gray-500 font-semibold uppercase tracking-wide mb-1">Estimated Hours</p>
          <p className="text-2xl font-bold text-gray-900">{totalEstHours.toFixed(1)}</p>
        </div>
        <div className="bg-gray-50 rounded-lg p-4 border border-gray-100">
          <p className="text-xs text-gray-500 font-semibold uppercase tracking-wide mb-1">Actual Hours</p>
          <p className="text-2xl font-bold text-gray-900">{totalActHours.toFixed(1)}</p>
          <p className="text-xs text-gray-500 mt-1">Efficiency: {efficiencyPct}{efficiencyPct !== 'N/A' ? '%' : ''}</p>
        </div>
      </div>

      {Object.keys(byStage).length > 0 && (
        <section className="mb-8">
          <h2 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-3">By Stage</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-2 text-xs font-semibold text-gray-500 uppercase">Stage</th>
                <th className="text-right py-2 text-xs font-semibold text-gray-500 uppercase">Jobs</th>
                <th className="text-right py-2 text-xs font-semibold text-gray-500 uppercase">Est. Hours</th>
                <th className="text-right py-2 text-xs font-semibold text-gray-500 uppercase">Act. Hours</th>
                <th className="text-right py-2 text-xs font-semibold text-gray-500 uppercase">Efficiency</th>
              </tr>
            </thead>
            <tbody>
              {Object.values(byStage).map(stage => {
                const eff = stage.estHrs > 0 ? ((stage.estHrs / Math.max(stage.actHrs, 0.01)) * 100).toFixed(0) : 'N/A';
                return (
                  <tr key={stage.name} className="border-b border-gray-50">
                    <td className="py-2">
                      <span className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full inline-block" style={{ backgroundColor: stage.color }} />
                        <span className="text-gray-700 font-medium">{stage.name}</span>
                      </span>
                    </td>
                    <td className="py-2 text-right text-gray-700">{stage.count}</td>
                    <td className="py-2 text-right text-gray-700">{stage.estHrs.toFixed(1)}</td>
                    <td className="py-2 text-right text-gray-700">{stage.actHrs.toFixed(1)}</td>
                    <td className={`py-2 text-right font-medium ${eff !== 'N/A' && Number(eff) >= 100 ? 'text-emerald-600' : 'text-amber-600'}`}>
                      {eff}{eff !== 'N/A' ? '%' : ''}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}

      <section>
        <h2 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-3">Job Detail</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200">
              <th className="text-left py-2 text-xs font-semibold text-gray-500 uppercase">Job</th>
              <th className="text-left py-2 text-xs font-semibold text-gray-500 uppercase">Project</th>
              <th className="text-left py-2 text-xs font-semibold text-gray-500 uppercase">Status</th>
              <th className="text-right py-2 text-xs font-semibold text-gray-500 uppercase">Est. Hrs</th>
              <th className="text-right py-2 text-xs font-semibold text-gray-500 uppercase">Act. Hrs</th>
              <th className="text-left py-2 text-xs font-semibold text-gray-500 uppercase">Started</th>
              <th className="text-left py-2 text-xs font-semibold text-gray-500 uppercase">Completed</th>
            </tr>
          </thead>
          <tbody>
            {shopJobs.map((j: any) => (
              <tr key={j.id} className="border-b border-gray-50">
                <td className="py-2 font-medium text-gray-800">{j.name}</td>
                <td className="py-2 text-gray-500">{projMap[j.project_id]?.name ?? '—'}</td>
                <td className="py-2">
                  <span className={`px-2 py-0.5 rounded text-xs font-medium capitalize ${STATUS_COLORS[j.status] ?? 'bg-gray-100 text-gray-600'}`}>
                    {j.status?.replace(/_/g, ' ')}
                  </span>
                </td>
                <td className="py-2 text-right text-gray-700">{j.estimated_hours ?? '—'}</td>
                <td className="py-2 text-right text-gray-700">{j.actual_hours ?? '—'}</td>
                <td className="py-2 text-gray-500">{fmtDate(j.started_at)}</td>
                <td className="py-2 text-gray-500">{fmtDate(j.completed_at)}</td>
              </tr>
            ))}
            {shopJobs.length === 0 && (
              <tr><td colSpan={7} className="py-4 text-center text-gray-400 italic">No shop jobs found</td></tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
