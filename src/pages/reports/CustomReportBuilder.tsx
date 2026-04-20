import { useState } from 'react';
import { Plus, Trash2, GripVertical, ChevronDown, ChevronUp, Check, ArrowUpDown } from 'lucide-react';
import {
  AVAILABLE_TABLES,
  OPERATOR_LABELS,
  getTableDef,
  type CustomReportConfig,
  type ReportFilter,
  type ReportSort,
  type FilterOperator,
} from './customReportTypes';

interface Props {
  config: CustomReportConfig;
  onChange: (config: CustomReportConfig) => void;
}

const MODULE_COLORS: Record<string, string> = {
  Projects: 'bg-blue-100 text-blue-700',
  Accounting: 'bg-green-100 text-green-700',
  Purchasing: 'bg-amber-100 text-amber-700',
  'Shop Floor': 'bg-orange-100 text-orange-700',
  CRM: 'bg-teal-100 text-teal-700',
  Library: 'bg-slate-100 text-slate-700',
};

const NUMERIC_OPERATORS: FilterOperator[] = ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'is_null', 'is_not_null'];
const TEXT_OPERATORS: FilterOperator[] = ['eq', 'neq', 'ilike', 'like', 'is_null', 'is_not_null'];
const DATE_OPERATORS: FilterOperator[] = ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'is_null', 'is_not_null'];
const BOOL_OPERATORS: FilterOperator[] = ['eq', 'is_null', 'is_not_null'];

function getOperatorsForType(type: string): FilterOperator[] {
  if (type === 'number' || type === 'currency') return NUMERIC_OPERATORS;
  if (type === 'date' || type === 'datetime') return DATE_OPERATORS;
  if (type === 'boolean') return BOOL_OPERATORS;
  return TEXT_OPERATORS;
}

export function CustomReportBuilder({ config, onChange }: Props) {
  const [columnsOpen, setColumnsOpen] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [sortsOpen, setSortsOpen] = useState(true);

  const tableDef = getTableDef(config.tableId);

  const setTable = (tableId: string) => {
    const def = AVAILABLE_TABLES.find(t => t.id === tableId);
    if (!def) return;
    onChange({
      tableId,
      selectedColumns: def.columns.slice(0, 5).map(c => c.key),
      filters: [],
      sorts: [],
    });
  };

  const toggleColumn = (key: string) => {
    const cols = config.selectedColumns.includes(key)
      ? config.selectedColumns.filter(c => c !== key)
      : [...config.selectedColumns, key];
    onChange({ ...config, selectedColumns: cols });
  };

  const addFilter = () => {
    if (!tableDef) return;
    const col = tableDef.columns.find(c => c.filterable);
    if (!col) return;
    const filter: ReportFilter = { column: col.key, operator: 'eq', value: '' };
    onChange({ ...config, filters: [...config.filters, filter] });
  };

  const updateFilter = (i: number, patch: Partial<ReportFilter>) => {
    const filters = config.filters.map((f, idx) => idx === i ? { ...f, ...patch } : f);
    onChange({ ...config, filters });
  };

  const removeFilter = (i: number) => {
    onChange({ ...config, filters: config.filters.filter((_, idx) => idx !== i) });
  };

  const addSort = () => {
    if (!tableDef) return;
    const col = tableDef.columns.find(c => c.sortable);
    if (!col) return;
    const sort: ReportSort = { column: col.key, direction: 'asc' };
    onChange({ ...config, sorts: [...config.sorts, sort] });
  };

  const updateSort = (i: number, patch: Partial<ReportSort>) => {
    const sorts = config.sorts.map((s, idx) => idx === i ? { ...s, ...patch } : s);
    onChange({ ...config, sorts });
  };

  const removeSort = (i: number) => {
    onChange({ ...config, sorts: config.sorts.filter((_, idx) => idx !== i) });
  };

  const grouped = AVAILABLE_TABLES.reduce<Record<string, typeof AVAILABLE_TABLES>>((acc, t) => {
    (acc[t.module] = acc[t.module] || []).push(t);
    return acc;
  }, {});

  return (
    <div className="space-y-5">
      {/* Table Selector */}
      <div>
        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
          Data Source
        </label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {Object.entries(grouped).map(([module, tables]) => (
            <div key={module} className="space-y-1.5">
              <div className={`text-[10px] font-semibold px-2 py-0.5 rounded-full w-fit ${MODULE_COLORS[module] ?? 'bg-gray-100 text-gray-600'}`}>
                {module}
              </div>
              {tables.map(t => (
                <button
                  key={t.id}
                  onClick={() => setTable(t.id)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm border transition-all ${
                    config.tableId === t.id
                      ? 'border-blue-500 bg-blue-50 text-blue-700 font-medium'
                      : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>

      {tableDef && (
        <>
          {/* Column Selector */}
          <div className="border border-gray-200 rounded-xl overflow-hidden">
            <button
              onClick={() => setColumnsOpen(o => !o)}
              className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors"
            >
              <span className="text-sm font-semibold text-gray-700">
                Columns
                <span className="ml-2 text-xs font-normal text-gray-400">
                  {config.selectedColumns.length} of {tableDef.columns.length} selected
                </span>
              </span>
              {columnsOpen ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
            </button>
            {columnsOpen && (
              <div className="p-4 grid grid-cols-2 sm:grid-cols-3 gap-2">
                {tableDef.columns.map(col => {
                  const selected = config.selectedColumns.includes(col.key);
                  return (
                    <button
                      key={col.key}
                      onClick={() => toggleColumn(col.key)}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm border transition-all text-left ${
                        selected
                          ? 'border-blue-400 bg-blue-50 text-blue-700'
                          : 'border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      <span className={`w-4 h-4 rounded flex items-center justify-center flex-shrink-0 ${selected ? 'bg-blue-500' : 'border border-gray-300'}`}>
                        {selected && <Check size={10} className="text-white" />}
                      </span>
                      <span className="truncate">{col.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Filters */}
          <div className="border border-gray-200 rounded-xl overflow-hidden">
            <button
              onClick={() => setFiltersOpen(o => !o)}
              className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors"
            >
              <span className="text-sm font-semibold text-gray-700">
                Filters
                <span className="ml-2 text-xs font-normal text-gray-400">
                  {config.filters.length} active
                </span>
              </span>
              {filtersOpen ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
            </button>
            {filtersOpen && (
              <div className="p-4 space-y-3">
                {config.filters.map((filter, i) => {
                  const colDef = tableDef.columns.find(c => c.key === filter.column);
                  const operators = getOperatorsForType(colDef?.type ?? 'text');
                  const noValue = filter.operator === 'is_null' || filter.operator === 'is_not_null';
                  return (
                    <div key={i} className="flex items-center gap-2 flex-wrap">
                      <GripVertical size={14} className="text-gray-300 flex-shrink-0" />
                      <select
                        value={filter.column}
                        onChange={e => updateFilter(i, { column: e.target.value, operator: 'eq', value: '' })}
                        className="border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 flex-1 min-w-[120px]"
                      >
                        {tableDef.columns.filter(c => c.filterable).map(c => (
                          <option key={c.key} value={c.key}>{c.label}</option>
                        ))}
                      </select>
                      <select
                        value={filter.operator}
                        onChange={e => updateFilter(i, { operator: e.target.value as FilterOperator })}
                        className="border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 flex-1 min-w-[130px]"
                      >
                        {operators.map(op => (
                          <option key={op} value={op}>{OPERATOR_LABELS[op]}</option>
                        ))}
                      </select>
                      {!noValue && (
                        <input
                          type={colDef?.type === 'date' ? 'date' : colDef?.type === 'datetime' ? 'datetime-local' : colDef?.type === 'number' || colDef?.type === 'currency' ? 'number' : 'text'}
                          value={filter.value}
                          onChange={e => updateFilter(i, { value: e.target.value })}
                          placeholder="Value..."
                          className="border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 flex-1 min-w-[100px]"
                        />
                      )}
                      <button onClick={() => removeFilter(i)} className="p-1.5 text-gray-400 hover:text-red-500 transition-colors flex-shrink-0">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  );
                })}
                <button
                  onClick={addFilter}
                  className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 font-medium transition-colors"
                >
                  <Plus size={15} /> Add Filter
                </button>
              </div>
            )}
          </div>

          {/* Sort */}
          <div className="border border-gray-200 rounded-xl overflow-hidden">
            <button
              onClick={() => setSortsOpen(o => !o)}
              className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors"
            >
              <span className="text-sm font-semibold text-gray-700">
                Sort Order
                <span className="ml-2 text-xs font-normal text-gray-400">
                  {config.sorts.length} active
                </span>
              </span>
              {sortsOpen ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
            </button>
            {sortsOpen && (
              <div className="p-4 space-y-3">
                {config.sorts.map((sort, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <ArrowUpDown size={14} className="text-gray-300 flex-shrink-0" />
                    <select
                      value={sort.column}
                      onChange={e => updateSort(i, { column: e.target.value })}
                      className="border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 flex-1"
                    >
                      {tableDef.columns.filter(c => c.sortable).map(c => (
                        <option key={c.key} value={c.key}>{c.label}</option>
                      ))}
                    </select>
                    <select
                      value={sort.direction}
                      onChange={e => updateSort(i, { direction: e.target.value as 'asc' | 'desc' })}
                      className="border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-28"
                    >
                      <option value="asc">A → Z / Low → High</option>
                      <option value="desc">Z → A / High → Low</option>
                    </select>
                    <button onClick={() => removeSort(i)} className="p-1.5 text-gray-400 hover:text-red-500 transition-colors">
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
                <button
                  onClick={addSort}
                  className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 font-medium transition-colors"
                >
                  <Plus size={15} /> Add Sort
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
