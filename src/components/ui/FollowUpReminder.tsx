import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, X, Calendar, ChevronRight } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';

interface DueOpportunity {
  id: string;
  name: string;
  contact_name: string;
  next_follow_up: string;
}

export function FollowUpReminder() {
  const { user, profile, profileLoaded } = useAuth();
  const navigate = useNavigate();
  const [dueOpportunities, setDueOpportunities] = useState<DueOpportunity[]>([]);
  const [dismissed, setDismissed] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    setChecked(false);
    setDueOpportunities([]);
    setDismissed(false);
  }, [user?.id]);

  useEffect(() => {
    if (!profileLoaded || !user || !profile || checked) return;

    const sessionKey = `followup_dismissed_${user.id}_${new Date().toDateString()}`;
    if (sessionStorage.getItem(sessionKey)) {
      setChecked(true);
      return;
    }

    const fetchDue = async () => {
      const today = new Date().toISOString().split('T')[0];
      const { data } = await supabase
        .from('opportunities')
        .select('id, name, contact_name, next_follow_up')
        .eq('created_by', user.id)
        .lte('next_follow_up', today)
        .not('stage', 'in', '("won","lost")')
        .order('next_follow_up', { ascending: true })
        .limit(10);

      if (data && data.length > 0) {
        setDueOpportunities(data);
      }
      setChecked(true);
    };

    fetchDue();
  }, [profileLoaded, user, profile, checked]);

  const handleDismiss = () => {
    if (user) {
      const sessionKey = `followup_dismissed_${user.id}_${new Date().toDateString()}`;
      sessionStorage.setItem(sessionKey, '1');
    }
    setDismissed(true);
  };

  const handleGoToOpportunities = () => {
    handleDismiss();
    navigate('/opportunities');
  };

  if (!user || !profile || !checked || dismissed || dueOpportunities.length === 0) return null;

  const isOverdue = (dateStr: string) => {
    const today = new Date().toISOString().split('T')[0];
    return dateStr < today;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">
        <div className="bg-amber-50 border-b border-amber-100 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-amber-100 rounded-full flex items-center justify-center">
              <Bell size={18} className="text-amber-600" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-gray-900">Follow-up Reminders</h2>
              <p className="text-xs text-amber-700">
                {dueOpportunities.length} opportunit{dueOpportunities.length === 1 ? 'y needs' : 'ies need'} your attention
              </p>
            </div>
          </div>
          <button
            onClick={handleDismiss}
            className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        <div className="max-h-72 overflow-y-auto divide-y divide-gray-100">
          {dueOpportunities.map(opp => {
            const overdue = isOverdue(opp.next_follow_up);
            const date = new Date(opp.next_follow_up + 'T00:00:00');
            const formatted = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
            return (
              <div key={opp.id} className="px-6 py-3.5 flex items-start gap-3">
                <div className={`mt-0.5 w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${overdue ? 'bg-red-100' : 'bg-amber-100'}`}>
                  <Calendar size={13} className={overdue ? 'text-red-600' : 'text-amber-600'} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-gray-900 truncate">{opp.name}</div>
                  {opp.contact_name && (
                    <div className="text-xs text-gray-500 truncate">{opp.contact_name}</div>
                  )}
                  <div className={`text-xs font-medium mt-0.5 ${overdue ? 'text-red-600' : 'text-amber-600'}`}>
                    {overdue ? 'Overdue — ' : 'Due today — '}{formatted}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-between gap-3">
          <button
            onClick={handleDismiss}
            className="text-sm text-gray-500 hover:text-gray-700 transition-colors"
          >
            Remind me later
          </button>
          <button
            onClick={handleGoToOpportunities}
            className="flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            View Opportunities
            <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
