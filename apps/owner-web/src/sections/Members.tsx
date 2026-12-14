import { useCallback, useEffect, useState } from 'react';
import { Member, Membership, MembershipStatus } from '@pulse/shared';
import { membersApi } from '../api/members.api';
import { membershipsApi } from '../api/memberships.api';
import { plansApi } from '../api/plans.api';
import { Plan } from '@pulse/shared';

const STATUS_MAP: Record<MembershipStatus, string> = {
  ACTIVE:'badge-active', EXPIRING:'badge-expiring', FROZEN:'badge-frozen', EXPIRED:'badge-expired',
};
const STATUS_LABEL: Record<MembershipStatus, string> = {
  ACTIVE:'Активен', EXPIRING:'Истекает', FROZEN:'Заморожен', EXPIRED:'Истёк',
};

function daysLeft(d: string) { return Math.max(0, Math.ceil((new Date(d).getTime() - Date.now()) / 86400000)); }
function fmtDate(d: string)  { return new Date(d).toLocaleDateString('ru', { day:'numeric', month:'short' }); }
function fmtPrice(c: number) { return `₽ ${(c/100).toLocaleString('ru')}`; }
function avatar(name: string, size = 34) {
  const colors = ['#d8fb2e','#36e6c6','#7aa2ff','#d98cff','#ff9f3f'];
  let h = 0; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) & 0xffffff;
  const col = colors[h % colors.length];
  const ini = name.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();
  return { col, ini, size };
}

const FILTERS = [
  { key:'all', label:'Все' },
  { key:'ACTIVE', label:'Активные' },
  { key:'EXPIRING', label:'Истекают' },
  { key:'FROZEN', label:'Заморожены' },
  { key:'EXPIRED', label:'Истекли' },
];

export function Members() {
  const [items, setItems]     = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch]   = useState('');
  const [filter, setFilter]   = useState('all');
  const [detail, setDetail]   = useState<Member | null>(null);
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [plans, setPlans]     = useState<Plan[]>([]);
  const [showNew, setShowNew] = useState(false);
  const [showSell, setShowSell] = useState(false);

  const load = useCallback(async (q = search) => {
    setLoading(true);
    try { setItems(await membersApi.list(q)); }
    catch { setItems([]); }
    finally { setLoading(false); }
  }, [search]);

  useEffect(() => { load(); }, []);
  useEffect(() => { plansApi.list().then(setPlans).catch(() => {}); }, []);

  const openDetail = async (m: Member) => {
    setDetail(m);
    try { setMemberships(await membershipsApi.byMember(m.id) as any); }
    catch { setMemberships([]); }
  };

  const filtered = filter === 'all' ? items : items.filter(m => m.currentMembership?.status === filter);

  return (
    <div>
      <div className="sec-head">
        <h1>Клиенты</h1>
        <div className="sec-head-actions">
          <span style={{ color:'var(--muted)', fontSize:'13px' }}>{filtered.length} клиентов</span>
          <button className="btn btn-primary btn-sm" onClick={() => setShowNew(true)}>+ Новый клиент</button>
        </div>
      </div>

      <div className="filter-bar">
        <input className="search-input" placeholder="Поиск по имени или телефону…"
          value={search} onChange={e => { setSearch(e.target.value); load(e.target.value); }} />
        <div className="filter-chips">
          {FILTERS.map(f => (
            <button key={f.key} className={`chip${filter===f.key?' active':''}`} onClick={() => setFilter(f.key)}>{f.label}</button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="loading-center"><div className="spinner" /></div>
      ) : filtered.length === 0 ? (
        <div className="empty-state"><div className="empty-icon">👥</div><h3>Клиентов нет</h3><p>Добавьте первого клиента или запустите сидинг базы</p></div>
      ) : (
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr>
              <th>Клиент</th><th>Телефон</th><th>Абонемент</th><th>Статус</th><th>Осталось</th><th>Вступил</th><th></th>
            </tr></thead>
            <tbody>
              {filtered.map(m => {
                const av = avatar(m.fullName);
                const ms = m.currentMembership;
                return (
                  <tr key={m.id} style={{ cursor:'pointer' }} onClick={() => openDetail(m)}>
                    <td>
                      <div style={{ display:'flex', alignItems:'center', gap:'10px' }}>
                        <div className="av" style={{ width:av.size, height:av.size, borderRadius:'9px', background:av.col+'22', color:av.col, fontSize:'12px', fontWeight:700, flexShrink:0 }}>{av.ini}</div>
                        <div>
                          <div style={{ fontWeight:600 }}>{m.fullName}</div>
                          {(m as any).email && <div style={{ color:'var(--muted)', fontSize:'12px' }}>{(m as any).email}</div>}
                        </div>
                      </div>
                    </td>
                    <td style={{ color:'var(--muted)' }}>{m.phone}</td>
                    <td>{ms?.planName ?? <span style={{ color:'var(--muted)' }}>—</span>}</td>
                    <td>
                      {ms ? <span className={`badge ${STATUS_MAP[ms.status]}`}>{STATUS_LABEL[ms.status]}</span>
                          : <span style={{ color:'var(--muted)', fontSize:'12px' }}>нет</span>}
                    </td>
                    <td>
                      {ms ? (
                        <div>
                          <div style={{ fontWeight:600, fontFamily:'monospace' }}>{daysLeft(ms.endDate)} дн.</div>
                          <div style={{ color:'var(--muted)', fontSize:'11px' }}>до {fmtDate(ms.endDate)}</div>
                        </div>
                      ) : '—'}
                    </td>
                    <td style={{ color:'var(--muted)', fontFamily:'monospace', fontSize:'12px' }}>
                      {fmtDate(m.joinedAt)}
                    </td>
                    <td>
                      <div className="tbl-actions" onClick={e => e.stopPropagation()}>
                        <button className="btn btn-teal btn-sm" onClick={() => { openDetail(m); setShowSell(true); }}>Продать</button>
                        <button className="btn btn-ghost btn-sm" onClick={() => openDetail(m)}>Карточка</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Боковая панель — карточка клиента */}
      <div className={`overlay${detail ? ' show' : ''}`} onClick={() => { setDetail(null); setShowSell(false); }} />
      <aside className={`side-panel${detail ? ' open' : ''}`}>
        {detail && <MemberPanel
          member={detail}
          memberships={memberships}
          plans={plans}
          showSell={showSell}
          onClose={() => { setDetail(null); setShowSell(false); }}
          onRefresh={() => { load(); openDetail(detail); }}
        />}
      </aside>

      {/* Модал — новый клиент */}
      {showNew && <NewMemberModal onClose={() => setShowNew(false)} onCreated={() => { setShowNew(false); load(); }} />}
    </div>
  );
}

function MemberPanel({ member, memberships, plans, showSell: initSell, onClose, onRefresh }: {
  member: Member; memberships: Membership[]; plans: Plan[];
  showSell: boolean; onClose: () => void; onRefresh: () => void;
}) {
  const [tab, setTab] = useState<'info'|'memberships'|'sell'>(initSell ? 'sell' : 'info');
  const [selPlan, setSelPlan] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (initSell) setTab('sell'); }, [initSell]);

  const av = avatar(member.fullName, 48);
  const active = memberships.find(m => m.status === 'ACTIVE' || m.status === 'EXPIRING');

  const doSell = async () => {
    if (!selPlan) return;
    setBusy(true);
    try { await membershipsApi.assign(member.id, selPlan); setTab('memberships'); onRefresh(); }
    catch {}
    finally { setBusy(false); }
  };

  const doFreeze = async (id: string, days: number) => {
    const until = new Date(); until.setDate(until.getDate() + days);
    try { await membershipsApi.freeze(id, until.toISOString()); onRefresh(); }
    catch {}
  };

  const doUnfreeze = async (id: string) => {
    try { await membershipsApi.unfreeze(id); onRefresh(); }
    catch {}
  };

  return (
    <>
      <div className="side-panel-head">
        <div style={{ display:'flex', alignItems:'center', gap:'14px' }}>
          <div className="av" style={{ width:48, height:48, borderRadius:'13px', background:av.col+'22', color:av.col, fontSize:'17px', fontWeight:700 }}>{av.ini}</div>
          <div>
            <div style={{ fontWeight:800, fontSize:'17px' }}>{member.fullName}</div>
            <div style={{ color:'var(--muted)', fontSize:'13px' }}>{member.phone}</div>
          </div>
        </div>
        <button className="panel-close" onClick={onClose}>×</button>
      </div>

      <div style={{ display:'flex', gap:'4px', padding:'16px 24px 0', borderBottom:'1px solid var(--line)' }}>
        {(['info','memberships','sell'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            padding:'7px 14px', borderRadius:'8px 8px 0 0', border:'none', cursor:'pointer',
            fontWeight:600, fontSize:'13px',
            background: tab===t ? 'var(--panel-hi)' : 'transparent',
            color: tab===t ? 'var(--text)' : 'var(--muted)',
          }}>
            {t==='info'?'Профиль':t==='memberships'?'Абонементы':'Продать'}
          </button>
        ))}
      </div>

      <div className="side-panel-body">
        {tab === 'info' && (
          <div style={{ display:'flex', flexDirection:'column', gap:'14px' }}>
            <InfoRow label="Email" value={(member as any).email || '—'} />
            <InfoRow label="Телефон" value={member.phone} />
            <InfoRow label="Вступил" value={fmtDate(member.joinedAt)} />
            {active && (
              <div style={{ background:'var(--bg)', border:'1px solid var(--line)', borderRadius:'14px', padding:'16px', marginTop:'6px' }}>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'10px' }}>
                  <span style={{ fontWeight:700, fontSize:'16px' }}>{active.plan.name}</span>
                  <span className={`badge ${STATUS_MAP[active.status]}`}>{STATUS_LABEL[active.status]}</span>
                </div>
                <div className="divider-label">до {fmtDate(active.endDate)} · {daysLeft(active.endDate)} дн.</div>
                <div className="progress" style={{ marginBottom:'12px' }}>
                  <div className="progress-fill" style={{ width:`${Math.min(100,(daysLeft(active.endDate)/30)*100)}%` }} />
                </div>
                <div style={{ display:'flex', gap:'8px', flexWrap:'wrap' }}>
                  {active.status === 'ACTIVE' && (
                    <>
                      <button className="btn btn-ghost btn-sm" onClick={() => doFreeze(active.id, 14)}>Заморозить 14 дн.</button>
                      <button className="btn btn-teal btn-sm" onClick={() => membershipsApi.extend(active.id, 7).then(onRefresh)}>+7 дней</button>
                    </>
                  )}
                  {active.status === 'FROZEN' && (
                    <button className="btn btn-teal btn-sm" onClick={() => doUnfreeze(active.id)}>Разморозить</button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'memberships' && (
          <div>
            {memberships.length === 0 ? (
              <div className="empty-state"><p>Абонементов нет</p></div>
            ) : memberships.map(ms => (
              <div key={ms.id} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'12px 0', borderBottom:'1px solid var(--line)' }}>
                <div>
                  <div style={{ fontWeight:600 }}>{ms.plan.name}</div>
                  <div style={{ color:'var(--muted)', fontSize:'12px' }}>{fmtDate(ms.startDate)} — {fmtDate(ms.endDate)}</div>
                </div>
                <div style={{ textAlign:'right' }}>
                  <span className={`badge ${STATUS_MAP[ms.status]}`}>{STATUS_LABEL[ms.status]}</span>
                  <div style={{ color:'var(--muted)', fontSize:'11px', marginTop:'4px', fontFamily:'monospace' }}>{fmtPrice(ms.plan.priceCents)}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'sell' && (
          <div>
            <div className="divider-label">Выберите тариф</div>
            {plans.map(p => (
              <div key={p.id} onClick={() => setSelPlan(p.id)} style={{
                display:'flex', justifyContent:'space-between', alignItems:'center',
                padding:'14px', borderRadius:'12px', cursor:'pointer', marginBottom:'8px',
                border:`1px solid ${selPlan===p.id ? 'var(--lime)' : 'var(--line)'}`,
                background: selPlan===p.id ? 'rgba(216,251,46,.06)' : 'var(--bg)',
              }}>
                <div>
                  <div style={{ fontWeight:700 }}>{p.name}</div>
                  <div style={{ color:'var(--muted)', fontSize:'12px' }}>{p.durationDays} дней · {p.visitLimit ? `${p.visitLimit} визитов` : 'безлимит'}</div>
                </div>
                <div style={{ color:'var(--lime)', fontWeight:800, fontSize:'17px', fontFamily:'monospace' }}>{fmtPrice(p.priceCents)}</div>
              </div>
            ))}
            <button className="btn btn-primary" style={{ width:'100%', justifyContent:'center', padding:'13px', marginTop:'12px' }}
              disabled={!selPlan || busy} onClick={doSell}>
              {busy ? 'Оформление…' : 'Оформить абонемент'}
            </button>
          </div>
        )}
      </div>
    </>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display:'flex', justifyContent:'space-between', padding:'10px 0', borderBottom:'1px solid var(--line)' }}>
      <span style={{ color:'var(--muted)', fontSize:'13px' }}>{label}</span>
      <span style={{ fontWeight:600, fontSize:'13px' }}>{value}</span>
    </div>
  );
}

function NewMemberModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [form, setForm] = useState({ fullName:'', phone:'', email:'' });
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    try { await membersApi.create(form); onCreated(); }
    catch {}
    finally { setBusy(false); }
  };

  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h2>Новый клиент</h2>
        <form onSubmit={submit}>
          <div className="field"><label>Имя и фамилия</label><input className="input" required value={form.fullName} onChange={e => setForm(p=>({...p,fullName:e.target.value}))} /></div>
          <div className="field"><label>Телефон</label><input className="input" required value={form.phone} onChange={e => setForm(p=>({...p,phone:e.target.value}))} /></div>
          <div className="field"><label>Email (необязательно)</label><input className="input" type="email" value={form.email} onChange={e => setForm(p=>({...p,email:e.target.value}))} /></div>
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Отмена</button>
            <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Создание…' : 'Создать'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
