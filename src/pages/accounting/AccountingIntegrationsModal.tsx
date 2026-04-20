import { useState } from 'react';
import { X, ExternalLink, Download, FileSpreadsheet, ChevronRight, CheckCircle2, AlertCircle, BookOpen, Zap } from 'lucide-react';
import type { Invoice, Expense } from '../../lib/database.types';
import { exportToExcel } from './exportUtils';
import { exportToQBDesktop } from './exportUtils';

interface Props {
  open: boolean;
  onClose: () => void;
  invoices: Invoice[];
  expenses: Expense[];
  companyName: string;
}

type Section = 'overview' | 'quickbooks_online' | 'xero' | 'freshbooks' | 'wave' | 'qb_desktop' | 'excel';

const ONLINE_INTEGRATIONS = [
  {
    id: 'quickbooks_online' as Section,
    name: 'QuickBooks Online',
    description: 'Sync invoices and expenses with QuickBooks Online via OAuth.',
    logo: 'QB',
    logoColor: 'bg-green-600',
    status: 'connect',
    connectUrl: 'https://developer.intuit.com/app/developer/qbo/docs/develop',
  },
  {
    id: 'xero' as Section,
    name: 'Xero',
    description: 'Push invoices and expenses to Xero automatically.',
    logo: 'X',
    logoColor: 'bg-sky-500',
    status: 'connect',
    connectUrl: 'https://developer.xero.com/documentation/getting-started-guide',
  },
  {
    id: 'freshbooks' as Section,
    name: 'FreshBooks',
    description: 'Sync your billing and expense data with FreshBooks.',
    logo: 'FB',
    logoColor: 'bg-teal-600',
    status: 'connect',
    connectUrl: 'https://www.freshbooks.com/api/start',
  },
  {
    id: 'wave' as Section,
    name: 'Wave Accounting',
    description: 'Free accounting software integration via CSV import.',
    logo: 'W',
    logoColor: 'bg-blue-500',
    status: 'connect',
    connectUrl: 'https://www.waveapps.com/',
  },
];

export function AccountingIntegrationsModal({ open, onClose, invoices, expenses, companyName }: Props) {
  const [section, setSection] = useState<Section>('overview');
  const [exporting, setExporting] = useState(false);
  const [exportDone, setExportDone] = useState('');

  if (!open) return null;

  const handleExcel = async (type: 'invoices' | 'expenses' | 'both') => {
    setExporting(true);
    setExportDone('');
    await new Promise(r => setTimeout(r, 300));
    exportToExcel(type, invoices, expenses, companyName);
    setExporting(false);
    setExportDone(type);
  };

  const handleQBDesktop = async (type: 'invoices' | 'expenses') => {
    setExporting(true);
    setExportDone('');
    await new Promise(r => setTimeout(r, 300));
    exportToQBDesktop(type, invoices, expenses, companyName);
    setExporting(false);
    setExportDone(`qb_${type}`);
  };

  const renderSection = () => {
    if (section === 'overview') {
      return (
        <div className="p-6 space-y-6">
          <div>
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">Online Accounting Software</h3>
            <div className="space-y-2">
              {ONLINE_INTEGRATIONS.map(intg => (
                <button
                  key={intg.id}
                  onClick={() => setSection(intg.id)}
                  className="w-full flex items-center gap-4 p-4 bg-white border border-gray-200 rounded-xl hover:border-blue-300 hover:shadow-sm transition-all group text-left"
                >
                  <div className={`w-10 h-10 ${intg.logoColor} rounded-xl flex items-center justify-center text-white font-bold text-sm flex-shrink-0`}>
                    {intg.logo}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-800 text-sm">{intg.name}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{intg.description}</p>
                  </div>
                  <ChevronRight size={16} className="text-gray-300 group-hover:text-blue-500 flex-shrink-0 transition-colors" />
                </button>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">Desktop & File Exports</h3>
            <div className="space-y-2">
              <button
                onClick={() => setSection('qb_desktop')}
                className="w-full flex items-center gap-4 p-4 bg-white border border-gray-200 rounded-xl hover:border-blue-300 hover:shadow-sm transition-all group text-left"
              >
                <div className="w-10 h-10 bg-green-700 rounded-xl flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                  QB
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-800 text-sm">QuickBooks Desktop</p>
                  <p className="text-xs text-gray-500 mt-0.5">Export invoices or expenses as IIF files for QB Desktop import.</p>
                </div>
                <ChevronRight size={16} className="text-gray-300 group-hover:text-blue-500 flex-shrink-0 transition-colors" />
              </button>
              <button
                onClick={() => setSection('excel')}
                className="w-full flex items-center gap-4 p-4 bg-white border border-gray-200 rounded-xl hover:border-blue-300 hover:shadow-sm transition-all group text-left"
              >
                <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center flex-shrink-0">
                  <FileSpreadsheet size={20} className="text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-800 text-sm">Excel / CSV Export</p>
                  <p className="text-xs text-gray-500 mt-0.5">Download invoices, expenses, or both as Excel-compatible CSV files.</p>
                </div>
                <ChevronRight size={16} className="text-gray-300 group-hover:text-blue-500 flex-shrink-0 transition-colors" />
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (section === 'excel') {
      return (
        <div className="p-6 space-y-5">
          <button onClick={() => setSection('overview')} className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1 transition-colors">
            ← Back
          </button>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center">
              <FileSpreadsheet size={20} className="text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">Excel / CSV Export</h3>
              <p className="text-xs text-gray-500">Compatible with Microsoft Excel, Google Sheets, and any spreadsheet app.</p>
            </div>
          </div>
          <div className="space-y-3">
            {[
              { type: 'invoices' as const, label: 'Export Invoices', desc: `${invoices.length} invoice${invoices.length !== 1 ? 's' : ''} with line totals, status, and payment details` },
              { type: 'expenses' as const, label: 'Export Expenses', desc: `${expenses.length} expense${expenses.length !== 1 ? 's' : ''} with category and date breakdowns` },
              { type: 'both' as const, label: 'Export All (Full Package)', desc: 'Two-sheet workbook: invoices + expenses in one download' },
            ].map(({ type, label, desc }) => (
              <button
                key={type}
                onClick={() => handleExcel(type)}
                disabled={exporting}
                className="w-full flex items-center gap-4 p-4 bg-white border border-gray-200 rounded-xl hover:border-emerald-400 hover:shadow-sm transition-all group text-left disabled:opacity-60"
              >
                <Download size={18} className="text-emerald-600 flex-shrink-0" />
                <div className="flex-1">
                  <p className="font-semibold text-gray-800 text-sm">{label}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{desc}</p>
                </div>
                {exportDone === type && (
                  <CheckCircle2 size={16} className="text-emerald-500 flex-shrink-0" />
                )}
              </button>
            ))}
          </div>
          <div className="bg-gray-50 rounded-xl p-4 text-xs text-gray-500 space-y-1">
            <p className="font-medium text-gray-700">About CSV exports</p>
            <p>Files download as UTF-8 encoded CSV. Open in Excel or Google Sheets and adjust column widths as needed. Date fields use ISO format (YYYY-MM-DD).</p>
          </div>
        </div>
      );
    }

    if (section === 'qb_desktop') {
      return (
        <div className="p-6 space-y-5">
          <button onClick={() => setSection('overview')} className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1 transition-colors">
            ← Back
          </button>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-700 rounded-xl flex items-center justify-center text-white font-bold text-sm">
              QB
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">QuickBooks Desktop</h3>
              <p className="text-xs text-gray-500">Export IIF files to import directly into QuickBooks Pro, Premier, or Enterprise.</p>
            </div>
          </div>
          <div className="space-y-3">
            {[
              { type: 'invoices' as const, label: 'Export Invoices (IIF)', desc: `${invoices.length} invoice${invoices.length !== 1 ? 's' : ''} — exports as QB IIF transaction file` },
              { type: 'expenses' as const, label: 'Export Expenses (IIF)', desc: `${expenses.length} expense${expenses.length !== 1 ? 's' : ''} — exports as QB IIF expense entries` },
            ].map(({ type, label, desc }) => (
              <button
                key={type}
                onClick={() => handleQBDesktop(type)}
                disabled={exporting}
                className="w-full flex items-center gap-4 p-4 bg-white border border-gray-200 rounded-xl hover:border-green-400 hover:shadow-sm transition-all group text-left disabled:opacity-60"
              >
                <Download size={18} className="text-green-700 flex-shrink-0" />
                <div className="flex-1">
                  <p className="font-semibold text-gray-800 text-sm">{label}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{desc}</p>
                </div>
                {exportDone === `qb_${type}` && (
                  <CheckCircle2 size={16} className="text-emerald-500 flex-shrink-0" />
                )}
              </button>
            ))}
          </div>
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-2">
            <div className="flex items-center gap-2">
              <AlertCircle size={15} className="text-amber-600 flex-shrink-0" />
              <p className="text-xs font-semibold text-amber-800">How to import IIF into QuickBooks Desktop</p>
            </div>
            <ol className="text-xs text-amber-700 space-y-1 pl-4 list-decimal">
              <li>Open QuickBooks Desktop and open your company file</li>
              <li>Go to <strong>File → Utilities → Import → IIF Files</strong></li>
              <li>Select the downloaded .iif file and click Open</li>
              <li>QuickBooks will confirm successful import</li>
            </ol>
          </div>
        </div>
      );
    }

    const intg = ONLINE_INTEGRATIONS.find(i => i.id === section);
    if (!intg) return null;

    const steps: Record<string, { title: string; steps: string[]; note: string }> = {
      quickbooks_online: {
        title: 'Connect QuickBooks Online',
        steps: [
          'Log in to your QuickBooks Online account',
          'Go to Apps → Find Apps and search for your ERP connector, or use Zapier/Make to bridge the two systems',
          'Authorize the connection using OAuth — you\'ll need your QBO Company ID',
          'Map your invoice and expense categories to QBO accounts',
          'Enable auto-sync or trigger manual syncs from this panel',
        ],
        note: 'Direct API integration requires a QuickBooks OAuth 2.0 app. Contact your admin to set up the API credentials, or use a middleware like Zapier with the QuickBooks Online action.',
      },
      xero: {
        title: 'Connect Xero',
        steps: [
          'Log in to your Xero account and navigate to Settings → Connected Apps',
          'Create or install a custom Xero app with invoice and expense scopes',
          'Copy your Client ID and Client Secret into the integration settings',
          'Complete the OAuth flow to authorize read/write access',
          'Configure account mapping for income and expense categories',
        ],
        note: 'Xero uses OAuth 2.0. You can also use Zapier or Make (Integromat) to automate data sync without writing code.',
      },
      freshbooks: {
        title: 'Connect FreshBooks',
        steps: [
          'Log in to your FreshBooks account',
          'Go to Settings → Developer Portal and create a new app',
          'Set the redirect URI and enable the required scopes (invoices, expenses)',
          'Copy your Client ID and Secret into the integration settings below',
          'Authorize via OAuth and map your accounts',
        ],
        note: 'FreshBooks API v3 supports full invoice and expense CRUD. Use the FreshBooks Zapier integration for a no-code setup.',
      },
      wave: {
        title: 'Connect Wave Accounting',
        steps: [
          'Log in to your Wave account at waveapps.com',
          'Wave supports CSV import for both invoices and transactions',
          'Export your data using the Excel/CSV export option below',
          'In Wave, go to Accounting → Transactions → Import',
          'Upload the exported CSV and map the columns accordingly',
        ],
        note: 'Wave\'s free plan supports manual CSV imports. For automated sync, use the Wave API or a Zapier integration.',
      },
    };

    const info = steps[section];

    return (
      <div className="p-6 space-y-5">
        <button onClick={() => setSection('overview')} className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1 transition-colors">
          ← Back
        </button>
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 ${intg.logoColor} rounded-xl flex items-center justify-center text-white font-bold text-sm`}>
            {intg.logo}
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">{info.title}</h3>
            <p className="text-xs text-gray-500">{intg.description}</p>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-2">
            <BookOpen size={14} className="text-gray-500" />
            <p className="text-sm font-semibold text-gray-700">Setup Steps</p>
          </div>
          <ol className="space-y-2.5 pl-1">
            {info.steps.map((step, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
                  {i + 1}
                </span>
                <span className="text-sm text-gray-600">{step}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 flex items-start gap-3">
          <Zap size={15} className="text-blue-500 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-blue-700">{info.note}</p>
        </div>

        <a
          href={intg.connectUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 w-full py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors"
        >
          <ExternalLink size={15} />
          Open {intg.name} Developer Docs
        </a>

        {(section === 'wave') && (
          <button
            onClick={() => handleExcel('both')}
            disabled={exporting}
            className="flex items-center justify-center gap-2 w-full py-2.5 text-sm font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition-colors disabled:opacity-50"
          >
            <Download size={15} />
            {exporting ? 'Preparing...' : 'Download CSV for Wave Import'}
            {exportDone === 'both' && <CheckCircle2 size={15} className="text-emerald-500" />}
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-gray-50 rounded-2xl shadow-2xl w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 bg-white border-b border-gray-200">
          <div>
            <h2 className="text-base font-semibold text-gray-900">Accounting Integrations</h2>
            <p className="text-xs text-gray-500 mt-0.5">Connect to accounting software or export your data</p>
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors">
            <X size={18} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">
          {renderSection()}
        </div>
      </div>
    </div>
  );
}
