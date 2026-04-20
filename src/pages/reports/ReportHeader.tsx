import type { Company } from '../../lib/database.types';
import { fmtDate } from './types';

interface Props {
  title: string;
  subtitle?: string;
  company: Company;
  dateRange: { from: string; to: string };
}

export function ReportHeader({ title, subtitle, company, dateRange }: Props) {
  return (
    <div className="mb-6 pb-4 border-b border-gray-200">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{company.name}</h1>
          <p className="text-gray-500 text-sm mt-0.5">{company.address && `${company.address}, `}{company.city}{company.state && `, ${company.state}`} {company.zip}</p>
        </div>
        <div className="text-right">
          <p className="text-xl font-semibold text-gray-800">{title}</p>
          {subtitle && <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>}
          <p className="text-sm text-gray-500 mt-1">
            Period: {fmtDate(dateRange.from)} — {fmtDate(dateRange.to)}
          </p>
          <p className="text-xs text-gray-400 mt-0.5">Generated {fmtDate(new Date().toISOString())}</p>
        </div>
      </div>
    </div>
  );
}
