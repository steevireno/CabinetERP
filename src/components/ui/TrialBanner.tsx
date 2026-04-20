import { AlertTriangle, Clock, XCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getDaysLeft, formatDate } from '../../lib/dateUtils';

export function TrialBanner() {
  const { company } = useAuth();

  if (!company) return null;
  if (company.subscription_status !== 'trial') return null;

  const daysLeft = getDaysLeft(company.trial_ends_at);
  const tz = company.timezone ?? 'UTC';

  if (daysLeft === null) return null;

  if (daysLeft <= 0) {
    return (
      <div className="flex items-center gap-3 px-6 py-3 bg-red-600 text-white text-sm">
        <XCircle size={16} className="flex-shrink-0" />
        <span className="font-semibold">Your trial has expired.</span>
        <span className="text-red-100">
          Your account is now in read-only mode. Contact us to upgrade and restore full access.
        </span>
        <a
          href="mailto:support@example.com"
          className="ml-auto flex-shrink-0 bg-white text-red-700 font-semibold text-xs px-3 py-1 rounded-lg hover:bg-red-50 transition-colors"
        >
          Upgrade Now
        </a>
      </div>
    );
  }

  if (daysLeft <= 3) {
    return (
      <div className="flex items-center gap-3 px-6 py-3 bg-amber-500 text-white text-sm">
        <AlertTriangle size={16} className="flex-shrink-0" />
        <span className="font-semibold">
          Trial expiring in {daysLeft} {daysLeft === 1 ? 'day' : 'days'}!
        </span>
        {company.trial_ends_at && (
          <span className="text-amber-100">
            Your trial ends on {formatDate(company.trial_ends_at, tz, { month: 'long', day: 'numeric', year: 'numeric' })}.
          </span>
        )}
        <a
          href="mailto:support@example.com"
          className="ml-auto flex-shrink-0 bg-white text-amber-700 font-semibold text-xs px-3 py-1 rounded-lg hover:bg-amber-50 transition-colors"
        >
          Upgrade Now
        </a>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 px-6 py-2.5 bg-blue-600 text-white text-sm">
      <Clock size={15} className="flex-shrink-0" />
      <span className="font-medium">
        Trial active &mdash; {daysLeft} {daysLeft === 1 ? 'day' : 'days'} remaining.
      </span>
      {company.trial_ends_at && (
        <span className="text-blue-200 text-xs">
          Expires {formatDate(company.trial_ends_at, tz, { month: 'long', day: 'numeric', year: 'numeric' })}.
        </span>
      )}
      <a
        href="mailto:support@example.com"
        className="ml-auto flex-shrink-0 text-blue-100 text-xs underline hover:text-white transition-colors"
      >
        Upgrade
      </a>
    </div>
  );
}
