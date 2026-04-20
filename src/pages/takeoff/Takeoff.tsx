import { useEffect, useState, useRef } from 'react';
import { Upload, Scan, CheckCircle, Plus, Trash2, CreditCard as Edit3, X, Save, Paperclip, FileText, Image, File, Sparkles, BookMarked, Tag, ChevronDown } from 'lucide-react';
import { Layout } from '../../components/layout/Layout';
import { Header } from '../../components/layout/Header';
import { Modal } from '../../components/ui/Modal';
import { CatalogMatchPicker } from './CatalogMatchPicker';
import type { CatalogMatch } from './CatalogMatchPicker';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import type { Project, Takeoff, TakeoffItem, TakeoffItemDocument, AwiCatalogItem, ProductLibraryItem } from '../../lib/database.types';

const CATEGORIES = [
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

const CATEGORY_COLORS: Record<string, string> = {
  base_cabinet: 'bg-blue-100 text-blue-800',
  wall_cabinet: 'bg-sky-100 text-sky-800',
  island_cabinet: 'bg-cyan-100 text-cyan-800',
  tall_cabinet: 'bg-teal-100 text-teal-800',
  door: 'bg-emerald-100 text-emerald-800',
  drawer: 'bg-green-100 text-green-800',
  hinge: 'bg-amber-100 text-amber-800',
  handle: 'bg-orange-100 text-orange-800',
  pull: 'bg-rose-100 text-rose-800',
  countertop: 'bg-purple-100 text-purple-800',
  crown_molding: 'bg-fuchsia-100 text-fuchsia-800',
  light_rail: 'bg-pink-100 text-pink-800',
  toe_kick: 'bg-red-100 text-red-800',
  filler: 'bg-gray-100 text-gray-800',
  panel: 'bg-slate-100 text-slate-800',
  other: 'bg-gray-100 text-gray-600',
};

function fileIcon(fileType: string) {
  if (fileType.includes('image')) return <Image size={14} className="text-blue-500" />;
  if (fileType.includes('pdf')) return <FileText size={14} className="text-red-500" />;
  return <File size={14} className="text-gray-500" />;
}

function tokenize(s: string): string[] {
  return s.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(t => t.length > 2);
}

function scoreMatch(description: string, catalogName: string, catalogDesc: string): number {
  const itemTokens = new Set(tokenize(description));
  const catalogTokens = tokenize(catalogName + ' ' + catalogDesc);
  let hits = 0;
  for (const t of catalogTokens) {
    if (itemTokens.has(t)) hits++;
  }
  const denom = Math.max(itemTokens.size, catalogTokens.length, 1);
  return hits / denom;
}

function findBestMatch(
  item: { description: string; category: string },
  awiItems: AwiCatalogItem[],
  customItems: ProductLibraryItem[]
): CatalogMatch | null {
  const THRESHOLD = 0.18;
  let best: { match: CatalogMatch; score: number } | null = null;

  for (const a of awiItems) {
    const score = scoreMatch(item.description, a.name, a.description ?? '');
    if (score >= THRESHOLD && (!best || score > best.score)) {
      best = {
        score,
        match: { type: 'awi', id: a.id, name: a.name, sku: a.sku, unit_cost: a.base_cost },
      };
    }
  }

  for (const c of customItems) {
    const score = scoreMatch(item.description, c.name, c.description ?? '');
    if (score >= THRESHOLD && (!best || score > best.score)) {
      best = {
        score,
        match: { type: 'custom', id: c.id, name: c.name, sku: c.sku ?? null, unit_cost: c.unit_cost },
      };
    }
  }

  return best?.match ?? null;
}

export function TakeoffPage() {
  const { company, profile, loading: authLoading } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [takeoffs, setTakeoffs] = useState<Takeoff[]>([]);
  const [selectedTakeoff, setSelectedTakeoff] = useState<Takeoff | null>(null);
  const [takeoffItems, setTakeoffItems] = useState<TakeoffItem[]>([]);
  const [catalogMatches, setCatalogMatches] = useState<Record<string, CatalogMatch>>({});
  const [awiCatalog, setAwiCatalog] = useState<AwiCatalogItem[]>([]);
  const [customLibrary, setCustomLibrary] = useState<ProductLibraryItem[]>([]);
  const [showNewTakeoff, setShowNewTakeoff] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [buildingBOM, setBuildingBOM] = useState(false);
  const [bomSuccess, setBomSuccess] = useState('');
  const [bomError, setBomError] = useState('');
  const [showAddItem, setShowAddItem] = useState(false);
  const [editingItem, setEditingItem] = useState<TakeoffItem | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const docFileRef = useRef<HTMLInputElement>(null);

  const [catalogMatchingEnabled, setCatalogMatchingEnabled] = useState(true);
  const [newTakeoff, setNewTakeoff] = useState({ projectId: '', name: '', file: null as File | null });
  const [newItem, setNewItem] = useState({
    category: 'base_cabinet', description: '', quantity: '1', unit: 'ea',
    width: '', height: '', depth: '', unit_cost: '', notes: '',
  });

  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [aiError, setAiError] = useState('');
  const [deletingTakeoffId, setDeletingTakeoffId] = useState<string | null>(null);
  const [itemDocuments, setItemDocuments] = useState<Record<string, TakeoffItemDocument[]>>({});
  const [expandedDocs, setExpandedDocs] = useState<Record<string, boolean>>({});
  const [uploadingDocFor, setUploadingDocFor] = useState<string | null>(null);
  const [docNotes, setDocNotes] = useState('');

  const [addLibrarySuccess, setAddLibrarySuccess] = useState('');
  const [matchPickerItem, setMatchPickerItem] = useState<TakeoffItem | null>(null);

  useEffect(() => {
    if (authLoading || !company?.id) return;
    setCatalogMatchingEnabled(company.catalog_matching_enabled !== false);
    supabase.from('projects').select('id, name').eq('company_id', company.id).then(({ data }) => setProjects(data ?? []));
    supabase.from('takeoffs').select('*').eq('company_id', company.id).order('created_at', { ascending: false }).then(({ data }) => setTakeoffs(data ?? []));
    Promise.all([
      supabase.from('awi_catalog').select('*').eq('is_active', true),
      supabase.from('product_library').select('*').eq('company_id', company.id),
    ]).then(([awiRes, customRes]) => {
      setAwiCatalog(awiRes.data ?? []);
      setCustomLibrary(customRes.data ?? []);
    });
  }, [company?.id, authLoading]);

  const matchItemsToCatalog = (items: TakeoffItem[], awi: AwiCatalogItem[], custom: ProductLibraryItem[]) => {
    const matches: Record<string, CatalogMatch> = {};
    for (const item of items) {
      const match = findBestMatch(item, awi, custom);
      if (match) matches[item.id] = match;
    }
    return matches;
  };

  const selectTakeoff = async (t: Takeoff) => {
    setSelectedTakeoff(t);
    setExpandedDocs({});
    setItemDocuments({});
    setAiError('');
    setPendingFile(null);
    setCatalogMatches({});
    setAddLibrarySuccess('');
    const { data } = await supabase.from('takeoff_items').select('*').eq('takeoff_id', t.id).order('category');
    const items = data ?? [];
    setTakeoffItems(items);
    if (items.length > 0 && catalogMatchingEnabled) {
      setCatalogMatches(matchItemsToCatalog(items, awiCatalog, customLibrary));
    }
  };

  const runAIAnalysis = async () => {
    if (!selectedTakeoff) return;
    setProcessing(true);
    setAiError('');

    await supabase.from('takeoffs').update({ status: 'processing' }).eq('id', selectedTakeoff.id);
    setSelectedTakeoff(t => t ? { ...t, status: 'processing' } : t);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const formData = new FormData();
      formData.append('takeoff_id', selectedTakeoff.id);

      if (pendingFile) {
        formData.append('file', pendingFile);
      } else if (selectedTakeoff.file_url) {
        formData.append('storage_path', selectedTakeoff.file_url);
      } else {
        throw new Error('No blueprint file uploaded. Please create a new takeoff and attach a file.');
      }

      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
      const response = await fetch(`${supabaseUrl}/functions/v1/analyze-takeoff`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.access_token}` },
        body: formData,
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({ error: response.statusText }));
        throw new Error(err.error ?? 'AI analysis failed');
      }

      const result = await response.json();
      const aiItems = (result.items ?? []) as Array<{
        category: string; description: string; quantity: number; unit: string;
        width: number | null; height: number | null; depth: number | null;
        unit_cost: number; notes: string;
      }>;

      const confidence = result.ai_confidence ?? 85;

      if (aiItems.length === 0) {
        throw new Error('No items were detected in the blueprint. Please ensure the image is clear and contains cabinet drawings.');
      }

      const [awiRes, customRes] = await Promise.all([
        supabase.from('awi_catalog').select('*').eq('is_active', true),
        supabase.from('product_library').select('*').eq('company_id', company!.id),
      ]);
      const awi = awiRes.data ?? [];
      const custom = customRes.data ?? [];
      setAwiCatalog(awi);
      setCustomLibrary(custom);

      const insertPayload = aiItems.map(item => {
        const tempItem = { description: item.description, category: item.category };
        const match = catalogMatchingEnabled ? findBestMatch(tempItem, awi, custom) : null;
        return {
          takeoff_id: selectedTakeoff.id,
          company_id: company!.id,
          category: item.category,
          description: item.description,
          quantity: item.quantity,
          unit: item.unit,
          width: item.width,
          height: item.height,
          depth: item.depth,
          unit_cost: match ? match.unit_cost : item.unit_cost,
          notes: item.notes,
          is_confirmed: false,
        };
      });

      const { data } = await supabase.from('takeoff_items').insert(insertPayload).select();
      await supabase.from('takeoffs').update({ status: 'complete', ai_confidence: confidence }).eq('id', selectedTakeoff.id);

      const savedItems = data ?? [];
      setTakeoffItems(savedItems);
      if (catalogMatchingEnabled) setCatalogMatches(matchItemsToCatalog(savedItems, awi, custom));
      setSelectedTakeoff(t => t ? { ...t, status: 'complete', ai_confidence: confidence } : t);
      setTakeoffs(ts => ts.map(t => t.id === selectedTakeoff.id ? { ...t, status: 'complete', ai_confidence: confidence } : t));
      setPendingFile(null);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'AI analysis failed';
      setAiError(message);
      await supabase.from('takeoffs').update({ status: 'pending' }).eq('id', selectedTakeoff.id);
      setSelectedTakeoff(t => t ? { ...t, status: 'pending' } : t);
      setTakeoffs(ts => ts.map(t => t.id === selectedTakeoff.id ? { ...t, status: 'pending' } : t));
    } finally {
      setProcessing(false);
    }
  };

  const createTakeoff = async () => {
    if (!newTakeoff.projectId || !newTakeoff.name) return;
    const fileToAttach = newTakeoff.file;

    let storagePath = '';
    if (fileToAttach) {
      const ext = fileToAttach.name.split('.').pop() ?? '';
      const path = `${company!.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from('takeoff-blueprints')
        .upload(path, fileToAttach, { upsert: false });
      if (!uploadError) storagePath = path;
    }

    const { data } = await supabase.from('takeoffs').insert({
      company_id: company!.id,
      project_id: newTakeoff.projectId,
      name: newTakeoff.name,
      file_name: fileToAttach?.name ?? '',
      file_url: storagePath,
      status: 'pending',
      created_by: profile?.id,
    }).select().single();
    if (data) {
      setTakeoffs(ts => [data, ...ts]);
      setShowNewTakeoff(false);
      setNewTakeoff({ projectId: '', name: '', file: null });
      setSelectedTakeoff(data);
      setExpandedDocs({});
      setItemDocuments({});
      setAiError('');
      setTakeoffItems([]);
      setCatalogMatches({});
      if (fileToAttach) setPendingFile(fileToAttach);
    }
  };

  const deleteTakeoff = async (id: string) => {
    await supabase.from('takeoff_items').delete().eq('takeoff_id', id);
    await supabase.from('takeoffs').delete().eq('id', id);
    setTakeoffs(ts => ts.filter(t => t.id !== id));
    if (selectedTakeoff?.id === id) {
      setSelectedTakeoff(null);
      setTakeoffItems([]);
      setPendingFile(null);
      setAiError('');
      setCatalogMatches({});
    }
    setDeletingTakeoffId(null);
  };

  const confirmItem = async (item: TakeoffItem) => {
    await supabase.from('takeoff_items').update({ is_confirmed: true }).eq('id', item.id);
    setTakeoffItems(items => items.map(i => i.id === item.id ? { ...i, is_confirmed: true } : i));
  };

  const confirmAll = async () => {
    const unconfirmed = takeoffItems.filter(i => !i.is_confirmed);
    if (unconfirmed.length === 0) return;
    await Promise.all(unconfirmed.map(i => supabase.from('takeoff_items').update({ is_confirmed: true }).eq('id', i.id)));
    setTakeoffItems(items => items.map(i => ({ ...i, is_confirmed: true })));
  };

  const deleteItem = async (id: string) => {
    await supabase.from('takeoff_items').delete().eq('id', id);
    setTakeoffItems(items => items.filter(i => i.id !== id));
    setItemDocuments(d => { const copy = { ...d }; delete copy[id]; return copy; });
    setCatalogMatches(m => { const copy = { ...m }; delete copy[id]; return copy; });
  };

  const [loadingSample, setLoadingSample] = useState(false);

  const loadSampleTakeoff = async () => {
    if (!company?.id || !profile?.id) return;
    setLoadingSample(true);

    let projectId = projects[0]?.id ?? null;
    if (!projectId) {
      const { data: proj } = await supabase.from('projects').insert({
        company_id: company.id,
        name: 'Smith Residence – Kitchen Remodel',
        status: 'active',
        created_by: profile.id,
      }).select().single();
      if (proj) {
        setProjects([proj]);
        projectId = proj.id;
      }
    }

    if (!projectId) { setLoadingSample(false); return; }

    const { data: takeoff } = await supabase.from('takeoffs').insert({
      company_id: company.id,
      project_id: projectId,
      name: 'Kitchen – Plan View (Sample)',
      file_name: 'kitchen-plan-sample.pdf',
      file_url: '',
      status: 'complete',
      ai_confidence: 91,
      created_by: profile.id,
    }).select().single();

    if (!takeoff) { setLoadingSample(false); return; }

    const sampleItems = [
      { category: 'base_cabinet', description: 'Base Cabinet 36" – Sink Base', quantity: 1, unit: 'ea', width: 36, height: 34.5, depth: 24, unit_cost: 285, notes: 'Full overlay, soft-close hinges' },
      { category: 'base_cabinet', description: 'Base Cabinet 24" – Standard', quantity: 3, unit: 'ea', width: 24, height: 34.5, depth: 24, unit_cost: 210, notes: '' },
      { category: 'base_cabinet', description: 'Base Cabinet 18" – Standard', quantity: 2, unit: 'ea', width: 18, height: 34.5, depth: 24, unit_cost: 185, notes: '' },
      { category: 'base_cabinet', description: 'Base Corner Cabinet 36" – Lazy Susan', quantity: 1, unit: 'ea', width: 36, height: 34.5, depth: 36, unit_cost: 420, notes: 'Kidney-shaped shelves' },
      { category: 'wall_cabinet', description: 'Wall Cabinet 36" W × 30" H', quantity: 2, unit: 'ea', width: 36, height: 30, depth: 12, unit_cost: 195, notes: '' },
      { category: 'wall_cabinet', description: 'Wall Cabinet 24" W × 30" H', quantity: 4, unit: 'ea', width: 24, height: 30, depth: 12, unit_cost: 155, notes: '' },
      { category: 'wall_cabinet', description: 'Wall Cabinet 18" W × 30" H – Above Fridge', quantity: 1, unit: 'ea', width: 18, height: 30, depth: 24, unit_cost: 175, notes: 'Deep cabinet above refrigerator' },
      { category: 'tall_cabinet', description: 'Pantry Cabinet 24" W × 84" H', quantity: 1, unit: 'ea', width: 24, height: 84, depth: 24, unit_cost: 580, notes: 'Adjustable shelves, pull-out trays' },
      { category: 'island_cabinet', description: 'Island Base Cabinet 48" W', quantity: 1, unit: 'ea', width: 48, height: 34.5, depth: 27, unit_cost: 490, notes: 'With seating overhang' },
      { category: 'island_cabinet', description: 'Island Base Cabinet 24" W – Drawers', quantity: 1, unit: 'ea', width: 24, height: 34.5, depth: 27, unit_cost: 310, notes: '3 deep drawers' },
      { category: 'door', description: 'Full Overlay Door – Shaker Style', quantity: 24, unit: 'ea', width: null, height: null, depth: null, unit_cost: 68, notes: 'Painted white, MDF center panel' },
      { category: 'drawer', description: 'Drawer Box – Dovetail', quantity: 18, unit: 'ea', width: null, height: null, depth: null, unit_cost: 42, notes: 'Soft-close undermount slides' },
      { category: 'hinge', description: 'Blum CLIP top Blumotion Hinge', quantity: 48, unit: 'ea', width: null, height: null, depth: null, unit_cost: 8.5, notes: 'Soft-close, 110° opening' },
      { category: 'pull', description: 'Bar Pull 5" – Brushed Nickel', quantity: 22, unit: 'ea', width: null, height: null, depth: null, unit_cost: 12, notes: '' },
      { category: 'countertop', description: 'Quartz Countertop – 3cm Calacatta', quantity: 52, unit: 'sqft', width: null, height: null, depth: null, unit_cost: 68, notes: 'Eased edge profile, includes island' },
      { category: 'crown_molding', description: 'Crown Molding – 3.5" Profile', quantity: 28, unit: 'lft', width: null, height: null, depth: null, unit_cost: 6.5, notes: 'Stain-grade maple' },
      { category: 'toe_kick', description: 'Toe Kick – Matching Finish', quantity: 24, unit: 'lft', width: null, height: null, depth: null, unit_cost: 4.25, notes: '' },
      { category: 'filler', description: 'Cabinet Filler Strip – 3"', quantity: 4, unit: 'ea', width: 3, height: 30, depth: 0.75, unit_cost: 35, notes: '' },
      { category: 'panel', description: 'Finished End Panel – 24" × 30"', quantity: 3, unit: 'ea', width: 24, height: 30, depth: 0.75, unit_cost: 95, notes: 'Matches door finish' },
      { category: 'light_rail', description: 'Light Rail Molding – 1.5" Profile', quantity: 18, unit: 'lft', width: null, height: null, depth: null, unit_cost: 3.75, notes: 'Under-cabinet lighting mount' },
    ];

    const insertPayload = sampleItems.map(item => ({
      takeoff_id: takeoff.id,
      company_id: company.id,
      category: item.category,
      description: item.description,
      quantity: item.quantity,
      unit: item.unit,
      width: item.width,
      height: item.height,
      depth: item.depth,
      unit_cost: item.unit_cost,
      notes: item.notes,
      is_confirmed: true,
    }));

    const { data: items } = await supabase.from('takeoff_items').insert(insertPayload).select();
    const savedItems = items ?? [];
    setTakeoffs(ts => [takeoff, ...ts]);
    setSelectedTakeoff(takeoff);
    setTakeoffItems(savedItems);
    if (catalogMatchingEnabled) setCatalogMatches(matchItemsToCatalog(savedItems, awiCatalog, customLibrary));
    setExpandedDocs({});
    setItemDocuments({});
    setAiError('');
    setPendingFile(null);
    setLoadingSample(false);
  };

  const saveEditItem = async () => {
    if (!editingItem) return;
    await supabase.from('takeoff_items').update(editingItem).eq('id', editingItem.id);
    setTakeoffItems(items => items.map(i => i.id === editingItem.id ? editingItem : i));
    setEditingItem(null);
  };

  const addManualItem = async () => {
    if (!selectedTakeoff || !newItem.description) return;
    const { data } = await supabase.from('takeoff_items').insert({
      takeoff_id: selectedTakeoff.id,
      company_id: company!.id,
      category: newItem.category,
      description: newItem.description,
      quantity: parseFloat(newItem.quantity) || 1,
      unit: newItem.unit,
      width: parseFloat(newItem.width) || null,
      height: parseFloat(newItem.height) || null,
      depth: parseFloat(newItem.depth) || null,
      unit_cost: parseFloat(newItem.unit_cost) || 0,
      notes: newItem.notes,
      is_confirmed: true,
    }).select().single();
    if (data) {
      setTakeoffItems(items => [...items, data]);
      if (catalogMatchingEnabled) {
        const match = findBestMatch(data, awiCatalog, customLibrary);
        if (match) setCatalogMatches(m => ({ ...m, [data.id]: match }));
      }
      setShowAddItem(false);
      setNewItem({ category: 'base_cabinet', description: '', quantity: '1', unit: 'ea', width: '', height: '', depth: '', unit_cost: '', notes: '' });
    }
  };

  const buildBOM = async () => {
    if (!selectedTakeoff) return;
    setBomSuccess('');
    setBomError('');

    const itemsToUse = takeoffItems.filter(i => i.is_confirmed).length > 0
      ? takeoffItems.filter(i => i.is_confirmed)
      : takeoffItems;

    if (itemsToUse.length === 0) {
      setBomError('No items available to build BOM.');
      return;
    }

    const proj = projects.find(p => p.id === selectedTakeoff.project_id);
    if (!proj) {
      setBomError('Job not found.');
      return;
    }

    setBuildingBOM(true);

    if (itemsToUse.some(i => !i.is_confirmed)) {
      await Promise.all(itemsToUse.map(i => supabase.from('takeoff_items').update({ is_confirmed: true }).eq('id', i.id)));
      setTakeoffItems(items => items.map(i => ({ ...i, is_confirmed: true })));
    }

    const bomPayload = itemsToUse.map(item => ({
      company_id: company!.id,
      project_id: selectedTakeoff.project_id,
      takeoff_item_id: item.id,
      description: item.description,
      category: item.category,
      quantity: item.quantity,
      unit: item.unit,
      unit_cost: item.unit_cost,
      total_cost: item.quantity * item.unit_cost,
      status: 'pending',
      notes: item.notes,
    }));

    const { error } = await supabase.from('bom_items').insert(bomPayload);
    setBuildingBOM(false);

    if (error) {
      setBomError(`Failed to create BOM: ${error.message}`);
    } else {
      setBomSuccess(`BOM created with ${itemsToUse.length} items for "${proj.name}".`);
      setTimeout(() => setBomSuccess(''), 6000);
    }
  };

  const loadItemDocuments = async (itemId: string) => {
    if (itemDocuments[itemId]) return;
    const { data } = await supabase
      .from('takeoff_item_documents')
      .select('*')
      .eq('takeoff_item_id', itemId)
      .order('created_at', { ascending: false });
    setItemDocuments(d => ({ ...d, [itemId]: data ?? [] }));
  };

  const toggleDocs = async (itemId: string) => {
    const next = !expandedDocs[itemId];
    setExpandedDocs(d => ({ ...d, [itemId]: next }));
    if (next) await loadItemDocuments(itemId);
  };

  const handleDocFileSelect = (itemId: string) => {
    setUploadingDocFor(itemId);
    setDocNotes('');
    docFileRef.current?.click();
  };

  const handleDocFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !uploadingDocFor) return;

    const doc = {
      takeoff_item_id: uploadingDocFor,
      company_id: company!.id,
      file_name: file.name,
      file_url: '',
      file_type: file.type,
      notes: docNotes,
      uploaded_by: profile?.id ?? null,
    };

    const { data } = await supabase.from('takeoff_item_documents').insert(doc).select().single();
    if (data) {
      setItemDocuments(d => ({
        ...d,
        [uploadingDocFor]: [data, ...(d[uploadingDocFor] ?? [])],
      }));
    }

    e.target.value = '';
    setUploadingDocFor(null);
    setDocNotes('');
  };

  const deleteDocument = async (docId: string, itemId: string) => {
    await supabase.from('takeoff_item_documents').delete().eq('id', docId);
    setItemDocuments(d => ({
      ...d,
      [itemId]: (d[itemId] ?? []).filter(doc => doc.id !== docId),
    }));
  };

  const handleMatchSelected = async (itemId: string, match: CatalogMatch) => {
    await supabase.from('takeoff_items').update({ unit_cost: match.unit_cost }).eq('id', itemId);
    setTakeoffItems(items => items.map(i => i.id === itemId ? { ...i, unit_cost: match.unit_cost } : i));
    setCatalogMatches(m => ({ ...m, [itemId]: match }));
    setMatchPickerItem(null);
  };

  const handleMatchCleared = (itemId: string) => {
    setCatalogMatches(m => { const copy = { ...m }; delete copy[itemId]; return copy; });
    setMatchPickerItem(null);
  };

  const handlePickerAddedToLibrary = (newProduct: ProductLibraryItem) => {
    setCustomLibrary(prev => [...prev, newProduct]);
    setAddLibrarySuccess(`"${newProduct.name}" added to your custom library.`);
    setTimeout(() => setAddLibrarySuccess(''), 5000);
  };

  const docCountForItem = (itemId: string) => itemDocuments[itemId]?.length ?? null;

  const groupedItems = takeoffItems.reduce((acc, item) => {
    const cat = item.category;
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(item);
    return acc;
  }, {} as Record<string, TakeoffItem[]>);

  const totalCost = takeoffItems.reduce((s, i) => s + i.quantity * i.unit_cost, 0);
  const confirmedCount = takeoffItems.filter(i => i.is_confirmed).length;
  const matchedCount = Object.keys(catalogMatches).length;

  return (
    <Layout>
      <Header
        title="AI Takeoff"
        subtitle="Upload blueprints for intelligent cabinet & hardware takeoffs"
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={loadSampleTakeoff}
              disabled={loadingSample}
              className="flex items-center gap-2 border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-sm font-medium px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
            >
              <Sparkles size={15} className="text-amber-500" />
              {loadingSample ? 'Loading...' : 'Load Sample Takeoff'}
            </button>
            <button onClick={() => setShowNewTakeoff(true)} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
              <Plus size={16} /> New Takeoff
            </button>
          </div>
        }
      />

      <input
        ref={docFileRef}
        type="file"
        accept=".pdf,.png,.jpg,.jpeg,.dwg,.dxf,.doc,.docx,.xlsx,.csv"
        className="hidden"
        onChange={handleDocFileChange}
      />

      <div className="flex-1 flex overflow-hidden">
        <div className="w-72 border-r border-gray-200 bg-white flex flex-col flex-shrink-0">
          <div className="px-4 py-3 border-b border-gray-100">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Takeoffs</p>
          </div>
          <div className="flex-1 overflow-y-auto">
            {takeoffs.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <Scan size={24} className="text-gray-300 mx-auto mb-2" />
                <p className="text-xs text-gray-400">No takeoffs yet</p>
              </div>
            ) : (
              takeoffs.map(t => (
                <div
                  key={t.id}
                  className={`group relative border-b border-gray-50 transition-colors ${selectedTakeoff?.id === t.id ? 'bg-blue-50 border-l-2 border-l-blue-500' : 'hover:bg-gray-50'}`}
                >
                  {deletingTakeoffId === t.id ? (
                    <div className="px-4 py-3">
                      <p className="text-xs text-gray-700 font-medium mb-2">Delete "{t.name}"?</p>
                      <div className="flex gap-2">
                        <button
                          onClick={() => deleteTakeoff(t.id)}
                          className="flex-1 text-xs bg-red-600 text-white rounded-md py-1 hover:bg-red-700 transition-colors"
                        >
                          Delete
                        </button>
                        <button
                          onClick={() => setDeletingTakeoffId(null)}
                          className="flex-1 text-xs border border-gray-200 text-gray-600 rounded-md py-1 hover:bg-gray-100 transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => selectTakeoff(t)}
                      className="w-full text-left px-4 py-3"
                    >
                      <p className="text-sm font-medium text-gray-900 truncate pr-6">{t.name}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`text-xs px-1.5 py-0.5 rounded ${
                          t.status === 'complete' ? 'bg-emerald-100 text-emerald-700' :
                          t.status === 'processing' ? 'bg-amber-100 text-amber-700' :
                          'bg-gray-100 text-gray-600'
                        }`}>{t.status}</span>
                        {t.ai_confidence > 0 && <span className="text-xs text-gray-400">{t.ai_confidence}%</span>}
                      </div>
                    </button>
                  )}
                  {deletingTakeoffId !== t.id && (
                    <button
                      onClick={e => { e.stopPropagation(); setDeletingTakeoffId(t.id); }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-md opacity-0 group-hover:opacity-100 transition-all"
                      title="Delete takeoff"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {!selectedTakeoff ? (
            <div className="flex flex-col items-center justify-center h-full text-center px-8">
              <div
                onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={e => { e.preventDefault(); setDragOver(false); }}
                onClick={() => setShowNewTakeoff(true)}
                className={`border-2 border-dashed rounded-2xl p-12 cursor-pointer transition-all max-w-md w-full ${
                  dragOver ? 'border-blue-400 bg-blue-50' : 'border-gray-200 hover:border-blue-300 hover:bg-blue-50/50'
                }`}
              >
                <Upload size={40} className="text-gray-300 mx-auto mb-4" />
                <p className="text-gray-700 font-semibold text-lg">Upload Blueprint</p>
                <p className="text-gray-400 text-sm mt-2">Click to create a new takeoff or select one from the list</p>
                <p className="text-gray-300 text-xs mt-3">Supports PDF, PNG, JPG, DWG, DXF</p>
              </div>
            </div>
          ) : (
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">{selectedTakeoff.name}</h2>
                  <div className="flex items-center gap-3 mt-1">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      selectedTakeoff.status === 'complete' ? 'bg-emerald-100 text-emerald-700' :
                      selectedTakeoff.status === 'processing' ? 'bg-amber-100 text-amber-700' :
                      'bg-gray-100 text-gray-600'
                    }`}>{selectedTakeoff.status}</span>
                    {selectedTakeoff.ai_confidence > 0 && (
                      <span className="text-xs text-gray-500">AI Confidence: {selectedTakeoff.ai_confidence}%</span>
                    )}
                    {selectedTakeoff.file_name && (
                      <span className="text-xs text-gray-400">{selectedTakeoff.file_name}</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {selectedTakeoff.status === 'pending' && (
                    <button
                      onClick={runAIAnalysis}
                      disabled={processing}
                      className="flex items-center gap-2 bg-blue-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-60"
                    >
                      <Scan size={15} />
                      {processing ? 'Analyzing...' : 'Run AI Analysis'}
                    </button>
                  )}
                  {selectedTakeoff.status === 'complete' && takeoffItems.length > 0 && (
                    <>
                      {confirmedCount < takeoffItems.length && (
                        <button onClick={confirmAll} className="flex items-center gap-2 border border-gray-200 text-gray-700 text-sm px-3 py-1.5 rounded-lg hover:bg-gray-50">
                          <CheckCircle size={14} /> Confirm All
                        </button>
                      )}
                      <button onClick={() => setShowAddItem(true)} className="flex items-center gap-2 border border-gray-200 text-gray-700 text-sm px-3 py-1.5 rounded-lg hover:bg-gray-50">
                        <Plus size={14} /> Add Item
                      </button>
                      <button
                        onClick={buildBOM}
                        disabled={buildingBOM}
                        className="flex items-center gap-2 bg-emerald-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-emerald-700 disabled:opacity-60"
                      >
                        <CheckCircle size={15} />
                        {buildingBOM ? 'Building...' : `Build BOM${confirmedCount > 0 ? ` (${confirmedCount})` : ''}`}
                      </button>
                    </>
                  )}
                </div>
              </div>

              {bomSuccess && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm rounded-xl px-4 py-3 mb-4 flex items-center justify-between">
                  <span>{bomSuccess}</span>
                  <button onClick={() => setBomSuccess('')} className="text-emerald-500 hover:text-emerald-700 ml-3"><X size={14} /></button>
                </div>
              )}
              {addLibrarySuccess && (
                <div className="bg-blue-50 border border-blue-200 text-blue-800 text-sm rounded-xl px-4 py-3 mb-4 flex items-center justify-between">
                  <BookMarked size={14} className="mr-2 flex-shrink-0" />
                  <span className="flex-1">{addLibrarySuccess}</span>
                  <button onClick={() => setAddLibrarySuccess('')} className="text-blue-400 hover:text-blue-600 ml-3"><X size={14} /></button>
                </div>
              )}
              {(bomError || aiError) && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-3 mb-4 flex items-center justify-between">
                  <span>{bomError || aiError}</span>
                  <button onClick={() => { setBomError(''); setAiError(''); }} className="text-red-400 hover:text-red-600 ml-3"><X size={14} /></button>
                </div>
              )}

              {processing && (
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-6 mb-6 text-center">
                  <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto mb-3"></div>
                  <p className="text-blue-700 font-semibold">AI is analyzing your blueprint...</p>
                  <p className="text-blue-500 text-sm mt-1">Detecting cabinets, doors, hardware, countertops, and moldings</p>
                  <p className="text-blue-400 text-xs mt-2">This may take 15–30 seconds</p>
                </div>
              )}

              {selectedTakeoff.status === 'complete' && takeoffItems.length > 0 && (
                <div className="mb-4 grid grid-cols-5 gap-3">
                  <div className="bg-white rounded-lg border border-gray-200 p-3 text-center">
                    <p className="text-2xl font-bold text-gray-900">{takeoffItems.length}</p>
                    <p className="text-xs text-gray-500">Total Items</p>
                  </div>
                  <div className="bg-white rounded-lg border border-gray-200 p-3 text-center">
                    <p className="text-2xl font-bold text-emerald-600">{confirmedCount}</p>
                    <p className="text-xs text-gray-500">Confirmed</p>
                  </div>
                  <div className="bg-white rounded-lg border border-gray-200 p-3 text-center">
                    <p className="text-2xl font-bold text-gray-900">{Object.keys(groupedItems).length}</p>
                    <p className="text-xs text-gray-500">Categories</p>
                  </div>
                  <div className="bg-white rounded-lg border border-gray-200 p-3 text-center">
                    <p className="text-2xl font-bold text-blue-600">{matchedCount}</p>
                    <p className="text-xs text-gray-500">Catalog Matches</p>
                  </div>
                  <div className="bg-white rounded-lg border border-gray-200 p-3 text-center">
                    <p className="text-2xl font-bold text-blue-600">
                      ${totalCost.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                    </p>
                    <p className="text-xs text-gray-500">Est. Material Cost</p>
                  </div>
                </div>
              )}

              {selectedTakeoff.status === 'complete' && takeoffItems.length > 0 && (
                <div className="space-y-4">
                  {Object.entries(groupedItems).map(([category, items]) => {
                    const catLabel = CATEGORIES.find(c => c.value === category)?.label ?? category;
                    return (
                      <div key={category} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                        <div className="px-4 py-3 bg-gray-50 border-b border-gray-200 flex items-center gap-2">
                          <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${CATEGORY_COLORS[category] ?? 'bg-gray-100 text-gray-700'}`}>
                            {catLabel}
                          </span>
                          <span className="text-xs text-gray-400">{items.length} item{items.length !== 1 ? 's' : ''}</span>
                        </div>
                        <table className="w-full text-sm">
                          <thead className="bg-gray-50/50">
                            <tr>
                              <th className="text-left px-4 py-2 text-xs font-semibold text-gray-500">Description</th>
                              <th className="text-right px-3 py-2 text-xs font-semibold text-gray-500">Qty</th>
                              <th className="text-left px-3 py-2 text-xs font-semibold text-gray-500">Dimensions</th>
                              <th className="text-right px-3 py-2 text-xs font-semibold text-gray-500">Unit Cost</th>
                              <th className="text-right px-3 py-2 text-xs font-semibold text-gray-500">Total</th>
                              <th className="text-left px-3 py-2 text-xs font-semibold text-gray-500">Catalog</th>
                              <th className="text-center px-3 py-2 text-xs font-semibold text-gray-500">Docs</th>
                              <th className="text-center px-3 py-2 text-xs font-semibold text-gray-500">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-50">
                            {items.map(item => {
                              const match = catalogMatches[item.id];
                              return (
                                <>
                                  <tr key={item.id} className={`hover:bg-gray-50 ${item.is_confirmed ? 'bg-emerald-50/30' : ''}`}>
                                    <td className="px-4 py-2.5">
                                      <p className="text-gray-800 font-medium">{item.description}</p>
                                      {item.notes && <p className="text-xs text-gray-400 mt-0.5">{item.notes}</p>}
                                    </td>
                                    <td className="px-3 py-2.5 text-right font-medium text-gray-900">{item.quantity} <span className="text-xs text-gray-400">{item.unit}</span></td>
                                    <td className="px-3 py-2.5 text-xs text-gray-500">
                                      {item.width || item.height || item.depth
                                        ? [item.width && `W:${item.width}"`, item.height && `H:${item.height}"`, item.depth && `D:${item.depth}"`].filter(Boolean).join(' × ')
                                        : '—'}
                                    </td>
                                    <td className="px-3 py-2.5 text-right text-gray-700">${item.unit_cost.toFixed(2)}</td>
                                    <td className="px-3 py-2.5 text-right font-semibold text-gray-900">${(item.quantity * item.unit_cost).toFixed(2)}</td>
                                    <td className="px-3 py-2.5">
                                      {match ? (
                                        <button
                                          onClick={() => setMatchPickerItem(item)}
                                          className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium max-w-[160px] transition-colors group ${
                                            match.type === 'awi'
                                              ? 'bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100'
                                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                          }`}
                                          title="Click to change catalog match"
                                        >
                                          <Tag size={10} className="flex-shrink-0" />
                                          <span className="truncate">{match.name}</span>
                                          <ChevronDown size={10} className="flex-shrink-0 opacity-50 group-hover:opacity-100" />
                                        </button>
                                      ) : (
                                        <button
                                          onClick={() => setMatchPickerItem(item)}
                                          className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-lg border border-dashed border-gray-300 text-gray-500 hover:border-blue-400 hover:text-blue-600 hover:bg-blue-50 transition-colors whitespace-nowrap"
                                          title="No catalog match — click to search or add to library"
                                        >
                                          <BookMarked size={11} />
                                          Add to Library
                                        </button>
                                      )}
                                    </td>
                                    <td className="px-3 py-2.5 text-center">
                                      <button
                                        onClick={() => toggleDocs(item.id)}
                                        title="Attachments"
                                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium transition-colors ${
                                          expandedDocs[item.id]
                                            ? 'bg-blue-100 text-blue-700'
                                            : 'text-gray-400 hover:text-blue-600 hover:bg-blue-50'
                                        }`}
                                      >
                                        <Paperclip size={13} />
                                        {docCountForItem(item.id) !== null && docCountForItem(item.id)! > 0 && (
                                          <span>{docCountForItem(item.id)}</span>
                                        )}
                                      </button>
                                    </td>
                                    <td className="px-3 py-2.5 text-center">
                                      <div className="flex items-center justify-center gap-1">
                                        {!item.is_confirmed && (
                                          <button onClick={() => confirmItem(item)} title="Confirm item" className="p-1 text-emerald-500 hover:bg-emerald-50 rounded transition-colors">
                                            <CheckCircle size={14} />
                                          </button>
                                        )}
                                        {item.is_confirmed && (
                                          <span className="p-1 text-emerald-400"><CheckCircle size={14} /></span>
                                        )}
                                        <button onClick={() => setEditingItem({ ...item })} title="Edit" className="p-1 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded transition-colors">
                                          <Edit3 size={14} />
                                        </button>
                                        <button onClick={() => deleteItem(item.id)} title="Delete" className="p-1 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors">
                                          <Trash2 size={14} />
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                  {expandedDocs[item.id] && (
                                    <tr key={`${item.id}-docs`} className="bg-gray-50/70">
                                      <td colSpan={8} className="px-6 py-3">
                                        <div className="flex items-start gap-4">
                                          <div className="flex-1">
                                            <p className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">Attachments</p>
                                            {(itemDocuments[item.id] ?? []).length === 0 ? (
                                              <p className="text-xs text-gray-400">No attachments yet</p>
                                            ) : (
                                              <div className="space-y-1.5">
                                                {(itemDocuments[item.id] ?? []).map(doc => (
                                                  <div key={doc.id} className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg px-3 py-2 group">
                                                    {fileIcon(doc.file_type)}
                                                    <span className="text-xs text-gray-700 font-medium flex-1 truncate">{doc.file_name}</span>
                                                    {doc.notes && <span className="text-xs text-gray-400 truncate max-w-xs">{doc.notes}</span>}
                                                    <span className="text-xs text-gray-300">{new Date(doc.created_at).toLocaleDateString()}</span>
                                                    <button
                                                      onClick={() => deleteDocument(doc.id, item.id)}
                                                      className="opacity-0 group-hover:opacity-100 p-0.5 text-gray-400 hover:text-red-500 transition-all rounded"
                                                    >
                                                      <X size={12} />
                                                    </button>
                                                  </div>
                                                ))}
                                              </div>
                                            )}
                                          </div>
                                          <button
                                            onClick={() => handleDocFileSelect(item.id)}
                                            className="flex items-center gap-1.5 text-xs bg-white border border-gray-200 text-gray-600 px-3 py-1.5 rounded-lg hover:bg-blue-50 hover:border-blue-200 hover:text-blue-600 transition-colors flex-shrink-0"
                                          >
                                            <Upload size={12} /> Attach File
                                          </button>
                                        </div>
                                      </td>
                                    </tr>
                                  )}
                                </>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    );
                  })}
                </div>
              )}

              {selectedTakeoff.status === 'pending' && !processing && (
                <div className="bg-white rounded-xl border-2 border-dashed border-gray-200 p-12 text-center">
                  <Scan size={36} className="text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-600 font-medium">Ready for AI Analysis</p>
                  {pendingFile ? (
                    <p className="text-emerald-600 text-sm mt-1">Blueprint loaded: <span className="font-medium">{pendingFile.name}</span></p>
                  ) : (
                    <p className="text-amber-500 text-sm mt-1">No blueprint file attached. Create a new takeoff and upload an image or PDF.</p>
                  )}
                  <p className="text-gray-400 text-xs mt-2">Click "Run AI Analysis" to detect cabinets, hardware, and measurements</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <Modal open={showNewTakeoff} onClose={() => setShowNewTakeoff(false)} title="New Takeoff" size="md">
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Job *</label>
            <select
              value={newTakeoff.projectId}
              onChange={e => setNewTakeoff(t => ({ ...t, projectId: e.target.value }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select a job...</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Takeoff Name *</label>
            <input
              type="text"
              value={newTakeoff.name}
              onChange={e => setNewTakeoff(t => ({ ...t, name: e.target.value }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g., Kitchen Plan View"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Blueprint File</label>
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.dwg,.dxf"
              onChange={e => setNewTakeoff(t => ({ ...t, file: e.target.files?.[0] ?? null }))}
              className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-blue-50 file:text-blue-700 file:font-medium hover:file:bg-blue-100"
            />
            <p className="text-xs text-gray-400 mt-1">PDF, PNG, JPG, DWG, DXF • The AI will analyze your uploaded drawing</p>
          </div>
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-3">
            <div className="flex items-start gap-2">
              <Scan size={14} className="text-blue-500 mt-0.5 flex-shrink-0" />
              <p className="text-xs text-blue-700">
                The AI will analyze your uploaded blueprint and extract cabinets, hardware, countertops, and moldings. Supports JPG, PNG, and PDF files up to 20MB.
              </p>
            </div>
          </div>
          <div className="flex items-center justify-between border border-gray-200 rounded-xl px-4 py-3 bg-gray-50">
            <div>
              <p className="text-sm font-medium text-gray-900">Catalog Matching</p>
              <p className="text-xs text-gray-500 mt-0.5">Cross-reference items against the AWI Standard Library and your Product Library</p>
            </div>
            <button
              type="button"
              onClick={() => setCatalogMatchingEnabled(v => !v)}
              className={`relative flex-shrink-0 w-11 h-6 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${catalogMatchingEnabled ? 'bg-blue-600' : 'bg-gray-300'}`}
              role="switch"
              aria-checked={catalogMatchingEnabled}
            >
              <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${catalogMatchingEnabled ? 'translate-x-5' : 'translate-x-0'}`} />
            </button>
          </div>
          <div className="flex justify-end gap-3">
            <button onClick={() => setShowNewTakeoff(false)} className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">Cancel</button>
            <button
              onClick={createTakeoff}
              disabled={!newTakeoff.projectId || !newTakeoff.name}
              className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              Create Takeoff
            </button>
          </div>
        </div>
      </Modal>

      <Modal open={showAddItem} onClose={() => setShowAddItem(false)} title="Add Item" size="md">
        <div className="p-6 space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <select value={newItem.category} onChange={e => setNewItem(i => ({ ...i, category: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description *</label>
            <input type="text" value={newItem.description} onChange={e => setNewItem(i => ({ ...i, description: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Quantity</label>
              <input type="number" value={newItem.quantity} onChange={e => setNewItem(i => ({ ...i, quantity: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Unit</label>
              <input type="text" value={newItem.unit} onChange={e => setNewItem(i => ({ ...i, unit: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {['width', 'height', 'depth'].map(dim => (
              <div key={dim}>
                <label className="block text-sm font-medium text-gray-700 mb-1 capitalize">{dim} (in)</label>
                <input type="number" value={newItem[dim as keyof typeof newItem]} onChange={e => setNewItem(i => ({ ...i, [dim]: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            ))}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Unit Cost ($)</label>
            <input type="number" value={newItem.unit_cost} onChange={e => setNewItem(i => ({ ...i, unit_cost: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <input type="text" value={newItem.notes} onChange={e => setNewItem(i => ({ ...i, notes: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setShowAddItem(false)} className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">Cancel</button>
            <button onClick={addManualItem} disabled={!newItem.description} className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">Add Item</button>
          </div>
        </div>
      </Modal>

      <Modal open={!!editingItem} onClose={() => setEditingItem(null)} title="Edit Item" size="md">
        {editingItem && (
          <div className="p-6 space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
              <select value={editingItem.category} onChange={e => setEditingItem(i => i ? { ...i, category: e.target.value } : i)} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <input type="text" value={editingItem.description} onChange={e => setEditingItem(i => i ? { ...i, description: e.target.value } : i)} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Quantity</label>
                <input type="number" value={editingItem.quantity} onChange={e => setEditingItem(i => i ? { ...i, quantity: parseFloat(e.target.value) || 0 } : i)} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Unit Cost ($)</label>
                <input type="number" value={editingItem.unit_cost} onChange={e => setEditingItem(i => i ? { ...i, unit_cost: parseFloat(e.target.value) || 0 } : i)} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setEditingItem(null)} className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">Cancel</button>
              <button onClick={saveEditItem} className="flex items-center gap-1.5 px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                <Save size={14} /> Save Changes
              </button>
            </div>
          </div>
        )}
      </Modal>

      <CatalogMatchPicker
        open={!!matchPickerItem}
        takeoffItem={matchPickerItem}
        currentMatch={matchPickerItem ? (catalogMatches[matchPickerItem.id] ?? null) : null}
        awiCatalog={awiCatalog}
        customLibrary={customLibrary}
        onClose={() => setMatchPickerItem(null)}
        onMatchSelected={handleMatchSelected}
        onMatchCleared={handleMatchCleared}
        onAddedToLibrary={handlePickerAddedToLibrary}
      />
    </Layout>
  );
}
