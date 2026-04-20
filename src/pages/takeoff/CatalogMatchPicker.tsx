import { useState, useMemo, useEffect } from 'react';
import { Search, Tag, BookMarked, CheckCircle, Plus, X } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import type { AwiCatalogItem, ProductLibraryItem, TakeoffItem } from '../../lib/database.types';

export interface CatalogMatch {
  type: 'awi' | 'custom';
  id: string;
  name: string;
  sku: string | null;
  unit_cost: number;
}

interface Props {
  open: boolean;
  takeoffItem: TakeoffItem | null;
  currentMatch: CatalogMatch | null;
  awiCatalog: AwiCatalogItem[];
  customLibrary: ProductLibraryItem[];
  onClose: () => void;
  onMatchSelected: (itemId: string, match: CatalogMatch) => void;
  onMatchCleared: (itemId: string) => void;
  onAddedToLibrary: (newProduct: ProductLibraryItem) => void;
}

const ITEM_CATEGORIES = [
  { value: 'base_cabinet', label: 'Base Cabinet' },
  { value: 'wall_cabinet', label: 'Wall Cabinet' },
  { value: 'island_cabinet', label: 'Island Cabinet' },
  { value: 'tall_cabinet', label: 'Tall Cabinet' },
  { value: 'door', label: 'Door' },
  { value: 'drawer', label: 'Drawer' },
  { value: 'hinge', label: 'Hinge' },
  { value: 'handle', label: 'Handle' },
  { value: 'pull', label: 'Pull' },
  { value: 'countertop', label: 'Countertop' },
  { value: 'crown_molding', label: 'Crown Molding' },
  { value: 'light_rail', label: 'Light Rail' },
  { value: 'toe_kick', label: 'Toe Kick' },
  { value: 'filler', label: 'Filler' },
  { value: 'panel', label: 'Panel' },
  { value: 'other', label: 'Other' },
];

type View = 'picker' | 'add_to_library';

export function CatalogMatchPicker({
  open,
  takeoffItem,
  currentMatch,
  awiCatalog,
  customLibrary,
  onClose,
  onMatchSelected,
  onMatchCleared,
  onAddedToLibrary,
}: Props) {
  const { company, profile } = useAuth();
  const [search, setSearch] = useState('');
  const [view, setView] = useState<View>('picker');
  const [saving, setSaving] = useState(false);

  const [libForm, setLibForm] = useState({
    name: '',
    description: '',
    category: '',
    unit: 'ea',
    unit_cost: '',
    markup_pct: '30',
    sku: '',
  });

  useEffect(() => {
    if (open && takeoffItem) {
      setSearch('');
      setView('picker');
      setLibForm({
        name: takeoffItem.description,
        description: takeoffItem.notes ?? '',
        category: ITEM_CATEGORIES.find(c => c.value === takeoffItem.category)?.label ?? '',
        unit: takeoffItem.unit ?? 'ea',
        unit_cost: String(takeoffItem.unit_cost),
        markup_pct: '30',
        sku: '',
      });
    }
  }, [open, takeoffItem]);

  const allItems = useMemo(() => {
    const awi: (CatalogMatch & { category: string })[] = awiCatalog.map(a => ({
      type: 'awi' as const,
      id: a.id,
      name: a.name,
      sku: a.sku,
      unit_cost: a.base_cost,
      category: a.category ?? '',
    }));
    const custom: (CatalogMatch & { category: string })[] = customLibrary.map(c => ({
      type: 'custom' as const,
      id: c.id,
      name: c.name,
      sku: c.sku ?? null,
      unit_cost: c.unit_cost,
      category: c.category ?? '',
    }));
    return [...custom, ...awi];
  }, [awiCatalog, customLibrary]);

  const filtered = useMemo(() => {
    if (!search.trim()) return allItems.slice(0, 60);
    const q = search.toLowerCase();
    return allItems.filter(i =>
      i.name.toLowerCase().includes(q) ||
      (i.sku ?? '').toLowerCase().includes(q) ||
      i.category.toLowerCase().includes(q)
    ).slice(0, 60);
  }, [allItems, search]);

  const handleSelect = (match: CatalogMatch) => {
    if (!takeoffItem) return;
    onMatchSelected(takeoffItem.id, match);
    onClose();
  };

  const handleClear = () => {
    if (!takeoffItem) return;
    onMatchCleared(takeoffItem.id);
    onClose();
  };

  const handleAddToLibrary = async () => {
    if (!company?.id || !libForm.name) return;
    setSaving(true);

    const unitCost = parseFloat(libForm.unit_cost) || 0;
    const markupPct = parseFloat(libForm.markup_pct) || 0;
    const sellPrice = unitCost * (1 + markupPct / 100);

    const { data, error } = await supabase.from('product_library').insert({
      company_id: company.id,
      name: libForm.name,
      description: libForm.description || null,
      sku: libForm.sku || null,
      category: libForm.category || null,
      unit: libForm.unit,
      unit_cost: unitCost,
      markup_pct: markupPct,
      sell_price: sellPrice,
      created_by: profile?.id ?? null,
    }).select().single();

    setSaving(false);

    if (!error && data) {
      onAddedToLibrary(data);
      if (takeoffItem) {
        onMatchSelected(takeoffItem.id, {
          type: 'custom',
          id: data.id,
          name: data.name,
          sku: data.sku ?? null,
          unit_cost: data.unit_cost,
        });
      }
      onClose();
    }
  };

  if (!open || !takeoffItem) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={view === 'picker' ? 'Change Catalog Match' : 'Add to Custom Library'}
      size="md"
      noBodyScroll={view === 'picker'}
    >
      {view === 'picker' ? (
        <div className="flex flex-col" style={{ maxHeight: '70vh' }}>
          <div className="px-5 pt-4 pb-3 border-b border-gray-100">
            <div className="bg-gray-50 rounded-lg px-3 py-2 mb-3">
              <p className="text-xs text-gray-500 font-medium">Takeoff item</p>
              <p className="text-sm font-semibold text-gray-800 mt-0.5 truncate">{takeoffItem.description}</p>
              <p className="text-xs text-gray-400 mt-0.5">Current cost: ${takeoffItem.unit_cost.toFixed(2)}</p>
            </div>

            {currentMatch && (
              <div className="flex items-center justify-between mb-3 bg-blue-50 border border-blue-100 rounded-lg px-3 py-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`text-xs px-1.5 py-0.5 rounded font-medium flex-shrink-0 ${
                    currentMatch.type === 'awi' ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'
                  }`}>
                    {currentMatch.type === 'awi' ? 'AWI' : 'Custom'}
                  </span>
                  <span className="text-sm text-gray-700 font-medium truncate">{currentMatch.name}</span>
                  <span className="text-xs text-gray-400 flex-shrink-0">${currentMatch.unit_cost.toFixed(2)}</span>
                </div>
                <button
                  onClick={handleClear}
                  className="ml-2 flex-shrink-0 text-xs text-gray-400 hover:text-red-500 transition-colors flex items-center gap-1"
                  title="Clear match"
                >
                  <X size={12} /> Clear
                </button>
              </div>
            )}

            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                autoFocus
                type="text"
                placeholder="Search by name, SKU, or category..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-2 py-2">
            {filtered.length === 0 ? (
              <div className="text-center py-8 text-gray-400 text-sm">No catalog items found</div>
            ) : (
              <div className="space-y-0.5">
                {filtered.map(item => {
                  const isSelected = currentMatch?.id === item.id;
                  return (
                    <button
                      key={`${item.type}-${item.id}`}
                      onClick={() => handleSelect(item)}
                      className={`w-full text-left px-3 py-2.5 rounded-lg flex items-center gap-3 transition-colors group ${
                        isSelected
                          ? 'bg-blue-50 border border-blue-200'
                          : 'hover:bg-gray-50 border border-transparent'
                      }`}
                    >
                      <span className={`text-xs px-1.5 py-0.5 rounded font-medium flex-shrink-0 ${
                        item.type === 'awi' ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'
                      }`}>
                        {item.type === 'awi' ? 'AWI' : 'Custom'}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-800 truncate">{item.name}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          {item.sku && <span className="text-xs text-gray-400">SKU: {item.sku}</span>}
                          {item.category && <span className="text-xs text-gray-400">{item.category}</span>}
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="text-sm font-semibold text-gray-900">${item.unit_cost.toFixed(2)}</p>
                      </div>
                      {isSelected && <CheckCircle size={14} className="text-blue-500 flex-shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="px-5 py-3 border-t border-gray-100 flex items-center justify-between">
            <button
              onClick={() => setView('add_to_library')}
              className="flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-700 font-medium"
            >
              <Plus size={14} />
              Add to Custom Library
            </button>
            <button onClick={onClose} className="px-4 py-1.5 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="p-5 space-y-3">
          <div className="bg-gray-50 rounded-lg px-3 py-2 mb-1">
            <p className="text-xs text-gray-500">Adding from takeoff item</p>
            <p className="text-sm font-semibold text-gray-700 truncate mt-0.5">{takeoffItem.description}</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-medium text-gray-700 mb-1">Product Name *</label>
              <input
                type="text"
                value={libForm.name}
                onChange={e => setLibForm(f => ({ ...f, name: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">SKU</label>
              <input
                type="text"
                value={libForm.sku}
                onChange={e => setLibForm(f => ({ ...f, sku: e.target.value }))}
                placeholder="Optional"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Unit</label>
              <input
                type="text"
                value={libForm.unit}
                onChange={e => setLibForm(f => ({ ...f, unit: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Category</label>
              <input
                type="text"
                value={libForm.category}
                onChange={e => setLibForm(f => ({ ...f, category: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Unit Cost ($)</label>
              <input
                type="number"
                value={libForm.unit_cost}
                onChange={e => setLibForm(f => ({ ...f, unit_cost: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Markup %</label>
              <input
                type="number"
                value={libForm.markup_pct}
                onChange={e => setLibForm(f => ({ ...f, markup_pct: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-medium text-gray-700 mb-1">Description</label>
              <input
                type="text"
                value={libForm.description}
                onChange={e => setLibForm(f => ({ ...f, description: e.target.value }))}
                placeholder="Optional"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {libForm.unit_cost && (
            <div className="bg-gray-50 rounded-lg px-3 py-2 text-xs text-gray-500">
              Sell price: <span className="font-semibold text-gray-800">
                ${(parseFloat(libForm.unit_cost || '0') * (1 + parseFloat(libForm.markup_pct || '0') / 100)).toFixed(2)}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between pt-1">
            <button
              onClick={() => setView('picker')}
              className="text-sm text-gray-500 hover:text-gray-700"
            >
              Back to search
            </button>
            <div className="flex gap-2">
              <button onClick={onClose} className="px-4 py-1.5 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">
                Cancel
              </button>
              <button
                onClick={handleAddToLibrary}
                disabled={saving || !libForm.name}
                className="flex items-center gap-1.5 px-4 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                <BookMarked size={13} />
                {saving ? 'Saving...' : 'Save to Library'}
              </button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
