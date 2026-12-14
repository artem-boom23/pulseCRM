import { useCallback, useEffect, useRef, useState } from 'react';
import { staffApi, StaffMember } from '../api/staff.api';
import { clubsApi } from '../api/clubs.api';
import { Club, ROLE_LABELS, Role } from '@pulse/shared';
import './staff.css';

const ROLE_BADGE: Record<string, string> = {
  OWNER: 'sf-badge-owner', MANAGER: 'sf-badge-manager', TRAINER: 'sf-badge-trainer',
};

const ROLE_OPTIONS = [
  { value: 'TRAINER',  label: 'Тренер' },
  { value: 'MANAGER',  label: 'Администратор' },
  { value: 'OWNER',    label: 'Владелец' },
];

function avatar(name: string) {
  const colors = ['#d8fb2e', '#36e6c6', '#7aa2ff', '#d98cff', '#ff9f3f'];
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) & 0xffffff;
  return {
    col: colors[h % colors.length],
    ini: name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase(),
  };
}

// ── Edit modal ───────────────────────────────────────────────────────────────
function EditModal({ member, onClose, onSaved }: { member: StaffMember; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({
    fullName:    member.fullName,
    phone:       member.phone ?? '',
    jobTitle:    member.jobTitle ?? '',
    description: member.description ?? '',
    role:        member.role,
    sortOrder:   String(member.sortOrder),
  });
  const [busy, setBusy] = useState(false);
  const [err,  setErr]  = useState('');

  const f = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(p => ({ ...p, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      await staffApi.update(member.id, {
        fullName:    form.fullName.trim(),
        phone:       form.phone.trim() || undefined,
        jobTitle:    form.jobTitle.trim() || undefined,
        description: form.description.trim() || undefined,
        role:        form.role,
        sortOrder:   parseInt(form.sortOrder) || 0,
      });
      onSaved();
    } catch {
      setErr('Ошибка сохранения');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal sf-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Редактировать сотрудника</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={submit}>
          <div className="form-row">
            <div className="field">
              <label>ФИО</label>
              <input className="input" required value={form.fullName} onChange={f('fullName')} />
            </div>
            <div className="field">
              <label>Должность</label>
              <input className="input" placeholder="Тренер по йоге" value={form.jobTitle} onChange={f('jobTitle')} />
            </div>
          </div>
          <div className="form-row">
            <div className="field">
              <label>Телефон</label>
              <input className="input" placeholder="+7 999 000-00-00" value={form.phone} onChange={f('phone')} />
            </div>
            <div className="field">
              <label>Роль</label>
              <select className="input" value={form.role} onChange={f('role')}>
                {ROLE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="field" style={{ flex: '0 0 100px' }}>
              <label>Порядок</label>
              <input className="input" type="number" min="0" value={form.sortOrder} onChange={f('sortOrder')} />
            </div>
          </div>
          <div className="field">
            <label>Описание</label>
            <textarea className="input sf-textarea" rows={3} placeholder="Краткое описание, специализация…" value={form.description} onChange={f('description')} />
          </div>
          {err && <p className="sf-err">{err}</p>}
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Отмена</button>
            <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Сохранение…' : 'Сохранить'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Invite modal ─────────────────────────────────────────────────────────────
function InviteModal({ clubs, onClose, onInvited }: { clubs: Club[]; onClose: () => void; onInvited: () => void }) {
  const [form, setForm]   = useState({ email: '', fullName: '', role: 'TRAINER', clubId: '' });
  const [busy, setBusy]   = useState(false);
  const [result, setResult] = useState<{ tempPassword: string } | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    try {
      const res: any = await staffApi.invite(form);
      setResult(res);
      onInvited();
    } catch {} finally { setBusy(false); }
  };
  const f = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(p => ({ ...p, [k]: e.target.value }));

  if (result) return (
    <div className="modal-bg">
      <div className="modal sf-modal">
        <h2>Сотрудник создан ✓</h2>
        <p style={{ color: 'var(--muted)', marginBottom: '16px' }}>Передайте сотруднику временный пароль:</p>
        <div className="sf-tmp-password">{result.tempPassword}</div>
        <div className="modal-footer"><button className="btn btn-primary" onClick={onClose}>Готово</button></div>
      </div>
    </div>
  );

  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal sf-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Пригласить сотрудника</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={submit}>
          <div className="field"><label>ФИО</label><input className="input" required value={form.fullName} onChange={f('fullName')} /></div>
          <div className="field"><label>Email</label><input className="input" type="email" required value={form.email} onChange={f('email')} /></div>
          <div className="form-row">
            <div className="field"><label>Роль</label>
              <select className="input" value={form.role} onChange={f('role')}>
                {ROLE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div className="field"><label>Филиал</label>
              <select className="input" value={form.clubId} onChange={f('clubId')}>
                <option value="">— не назначен —</option>
                {clubs.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Отмена</button>
            <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Создание…' : 'Пригласить'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export function Staff() {
  const [staff, setStaff]       = useState<StaffMember[]>([]);
  const [clubs, setClubs]       = useState<Club[]>([]);
  const [loading, setLoading]   = useState(true);
  const [filter, setFilter]     = useState<'all' | 'active' | 'inactive'>('all');
  const [showInvite, setShowInvite] = useState(false);
  const [editing, setEditing]   = useState<StaffMember | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try { setStaff(await staffApi.list()); } catch { setStaff([]); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); clubsApi.list().then(setClubs).catch(() => {}); }, [load]);

  const toggle = async (m: StaffMember) => {
    if (!confirm(`${m.isActive ? 'Деактивировать' : 'Активировать'} ${m.fullName}?`)) return;
    try {
      if (m.isActive) await staffApi.deactivate(m.id);
      else await staffApi.activate(m.id);
      load();
    } catch {}
  };

  const filtered = staff.filter(m => {
    if (filter === 'active')   return m.isActive;
    if (filter === 'inactive') return !m.isActive;
    return true;
  });

  return (
    <div>
      {/* Header */}
      <div className="sec-head">
        <h1>Персонал</h1>
        <div className="sec-head-actions">
          <button className="btn btn-primary btn-sm" onClick={() => setShowInvite(true)}>+ Добавить</button>
        </div>
      </div>

      {/* Filters */}
      <div className="filter-bar">
        {(['all', 'active', 'inactive'] as const).map(f => (
          <button key={f} className={`chip${filter === f ? ' active' : ''}`} onClick={() => setFilter(f)}>
            {f === 'all' ? 'Все' : f === 'active' ? 'Активные' : 'Неактивные'}
          </button>
        ))}
        <span className="sf-count">
          Показаны записи {filtered.length} из {staff.length}
        </span>
      </div>

      {/* Table */}
      {loading ? (
        <div className="loading-center"><div className="spinner" /></div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">👤</div>
          <h3>Нет сотрудников</h3>
          <p>Добавьте первого сотрудника</p>
        </div>
      ) : (
        <div className="sf-table-wrap">
          <table className="sf-table">
            <thead>
              <tr>
                <th className="sf-th-num">#</th>
                <th className="sf-th-photo"></th>
                <th>ФИО</th>
                <th>Должность</th>
                <th>Эл. почта</th>
                <th>Телефон</th>
                <th>Роль</th>
                <th>Описание</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((m, idx) => {
                const av = avatar(m.fullName);
                return (
                  <tr key={m.id} className={m.isActive ? '' : 'sf-row-inactive'}>
                    {/* # */}
                    <td className="sf-td-num">{m.sortOrder || idx + 1}</td>

                    {/* Photo */}
                    <td className="sf-td-photo">
                      <div className="sf-avatar" style={{ background: av.col + '22', color: av.col }}>
                        {av.ini}
                      </div>
                    </td>

                    {/* ФИО */}
                    <td className="sf-td-name">
                      <span className="sf-fullname">{m.fullName}</span>
                      {!m.isActive && <span className="sf-inactive-tag">неактивен</span>}
                    </td>

                    {/* Должность */}
                    <td className="sf-td-muted">{m.jobTitle || '—'}</td>

                    {/* Email */}
                    <td className="sf-td-muted">{m.email}</td>

                    {/* Телефон */}
                    <td className="sf-td-muted">{m.phone || '—'}</td>

                    {/* Роль */}
                    <td>
                      <span className={`sf-badge ${ROLE_BADGE[m.role] ?? 'sf-badge-inactive'}`}>
                        {ROLE_LABELS[m.role as Role] ?? m.role}
                      </span>
                    </td>

                    {/* Описание */}
                    <td className="sf-td-desc">
                      <span className="sf-desc-text">{m.description || '—'}</span>
                    </td>

                    {/* Actions */}
                    <td className="sf-td-actions">
                      <button
                        className="sf-icon-btn sf-edit-btn"
                        title="Редактировать"
                        onClick={() => setEditing(m)}
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                        </svg>
                      </button>
                      <button
                        className={`sf-icon-btn ${m.isActive ? 'sf-archive-btn' : 'sf-restore-btn'}`}
                        title={m.isActive ? 'Деактивировать' : 'Активировать'}
                        onClick={() => toggle(m)}
                      >
                        {m.isActive ? (
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="21 8 21 21 3 21 3 8"/>
                            <rect x="1" y="3" width="22" height="5"/>
                            <line x1="10" y1="12" x2="14" y2="12"/>
                          </svg>
                        ) : (
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="17 1 21 5 17 9"/>
                            <path d="M3 11V9a4 4 0 0 1 4-4h14"/>
                            <polyline points="7 23 3 19 7 15"/>
                            <path d="M21 13v2a4 4 0 0 1-4 4H3"/>
                          </svg>
                        )}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Modals */}
      {showInvite && (
        <InviteModal
          clubs={clubs}
          onClose={() => setShowInvite(false)}
          onInvited={() => { setShowInvite(false); load(); }}
        />
      )}
      {editing && (
        <EditModal
          member={editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); load(); }}
        />
      )}
    </div>
  );
}
