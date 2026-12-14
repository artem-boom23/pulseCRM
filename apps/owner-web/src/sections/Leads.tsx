import { useEffect, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { Lead, LeadSource, LeadStage, leadsApi } from '../api/leads.api';
import { staffApi } from '../api/staff.api';
import './leads.css';

const STAGES: { key: LeadStage; label: string; color: string }[] = [
  { key: 'NEW',           label: 'Неразобранные',         color: '#a78bfa' },
  { key: 'NO_RESPONSE',   label: 'Нет ответа',            color: '#94a3b8' },
  { key: 'FIRST_CONTACT', label: 'Первичный контакт',     color: '#60a5fa' },
  { key: 'TRIAL',         label: 'Пробная тренировка',    color: '#fb923c' },
  { key: 'CONVERTED',     label: 'Успешно реализованные', color: '#4ade80' },
  { key: 'DECLINED',      label: 'Отказался',             color: '#f87171' },
];

const SOURCE_LABELS: Record<LeadSource, string> = {
  APP:       'Приложение',
  WHATSAPP:  'WhatsApp',
  TELEGRAM:  'Telegram',
  INSTAGRAM: 'Instagram',
  VK:        'ВКонтакте',
  PHONE:     'Телефон',
  WALK_IN:   'С улицы',
  OTHER:     'Другое',
};

const SOURCE_ICONS: Record<LeadSource, string> = {
  APP:       '📱',
  WHATSAPP:  '💬',
  TELEGRAM:  '✈️',
  INSTAGRAM: '📸',
  VK:        '🔵',
  PHONE:     '📞',
  WALK_IN:   '🚶',
  OTHER:     '🔗',
};

function fmtDate(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const diff = Math.floor((now.getTime() - d.getTime()) / 86400000);
  if (diff === 0) return 'Сегодня, ' + d.toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' });
  if (diff === 1) return 'Вчера, '   + d.toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' });
  return d.toLocaleDateString('ru', { day: 'numeric', month: 'short' }) + ', ' +
    d.toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' });
}

interface StaffMember { id: string; fullName: string; role: string; isActive: boolean }

/* ── Excel export ─────────────────────────────────────────────────── */
function exportToExcel(leads: Lead[]) {
  const rows = leads.map(l => ({
    'Имя':       l.name,
    'Телефон':   l.phone  ?? '',
    'Email':     l.email  ?? '',
    'Источник':  SOURCE_LABELS[l.source],
    'Этап':      STAGES.find(s => s.key === l.stage)?.label ?? l.stage,
    'Менеджер':  l.manager?.fullName ?? '',
    'Примечания': l.notes ?? '',
    'Дата':      new Date(l.createdAt).toLocaleDateString('ru'),
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = [20, 18, 22, 14, 22, 20, 30, 12].map(w => ({ wch: w }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Заявки');
  XLSX.writeFile(wb, `pulse_leads_${new Date().toISOString().slice(0,10)}.xlsx`);
}

/* ── Analytics panel ──────────────────────────────────────────────── */
function Analytics({ leads, onClose }: { leads: Lead[]; onClose: () => void }) {
  const total     = leads.length;
  const converted = leads.filter(l => l.stage === 'CONVERTED').length;
  const declined  = leads.filter(l => l.stage === 'DECLINED').length;
  const active    = leads.filter(l => !['CONVERTED','DECLINED'].includes(l.stage)).length;
  const conv_pct  = total ? Math.round(converted / total * 100) : 0;

  // By source
  const bySource = (Object.keys(SOURCE_LABELS) as LeadSource[]).map(src => ({
    src,
    label: SOURCE_LABELS[src],
    icon:  SOURCE_ICONS[src],
    count: leads.filter(l => l.source === src).length,
  })).filter(x => x.count > 0).sort((a, b) => b.count - a.count);

  // Funnel
  const funnel = STAGES.map(s => ({
    ...s,
    count: leads.filter(l => l.stage === s.key).length,
  }));
  const maxFunnel = Math.max(...funnel.map(f => f.count), 1);

  // By manager
  const managerMap: Record<string, { name: string; total: number; converted: number }> = {};
  leads.forEach(l => {
    const key  = l.manager?.id ?? '__none__';
    const name = l.manager?.fullName ?? 'Без менеджера';
    if (!managerMap[key]) managerMap[key] = { name, total: 0, converted: 0 };
    managerMap[key].total++;
    if (l.stage === 'CONVERTED') managerMap[key].converted++;
  });
  const byManager = Object.values(managerMap).sort((a, b) => b.total - a.total);

  return (
    <div className="lk-overlay" onClick={onClose}>
      <div className="lk-analytics" onClick={e => e.stopPropagation()}>
        <div className="lk-modal-header">
          <h3>Аналитика заявок</h3>
          <button className="lk-modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="lk-analytics-body">
          {/* KPI row */}
          <div className="lk-kpi-row">
            <div className="lk-kpi-card">
              <div className="lk-kpi-val">{total}</div>
              <div className="lk-kpi-label">Всего заявок</div>
            </div>
            <div className="lk-kpi-card lk-kpi-green">
              <div className="lk-kpi-val">{converted}</div>
              <div className="lk-kpi-label">Конвертировано</div>
            </div>
            <div className="lk-kpi-card lk-kpi-blue">
              <div className="lk-kpi-val">{active}</div>
              <div className="lk-kpi-label">В работе</div>
            </div>
            <div className="lk-kpi-card lk-kpi-red">
              <div className="lk-kpi-val">{declined}</div>
              <div className="lk-kpi-label">Отказались</div>
            </div>
            <div className="lk-kpi-card lk-kpi-lime">
              <div className="lk-kpi-val">{conv_pct}%</div>
              <div className="lk-kpi-label">Конверсия</div>
            </div>
          </div>

          <div className="lk-analytics-cols">
            {/* Funnel */}
            <div className="lk-an-block">
              <div className="lk-an-title">Воронка продаж</div>
              <div className="lk-funnel">
                {funnel.map(f => (
                  <div key={f.key} className="lk-funnel-row">
                    <div className="lk-funnel-label">{f.label}</div>
                    <div className="lk-funnel-bar-wrap">
                      <div
                        className="lk-funnel-bar"
                        style={{
                          width: `${Math.round(f.count / maxFunnel * 100)}%`,
                          background: f.color,
                        }}
                      />
                    </div>
                    <div className="lk-funnel-count">{f.count}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Sources */}
            <div className="lk-an-block">
              <div className="lk-an-title">Источники</div>
              <div className="lk-sources">
                {bySource.map(s => (
                  <div key={s.src} className="lk-source-row">
                    <span className="lk-source-icon">{s.icon}</span>
                    <span className="lk-source-name">{s.label}</span>
                    <div className="lk-source-bar-wrap">
                      <div
                        className="lk-source-bar"
                        style={{ width: `${Math.round(s.count / total * 100)}%` }}
                      />
                    </div>
                    <span className="lk-source-pct">
                      {s.count} ({Math.round(s.count / total * 100)}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Managers table */}
          <div className="lk-an-block">
            <div className="lk-an-title">Эффективность менеджеров</div>
            <table className="lk-mgr-table">
              <thead>
                <tr>
                  <th>Менеджер</th>
                  <th>Заявок</th>
                  <th>Конвертировано</th>
                  <th>Конверсия</th>
                </tr>
              </thead>
              <tbody>
                {byManager.map(m => (
                  <tr key={m.name}>
                    <td>{m.name}</td>
                    <td>{m.total}</td>
                    <td style={{ color: 'var(--lime)' }}>{m.converted}</td>
                    <td>
                      <span className={m.total ? (m.converted / m.total > 0.3 ? 'lk-good' : 'lk-avg') : ''}>
                        {m.total ? Math.round(m.converted / m.total * 100) + '%' : '—'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Card ─────────────────────────────────────────────────────────── */
function LeadCard({ lead, onStageChange, onClick, onDragStart }: {
  lead: Lead;
  onStageChange: (id: string, stage: LeadStage) => void;
  onClick: (lead: Lead) => void;
  onDragStart: (lead: Lead) => void;
}) {
  const stageIdx = STAGES.findIndex(s => s.key === lead.stage);

  return (
    <div
      className="lk-card"
      draggable
      onDragStart={e => { e.dataTransfer.effectAllowed = 'move'; onDragStart(lead); }}
      onClick={() => onClick(lead)}
    >
      <div className="lk-source">
        <span>{SOURCE_ICONS[lead.source]}</span>
        <span>{SOURCE_LABELS[lead.source]}</span>
        <span className="lk-date">{fmtDate(lead.createdAt)}</span>
      </div>

      <div className="lk-name">
        <span className="lk-dot" style={{ background: STAGES[stageIdx]?.color ?? '#94a3b8' }} />
        {lead.name}
      </div>

      {lead.phone && <div className="lk-phone">{lead.phone}</div>}

      <div className="lk-footer">
        {lead.manager
          ? <span className="lk-manager">{lead.manager.fullName}</span>
          : <span className="lk-no-manager">Без менеджера</span>
        }
        <div className="lk-arrows" onClick={e => e.stopPropagation()}>
          {stageIdx > 0 && (
            <button className="lk-arr" title="Назад"
              onClick={() => onStageChange(lead.id, STAGES[stageIdx - 1].key)}>◀</button>
          )}
          {stageIdx < STAGES.length - 1 && (
            <button className="lk-arr" title="Вперёд"
              onClick={() => onStageChange(lead.id, STAGES[stageIdx + 1].key)}>▶</button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Detail modal ─────────────────────────────────────────────────── */
function LeadModal({ lead, staff, onClose, onSave, onDelete }: {
  lead: Lead; staff: StaffMember[];
  onClose: () => void;
  onSave: (id: string, data: Partial<Lead>) => void;
  onDelete: (id: string) => void;
}) {
  const [name,      setName]      = useState(lead.name);
  const [phone,     setPhone]     = useState(lead.phone ?? '');
  const [notes,     setNotes]     = useState(lead.notes ?? '');
  const [stage,     setStage]     = useState<LeadStage>(lead.stage);
  const [source,    setSource]    = useState<LeadSource>(lead.source);
  const [managerId, setManagerId] = useState(lead.managerId ?? '');

  function save() {
    onSave(lead.id, { name, phone, notes, stage, source, managerId: managerId || undefined });
    onClose();
  }

  return (
    <div className="lk-overlay" onClick={onClose}>
      <div className="lk-modal" onClick={e => e.stopPropagation()}>
        <div className="lk-modal-header">
          <h3>{lead.name}</h3>
          <button className="lk-modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="lk-modal-body">
          <label>Имя</label>
          <input value={name} onChange={e => setName(e.target.value)} />
          <label>Телефон</label>
          <input value={phone} onChange={e => setPhone(e.target.value)} />
          <label>Источник</label>
          <select value={source} onChange={e => setSource(e.target.value as LeadSource)}>
            {(Object.keys(SOURCE_LABELS) as LeadSource[]).map(s => (
              <option key={s} value={s}>{SOURCE_LABELS[s]}</option>
            ))}
          </select>
          <label>Этап</label>
          <select value={stage} onChange={e => setStage(e.target.value as LeadStage)}>
            {STAGES.map(s => (
              <option key={s.key} value={s.key}>{s.label}</option>
            ))}
          </select>
          <label>Менеджер</label>
          <select value={managerId} onChange={e => setManagerId(e.target.value)}>
            <option value="">— Без менеджера —</option>
            {staff.map(s => <option key={s.id} value={s.id}>{s.fullName}</option>)}
          </select>
          <label>Примечания</label>
          <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3} />
        </div>
        <div className="lk-modal-footer">
          <button className="lk-btn-del" onClick={() => { onDelete(lead.id); onClose(); }}>Удалить</button>
          <div style={{ flex: 1 }} />
          <button className="lk-btn-cancel" onClick={onClose}>Отмена</button>
          <button className="lk-btn-save" onClick={save}>Сохранить</button>
        </div>
      </div>
    </div>
  );
}

/* ── Create modal ─────────────────────────────────────────────────── */
function CreateModal({ staff, onClose, onCreate }: {
  staff: StaffMember[]; onClose: () => void;
  onCreate: (data: { name: string; phone?: string; source: LeadSource; notes?: string; managerId?: string }) => void;
}) {
  const [name,      setName]      = useState('');
  const [phone,     setPhone]     = useState('');
  const [notes,     setNotes]     = useState('');
  const [source,    setSource]    = useState<LeadSource>('OTHER');
  const [managerId, setManagerId] = useState('');

  function submit() {
    if (!name.trim()) return;
    onCreate({ name: name.trim(), phone: phone || undefined, source, notes: notes || undefined, managerId: managerId || undefined });
    onClose();
  }

  return (
    <div className="lk-overlay" onClick={onClose}>
      <div className="lk-modal" onClick={e => e.stopPropagation()}>
        <div className="lk-modal-header">
          <h3>Новая заявка</h3>
          <button className="lk-modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="lk-modal-body">
          <label>Имя *</label>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="Иван Иванов" />
          <label>Телефон</label>
          <input value={phone} onChange={e => setPhone(e.target.value)} placeholder="+7 999 000-00-00" />
          <label>Источник</label>
          <select value={source} onChange={e => setSource(e.target.value as LeadSource)}>
            {(Object.keys(SOURCE_LABELS) as LeadSource[]).map(s => (
              <option key={s} value={s}>{SOURCE_LABELS[s]}</option>
            ))}
          </select>
          <label>Менеджер</label>
          <select value={managerId} onChange={e => setManagerId(e.target.value)}>
            <option value="">— Без менеджера —</option>
            {staff.map(s => <option key={s.id} value={s.id}>{s.fullName}</option>)}
          </select>
          <label>Примечания</label>
          <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3} />
        </div>
        <div className="lk-modal-footer">
          <div style={{ flex: 1 }} />
          <button className="lk-btn-cancel" onClick={onClose}>Отмена</button>
          <button className="lk-btn-save" onClick={submit} disabled={!name.trim()}>Создать</button>
        </div>
      </div>
    </div>
  );
}

/* ── List view ────────────────────────────────────────────────────── */
type SortKey = 'name' | 'source' | 'stage' | 'manager' | 'createdAt';

function ListView({ leads, stageFilter, onStageFilter, onSort, sortKey, sortDir, onClick }: {
  leads: Lead[];
  stageFilter: LeadStage | '';
  onStageFilter: (s: LeadStage | '') => void;
  onSort: (k: SortKey) => void;
  sortKey: SortKey;
  sortDir: 'asc' | 'desc';
  onClick: (l: Lead) => void;
}) {
  const arrow = (k: SortKey) => sortKey === k ? (sortDir === 'asc' ? ' ↑' : ' ↓') : '';

  return (
    <div className="lk-list-wrap">
      <div className="lk-list-filters">
        <select
          className="lk-list-filter-sel"
          value={stageFilter}
          onChange={e => onStageFilter(e.target.value as LeadStage | '')}
        >
          <option value="">Все этапы</option>
          {STAGES.map(s => (
            <option key={s.key} value={s.key}>{s.label}</option>
          ))}
        </select>
        <span className="lk-list-count">{leads.length} заявок</span>
      </div>

      <div className="lk-list-table-wrap">
        <table className="lk-list-table">
          <thead>
            <tr>
              <th onClick={() => onSort('name')}      className="lk-th-sort">Клиент{arrow('name')}</th>
              <th>Телефон</th>
              <th onClick={() => onSort('source')}    className="lk-th-sort">Источник{arrow('source')}</th>
              <th onClick={() => onSort('stage')}     className="lk-th-sort">Этап{arrow('stage')}</th>
              <th onClick={() => onSort('manager')}   className="lk-th-sort">Менеджер{arrow('manager')}</th>
              <th onClick={() => onSort('createdAt')} className="lk-th-sort">Дата{arrow('createdAt')}</th>
            </tr>
          </thead>
          <tbody>
            {leads.map(l => {
              const stage = STAGES.find(s => s.key === l.stage);
              return (
                <tr key={l.id} className="lk-list-row" onClick={() => onClick(l)}>
                  <td className="lk-list-name">
                    <span className="lk-list-avatar">
                      {l.name.split(' ').slice(0,2).map(p => p[0]).join('').toUpperCase()}
                    </span>
                    {l.name}
                  </td>
                  <td className="lk-list-phone">{l.phone ?? '—'}</td>
                  <td>
                    <span className="lk-list-src">
                      {SOURCE_ICONS[l.source]} {SOURCE_LABELS[l.source]}
                    </span>
                  </td>
                  <td>
                    <span className="lk-list-stage" style={{ background: stage?.color + '22', color: stage?.color, borderColor: stage?.color + '55' }}>
                      {stage?.label}
                    </span>
                  </td>
                  <td className="lk-list-mgr">{l.manager?.fullName ?? <i>Без менеджера</i>}</td>
                  <td className="lk-list-date">{fmtDate(l.createdAt)}</td>
                </tr>
              );
            })}
            {leads.length === 0 && (
              <tr><td colSpan={6} style={{ textAlign:'center', padding:'40px', color:'var(--muted)' }}>Нет заявок</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ── Column with DnD ──────────────────────────────────────────────── */
function KanbanCol({ stage, cards, dragOver, onDragEnter, onDrop, onDragOver, onStageChange, onClick, onDragStart }: {
  stage: typeof STAGES[number];
  cards: Lead[];
  dragOver: boolean;
  onDragEnter: () => void;
  onDrop: () => void;
  onDragOver: (e: React.DragEvent) => void;
  onStageChange: (id: string, s: LeadStage) => void;
  onClick: (l: Lead) => void;
  onDragStart: (l: Lead) => void;
}) {
  return (
    <div
      className={`lk-col${dragOver ? ' lk-col-over' : ''}`}
      onDragEnter={onDragEnter}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <div className="lk-col-head" style={{ borderColor: stage.color }}>
        <span className="lk-col-label">{stage.label}</span>
        <span className="lk-col-count" style={{ background: stage.color }}>{cards.length}</span>
      </div>
      <div className="lk-col-body">
        {cards.map(lead => (
          <LeadCard
            key={lead.id}
            lead={lead}
            onStageChange={onStageChange}
            onClick={onClick}
            onDragStart={onDragStart}
          />
        ))}
        {cards.length === 0 && <div className="lk-empty">Нет заявок</div>}
      </div>
    </div>
  );
}

/* ── Main ─────────────────────────────────────────────────────────── */
export default function Leads() {
  const [leads,       setLeads]       = useState<Lead[]>([]);
  const [staff,       setStaff]       = useState<StaffMember[]>([]);
  const [selected,    setSelected]    = useState<Lead | null>(null);
  const [creating,    setCreating]    = useState(false);
  const [showStats,   setShowStats]   = useState(false);
  const [search,      setSearch]      = useState('');
  const [loading,     setLoading]     = useState(true);
  const [view,        setView]        = useState<'kanban' | 'list'>('kanban');
  const [stageFilter, setStageFilter] = useState<LeadStage | ''>('');
  const [sortKey,     setSortKey]     = useState<SortKey>('createdAt');
  const [sortDir,     setSortDir]     = useState<'asc' | 'desc'>('desc');

  // DnD state
  const dragLead  = useRef<Lead | null>(null);
  const [dragOverStage, setDragOverStage] = useState<LeadStage | null>(null);

  useEffect(() => {
    Promise.all([leadsApi.all(), staffApi.list()]).then(([ls, st]) => {
      setLeads(ls);
      setStaff((st as StaffMember[]).filter(s => s.isActive));
      setLoading(false);
    });
  }, []);

  async function handleStageChange(id: string, stage: LeadStage) {
    // Optimistic update
    setLeads(prev => prev.map(l => l.id === id ? { ...l, stage } : l));
    try {
      const updated = await leadsApi.updateStage(id, stage);
      setLeads(prev => prev.map(l => l.id === id ? updated : l));
    } catch {
      // revert on error — reload
      leadsApi.all().then(setLeads);
    }
  }

  function handleDrop(targetStage: LeadStage) {
    setDragOverStage(null);
    const lead = dragLead.current;
    dragLead.current = null;
    if (!lead || lead.stage === targetStage) return;
    handleStageChange(lead.id, targetStage);
  }

  async function handleSave(id: string, data: Partial<Lead>) {
    const updated = await leadsApi.update(id, data);
    setLeads(prev => prev.map(l => l.id === id ? updated : l));
  }

  async function handleDelete(id: string) {
    await leadsApi.remove(id);
    setLeads(prev => prev.filter(l => l.id !== id));
  }

  async function handleCreate(data: { name: string; phone?: string; source: LeadSource; notes?: string; managerId?: string }) {
    const created = await leadsApi.create(data);
    setLeads(prev => [created, ...prev]);
  }

  function handleSort(k: SortKey) {
    if (sortKey === k) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(k); setSortDir('asc'); }
  }

  const q        = search.toLowerCase();
  const filtered = leads.filter(l =>
    (!q || l.name.toLowerCase().includes(q) || l.phone?.includes(q)) &&
    (view === 'kanban' || !stageFilter || l.stage === stageFilter)
  );

  const sortedList = [...filtered].sort((a, b) => {
    let va = '', vb = '';
    if (sortKey === 'name')      { va = a.name;                          vb = b.name; }
    if (sortKey === 'source')    { va = a.source;                        vb = b.source; }
    if (sortKey === 'stage')     { va = a.stage;                         vb = b.stage; }
    if (sortKey === 'manager')   { va = a.manager?.fullName ?? '';       vb = b.manager?.fullName ?? ''; }
    if (sortKey === 'createdAt') { va = a.createdAt;                     vb = b.createdAt; }
    return sortDir === 'asc' ? va.localeCompare(vb) : vb.localeCompare(va);
  });

  const byStage   = (s: LeadStage) => filtered.filter(l => l.stage === s);
  const total     = leads.length;
  const converted = leads.filter(l => l.stage === 'CONVERTED').length;

  return (
    <div className="lk-root">
      <div className="lk-header">
        <div>
          <h2 className="lk-title">Заявки</h2>
          <p className="lk-sub">
            Всего: <b>{total}</b> &nbsp;·&nbsp; Успешно: <b>{converted}</b>
            {total > 0 && <>&nbsp;·&nbsp; Конверсия: <b>{Math.round(converted / total * 100)}%</b></>}
          </p>
        </div>
        <div className="lk-header-right">
          <input
            className="lk-search"
            placeholder="Поиск по имени или телефону..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <div className="lk-view-toggle">
            <button
              className={`lk-view-btn${view === 'kanban' ? ' lk-view-active' : ''}`}
              onClick={() => setView('kanban')}
              title="Канбан"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <rect x="1" y="1" width="4" height="14" rx="1" fill="currentColor"/>
                <rect x="6" y="1" width="4" height="14" rx="1" fill="currentColor"/>
                <rect x="11" y="1" width="4" height="14" rx="1" fill="currentColor"/>
              </svg>
            </button>
            <button
              className={`lk-view-btn${view === 'list' ? ' lk-view-active' : ''}`}
              onClick={() => setView('list')}
              title="Список"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <rect x="1" y="2"  width="14" height="2.5" rx="1" fill="currentColor"/>
                <rect x="1" y="6.75" width="14" height="2.5" rx="1" fill="currentColor"/>
                <rect x="1" y="11.5" width="14" height="2.5" rx="1" fill="currentColor"/>
              </svg>
            </button>
          </div>
          <button className="lk-icon-btn" onClick={() => setShowStats(true)}>📊 Аналитика</button>
          <button className="lk-icon-btn" onClick={() => exportToExcel(leads)}>⬇ Excel</button>
          <button className="lk-add-btn" onClick={() => setCreating(true)}>+ Новая заявка</button>
        </div>
      </div>

      {loading ? (
        <div className="lk-loading">Загрузка...</div>
      ) : view === 'kanban' ? (
        <div className="lk-board" onDragEnd={() => { dragLead.current = null; setDragOverStage(null); }}>
          {STAGES.map(stage => (
            <KanbanCol
              key={stage.key}
              stage={stage}
              cards={byStage(stage.key)}
              dragOver={dragOverStage === stage.key}
              onDragEnter={() => setDragOverStage(stage.key)}
              onDragOver={e => e.preventDefault()}
              onDrop={() => handleDrop(stage.key)}
              onStageChange={handleStageChange}
              onClick={setSelected}
              onDragStart={l => { dragLead.current = l; }}
            />
          ))}
        </div>
      ) : (
        <ListView
          leads={sortedList}
          stageFilter={stageFilter}
          onStageFilter={setStageFilter}
          onSort={handleSort}
          sortKey={sortKey}
          sortDir={sortDir}
          onClick={setSelected}
        />
      )}

      {selected && (
        <LeadModal
          lead={selected}
          staff={staff}
          onClose={() => setSelected(null)}
          onSave={handleSave}
          onDelete={handleDelete}
        />
      )}
      {creating && (
        <CreateModal
          staff={staff}
          onClose={() => setCreating(false)}
          onCreate={handleCreate}
        />
      )}
      {showStats && (
        <Analytics leads={leads} onClose={() => setShowStats(false)} />
      )}
    </div>
  );
}
