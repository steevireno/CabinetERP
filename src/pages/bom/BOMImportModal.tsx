import { useRef, useState } from 'react';
import { Upload, FileText, AlertCircle, CheckCircle, Trash2, Loader2, Sparkles, Info } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { supabase } from '../../lib/supabase';
import type { Project } from '../../lib/database.types';

interface ParsedItem {
  description: string;
  category: string;
  quantity: number;
  unit: string;
  unit_cost: number;
  notes: string;
  selected: boolean;
}

interface Props {
  open: boolean;
  onClose: () => void;
  projects: Project[];
  companyId: string;
  profileId: string;
  onImported: (count: number) => void;
}

const CATEGORIES = [
  'Base Cabinets', 'Wall Cabinets', 'Tall Cabinets', 'Specialty',
  'Hardware', 'Sheet Goods', 'Countertops', 'Trim & Molding', 'Materials', 'Other',
];

const UNITS = ['ea', 'lf', 'sf', 'pr', 'bd', 'box', 'lb', 'set', 'pc'];

export function BOMImportModal({ open, onClose, projects, companyId, profileId, onImported }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [projectId, setProjectId] = useState('');
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [parseMethod, setParseMethod] = useState<'ai' | 'heuristic' | null>(null);
  const [items, setItems] = useState<ParsedItem[]>([]);
  const [error, setError] = useState('');
  const [step, setStep] = useState<'upload' | 'review'>('upload');

  const reset = () => {
    setFile(null);
    setItems([]);
    setError('');
    setStep('upload');
    setParseMethod(null);
    setParsing(false);
    setImporting(false);
    setProjectId('');
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleClose = () => { reset(); onClose(); };

  const handleFile = (f: File) => {
    const allowed = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.txt', '.csv', '.tsv'];
    const ext = '.' + f.name.split('.').pop()?.toLowerCase();
    if (!allowed.includes(ext)) {
      setError(`Unsupported file type. Allowed: ${allowed.join(', ')}`);
      return;
    }
    setFile(f);
    setError('');
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  };

  const parseFile = async () => {
    if (!file) return;
    setParsing(true);
    setError('');

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const fd = new FormData();
      fd.append('file', file);

      const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/parse-bom-import`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.access_token}` },
        body: fd,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Parse failed');
      if (!data.items || data.items.length === 0) {
        setError('No materials found in this file. Please check the file content and try again.');
        setParsing(false);
        return;
      }

      setParseMethod(data.parse_method);
      setItems(data.items.map((item: Omit<ParsedItem, 'selected'>) => ({ ...item, selected: true })));
      setStep('review');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to parse file');
    } finally {
      setParsing(false);
    }
  };

  const updateItem = (idx: number, key: keyof ParsedItem, value: string | number | boolean) => {
    setItems(prev => prev.map((item, i) => i === idx ? { ...item, [key]: value } : item));
  };

  const removeItem = (idx: number) => {
    setItems(prev => prev.filter((_, i) => i !== idx));
  };

  const toggleAll = (checked: boolean) => {
    setItems(prev => prev.map(item => ({ ...item, selected: checked })));
  };

  const handleImport = async () => {
    if (!projectId) { setError('Please select a project.'); return; }
    const selected = items.filter(i => i.selected);
    if (selected.length === 0) { setError('Please select at least one item to import.'); return; }

    setImporting(true);
    setError('');

    const rows = selected.map(item => ({
      company_id: companyId,
      project_id: projectId,
      description: item.description,
      category: item.category || 'Materials',
      quantity: item.quantity,
      unit: item.unit || 'ea',
      unit_cost: item.unit_cost ?? 0,
      total_cost: item.quantity * (item.unit_cost ?? 0),
      notes: item.notes || '',
      status: 'pending',
    }));

    const { error: insertErr } = await supabase.from('bom_items').insert(rows);
    setImporting(false);

    if (insertErr) {
      setError(`Import failed: ${insertErr.message}`);
      return;
    }

    onImported(selected.length);
    handleClose();
  };

  const selectedCount = items.filter(i => i.selected).length;

  const fmt = (v: number) => v > 0 ? new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(v) : '—';

  return (
    <Modal open={open} onClose={handleClose} title="Import BOM from File" size="xl">
      <div className="p-6">
        {step === 'upload' ? (
          <div className="space-y-5">
            <div className="bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 flex gap-3">
              <Info size={16} className="text-blue-500 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-blue-700">
                <p className="font-medium mb-0.5">Import materials from any design tool</p>
                <p className="text-blue-600 text-xs">Upload a PDF, Word, Excel, or CSV file — the system will extract materials and create editable BOM items. Supported: .pdf, .doc, .docx, .xls, .xlsx, .txt, .csv</p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Assign to Project *</label>
              <select
                value={projectId}
                onChange={e => setProjectId(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select project...</option>
                {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>

            <div
              onDragOver={e => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileRef.current?.click()}
              className={`relative border-2 border-dashed rounded-xl p-10 flex flex-col items-center justify-center cursor-pointer transition-colors ${
                dragging ? 'border-blue-400 bg-blue-50' : file ? 'border-emerald-300 bg-emerald-50' : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
              }`}
            >
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,.csv,.tsv"
                className="hidden"
                onChange={e => { if (e.target.files?.[0]) handleFile(e.target.files[0]); }}
              />
              {file ? (
                <>
                  <FileText size={32} className="text-emerald-500 mb-2" />
                  <p className="font-medium text-gray-900 text-sm">{file.name}</p>
                  <p className="text-xs text-gray-400 mt-1">{(file.size / 1024).toFixed(1)} KB — click to change</p>
                </>
              ) : (
                <>
                  <Upload size={32} className="text-gray-300 mb-3" />
                  <p className="font-medium text-gray-600">Drop file here or click to browse</p>
                  <p className="text-xs text-gray-400 mt-1">PDF, Word, Excel, CSV — up to 10MB</p>
                </>
              )}
            </div>

            {error && (
              <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-3">
                <AlertCircle size={15} className="flex-shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex justify-end gap-3">
              <button onClick={handleClose} className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">Cancel</button>
              <button
                onClick={parseFile}
                disabled={!file || !projectId || parsing}
                className="flex items-center gap-2 px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {parsing ? <><Loader2 size={14} className="animate-spin" /> Parsing...</> : <><Sparkles size={14} /> Extract Materials</>}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full font-medium ${parseMethod === 'ai' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'}`}>
                  {parseMethod === 'ai' ? <><Sparkles size={11} /> AI-Parsed</> : <><FileText size={11} /> Auto-Parsed</>}
                </div>
                <p className="text-sm text-gray-500">{items.length} items extracted from <span className="font-medium text-gray-700">{file?.name}</span></p>
              </div>
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <input
                  type="checkbox"
                  id="select-all"
                  checked={items.every(i => i.selected)}
                  onChange={e => toggleAll(e.target.checked)}
                  className="rounded border-gray-300"
                />
                <label htmlFor="select-all">Select all</label>
                <span className="text-gray-300 mx-1">|</span>
                <span>{selectedCount} of {items.length} selected</span>
              </div>
            </div>

            <div className="border border-gray-200 rounded-xl overflow-hidden">
              <div className="max-h-[400px] overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 sticky top-0 z-10">
                    <tr>
                      <th className="px-3 py-2.5 text-center w-8"></th>
                      <th className="text-left px-3 py-2.5 text-xs font-semibold text-gray-500">Description</th>
                      <th className="text-left px-3 py-2.5 text-xs font-semibold text-gray-500">Category</th>
                      <th className="text-right px-3 py-2.5 text-xs font-semibold text-gray-500">Qty</th>
                      <th className="text-center px-3 py-2.5 text-xs font-semibold text-gray-500">Unit</th>
                      <th className="text-right px-3 py-2.5 text-xs font-semibold text-gray-500">Unit Cost</th>
                      <th className="text-center px-2 py-2.5 w-8"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {items.map((item, idx) => (
                      <tr key={idx} className={item.selected ? 'bg-white' : 'bg-gray-50 opacity-60'}>
                        <td className="px-3 py-2 text-center">
                          <input
                            type="checkbox"
                            checked={item.selected}
                            onChange={e => updateItem(idx, 'selected', e.target.checked)}
                            className="rounded border-gray-300"
                          />
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="text"
                            value={item.description}
                            onChange={e => updateItem(idx, 'description', e.target.value)}
                            className="w-full text-sm border-0 bg-transparent focus:outline-none focus:ring-1 focus:ring-blue-400 rounded px-1 py-0.5"
                          />
                        </td>
                        <td className="px-3 py-2">
                          <select
                            value={item.category}
                            onChange={e => updateItem(idx, 'category', e.target.value)}
                            className="text-xs border border-gray-200 rounded px-2 py-1 bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 w-36"
                          >
                            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                          </select>
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={item.quantity}
                            onChange={e => updateItem(idx, 'quantity', parseFloat(e.target.value) || 0)}
                            className="w-16 text-right text-sm border border-gray-200 rounded px-1.5 py-0.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
                          />
                        </td>
                        <td className="px-3 py-2 text-center">
                          <select
                            value={item.unit}
                            onChange={e => updateItem(idx, 'unit', e.target.value)}
                            className="text-xs border border-gray-200 rounded px-1.5 py-1 bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                          >
                            {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                          </select>
                        </td>
                        <td className="px-3 py-2">
                          <div className="flex items-center justify-end gap-1">
                            <span className="text-xs text-gray-400">$</span>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={item.unit_cost}
                              onChange={e => updateItem(idx, 'unit_cost', parseFloat(e.target.value) || 0)}
                              className="w-20 text-right text-sm border border-gray-200 rounded px-1.5 py-0.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                          </div>
                        </td>
                        <td className="px-2 py-2 text-center">
                          <button
                            onClick={() => removeItem(idx)}
                            className="p-1 text-gray-300 hover:text-red-500 rounded transition-colors"
                          >
                            <Trash2 size={13} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-2">
                {selectedCount > 0 && (
                  <div className="flex items-center gap-1.5 text-xs text-emerald-700 bg-emerald-50 border border-emerald-100 px-2.5 py-1.5 rounded-lg">
                    <CheckCircle size={12} />
                    {selectedCount} item{selectedCount !== 1 ? 's' : ''} ready to import
                  </div>
                )}
              </div>
              {error && (
                <p className="text-sm text-red-600 flex items-center gap-1"><AlertCircle size={13} /> {error}</p>
              )}
              <div className="flex items-center gap-3 ml-auto">
                <button onClick={() => { setStep('upload'); setItems([]); setError(''); }} className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">Back</button>
                <button
                  onClick={handleImport}
                  disabled={selectedCount === 0 || importing}
                  className="flex items-center gap-2 px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  {importing ? <><Loader2 size={14} className="animate-spin" /> Importing...</> : `Import ${selectedCount} Item${selectedCount !== 1 ? 's' : ''}`}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
