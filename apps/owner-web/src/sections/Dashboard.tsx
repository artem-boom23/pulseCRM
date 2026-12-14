import { useEffect, useRef, useState } from 'react';
import './dashboard.css';
import { clubsApi } from '../api/clubs.api';
import { membersApi } from '../api/members.api';
import { staffApi, StaffMember } from '../api/staff.api';
import { Club, DashboardStats, Member } from '@pulse/shared';

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

function Counter({ target }: { target: number }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    const dur = 900, t0 = performance.now(); let raf = 0;
    const step = (now: number) => { const p = Math.min(1, (now - t0) / dur); setV(Math.round(target * easeOut(p))); if (p < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf);
  }, [target]);
  return <>{v.toLocaleString('ru')}</>;
}

function LiveDot() {
  return <span style={{ display:'inline-block', width:7, height:7, borderRadius:'50%', background:'var(--teal)', boxShadow:'0 0 0 0 var(--teal)', animation:'db 1.6s infinite', marginRight:6, verticalAlign:'middle' }} />;
}

function KpiCard({ label, value, numValue, sub, accent, live }: {
  label: string; value?: string; numValue?: number; sub?: string; accent?: string; live?: boolean;
}) {
  return (
    <div className="surf d-kpi-card">
      <div style={{ color:'var(--muted)', fontSize:'11.5px', fontWeight:700, letterSpacing:'.4px', textTransform:'uppercase', marginBottom:'12px', display:'flex', alignItems:'center' }}>
        {live && <LiveDot />}{label}
      </div>
      <div style={{ fontFamily:'JetBrains Mono, monospace', fontSize:'26px', fontWeight:700, letterSpacing:'-1px', lineHeight:1, color: accent ?? 'var(--text)' }}>
        {numValue !== undefined ? <Counter target={numValue} /> : value}
      </div>
      {sub && <div style={{ color:'var(--muted)', fontSize:'11.5px', marginTop:'8px', lineHeight:1.4 }}>{sub}</div>}
    </div>
  );
}

function WeekChart({ data }: { data: number[] }) {
  const DAYS = ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
  const max = Math.max(...data, 1);
  const [grow, setGrow] = useState(false);
  useEffect(() => { setGrow(false); const t = setTimeout(() => setGrow(true), 80); return () => clearTimeout(t); }, [data]);
  return (
    <div className="chart" style={{ height:130, marginTop:'16px' }}>
      {data.map((v, i) => (
        <div className="bw" key={i}>
          <div className="bar" style={{ height:130 }}><i style={{ height: grow ? (v/max)*130 : 0, transitionDelay:`${i*55}ms` }} /></div>
          <div className="d">{DAYS[i]}</div>
        </div>
      ))}
    </div>
  );
}

function PayBar({ label, amount, total, color }: { label: string; amount: number; total: number; color: string }) {
  const pct = total > 0 ? Math.round(amount / total * 100) : 0;
  const [w, setW] = useState(0);
  useEffect(() => { const t = setTimeout(() => setW(pct), 200); return () => clearTimeout(t); }, [pct]);
  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'8px' }}>
        <span style={{ fontSize:'13px', color:'var(--muted)', fontWeight:600 }}>{label}</span>
        <span style={{ fontFamily:'monospace', fontWeight:700, fontSize:'14px' }}>₽ {amount.toLocaleString('ru')}</span>
      </div>
      <div style={{ height:8, background:'var(--line)', borderRadius:4, overflow:'hidden' }}>
        <div style={{ height:'100%', width:`${w}%`, background:color, borderRadius:4, transition:'width 1.1s cubic-bezier(.22,.85,.24,1)' }} />
      </div>
      <div style={{ color:'var(--muted)', fontSize:'11px', marginTop:'5px', fontFamily:'monospace' }}>{pct}%</div>
    </div>
  );
}

function ShareBlock({ label, pct, amount, color }: { label: string; pct: number; amount: number; color: string }) {
  return (
    <div style={{ display:'flex', alignItems:'center', gap:'14px', padding:'14px 0', borderBottom:'1px solid var(--line)' }}>
      <div style={{ width:50, height:50, borderRadius:'13px', background:color+'18', border:`1px solid ${color}33`, display:'grid', placeItems:'center', flexShrink:0 }}>
        <span style={{ fontFamily:'monospace', fontSize:'13px', fontWeight:800, color }}>{pct}%</span>
      </div>
      <div style={{ flex:1 }}>
        <div style={{ fontWeight:700, fontSize:'14px' }}>{label}</div>
        <div style={{ color:'var(--muted)', fontSize:'12px', marginTop:'2px', fontFamily:'monospace' }}>₽ {amount.toLocaleString('ru')}</div>
      </div>
    </div>
  );
}

function SegBar({ label, count, total, color }: { label: string; count: number; total: number; color: string }) {
  const pct = total > 0 ? Math.round(count / total * 100) : 0;
  const [w, setW] = useState(0);
  useEffect(() => { const t = setTimeout(() => setW(pct), 300); return () => clearTimeout(t); }, [pct]);
  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'7px' }}>
        <span style={{ fontSize:'13px', color:'var(--muted)' }}>{label}</span>
        <span style={{ fontFamily:'monospace', fontSize:'13px', fontWeight:700 }}>
          {count} <span style={{ color:'var(--muted)', fontWeight:400 }}>({pct}%)</span>
        </span>
      </div>
      <div style={{ height:6, background:'var(--line)', borderRadius:3, overflow:'hidden', marginBottom:'14px' }}>
        <div style={{ height:'100%', width:`${w}%`, background:color, borderRadius:3, transition:'width 1.3s cubic-bezier(.22,.85,.24,1)' }} />
      </div>
    </div>
  );
}

const MOCK_REVENUES = [210560, 42500, 38800, 38200, 15000, 9000, 6000];

/* ── Period picker ────────────────────────────────────────────────── */
function fmt(iso: string) {
  return new Date(iso).toLocaleDateString('ru', { day: 'numeric', month: 'short', year: 'numeric' });
}

const PRESETS = [
  { key: 'today',      label: 'Сегодня' },
  { key: 'yesterday',  label: 'Вчера' },
  { key: 'week',       label: 'Эта неделя' },
  { key: 'last_week',  label: 'Прошлая неделя' },
  { key: 'month',      label: 'Этот месяц' },
  { key: 'last_month', label: 'Прошлый месяц' },
  { key: '7days',      label: '7 дней' },
  { key: '30days',     label: '30 дней' },
  { key: 'quarter',    label: 'Этот квартал' },
  { key: 'year',       label: 'Этот год' },
];

function calcPreset(key: string): { from: string; to: string } {
  const now  = new Date();
  const iso  = (d: Date) => d.toISOString().split('T')[0];
  const ymd  = (y: number, m: number, d: number) => iso(new Date(y, m, d));
  const y = now.getFullYear(), mo = now.getMonth(), d = now.getDate();
  if (key === 'today')      return { from: iso(now),                          to: iso(now) };
  if (key === 'yesterday')  { const y2 = new Date(now); y2.setDate(d-1); return { from: iso(y2), to: iso(y2) }; }
  if (key === 'week')       { const mon = new Date(now); mon.setDate(d - ((now.getDay()+6)%7)); return { from: iso(mon), to: iso(now) }; }
  if (key === 'last_week')  { const mon = new Date(now); mon.setDate(d - ((now.getDay()+6)%7) - 7); const sun = new Date(mon); sun.setDate(mon.getDate()+6); return { from: iso(mon), to: iso(sun) }; }
  if (key === 'month')      return { from: ymd(y, mo, 1),    to: iso(now) };
  if (key === 'last_month') return { from: ymd(y, mo-1, 1),  to: ymd(y, mo, 0) };
  if (key === '7days')      { const f = new Date(now); f.setDate(d-7);  return { from: iso(f), to: iso(now) }; }
  if (key === '30days')     { const f = new Date(now); f.setDate(d-30); return { from: iso(f), to: iso(now) }; }
  if (key === 'quarter')    { const qStart = Math.floor(mo/3)*3; return { from: ymd(y, qStart, 1), to: iso(now) }; }
  if (key === 'year')       return { from: ymd(y, 0, 1), to: iso(now) };
  return { from: iso(now), to: iso(now) };
}

function PeriodPicker({ from, to, preset, onChange }: {
  from: string; to: string; preset: string;
  onChange: (from: string, to: string, preset: string) => void;
}) {
  const [open, setOpen]       = useState(false);
  const [localFrom, setLF]    = useState(from);
  const [localTo,   setLT]    = useState(to);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => { setLF(from); setLT(to); }, [from, to]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  function applyPreset(key: string) {
    const { from, to } = calcPreset(key);
    onChange(from, to, key);
    setOpen(false);
  }

  function applyCustom() {
    if (localFrom && localTo) { onChange(localFrom, localTo, ''); setOpen(false); }
  }

  const label = PRESETS.find(p => p.key === preset)?.label
    ?? `${fmt(from)} — ${fmt(to)}`;

  return (
    <div style={{ position: 'relative' }} ref={ref}>
      <button
        className="dp-trigger"
        onClick={() => setOpen(o => !o)}
      >
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ flexShrink:0 }}>
          <rect x="1" y="2" width="12" height="11" rx="2" stroke="currentColor" strokeWidth="1.5"/>
          <path d="M1 5h12" stroke="currentColor" strokeWidth="1.5"/>
          <path d="M4 1v2M10 1v2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        </svg>
        <span>{label}</span>
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none" style={{ flexShrink:0, opacity:.5 }}>
          <path d="M2 3.5L5 6.5L8 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        </svg>
      </button>

      {open && (
        <div className="dp-dropdown">
          <div className="dp-presets">
            {PRESETS.map(p => (
              <button
                key={p.key}
                className={`dp-preset${preset === p.key ? ' dp-preset-active' : ''}`}
                onClick={() => applyPreset(p.key)}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="dp-divider" />
          <div className="dp-custom">
            <div className="dp-custom-label">Произвольный период</div>
            <div className="dp-custom-row">
              <div className="dp-custom-field">
                <span>С</span>
                <input type="date" value={localFrom} onChange={e => setLF(e.target.value)} />
              </div>
              <div className="dp-custom-field">
                <span>По</span>
                <input type="date" value={localTo} onChange={e => setLT(e.target.value)} />
              </div>
              <button className="dp-apply" onClick={applyCustom}>Применить</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function Dashboard() {
  const [clubs, setClubs]   = useState<Club[]>([]);
  const [clubId, setClubId] = useState('all');
  const [stats, setStats]   = useState<DashboardStats | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [staff, setStaff]   = useState<StaffMember[]>([]);

  const now = new Date();
  const { from: initFrom, to: initTo } = calcPreset('month');
  const [dateFrom, setDateFrom] = useState(initFrom);
  const [dateTo,   setDateTo]   = useState(initTo);
  const [preset,   setPreset]   = useState('month');

  useEffect(() => {
    clubsApi.list().then(setClubs).catch(() => {});
    clubsApi.dashboard().then(setStats).catch(() => {});
    membersApi.list().then(setMembers).catch(() => {});
    staffApi.list().then(setStaff).catch(() => {});
  }, []);

  function handlePeriod(from: string, to: string, p: string) {
    setDateFrom(from); setDateTo(to); setPreset(p);
  }

  // Метрики
  const rev      = stats ? Math.round(stats.monthRevenueCents / 100) : 361060;
  const expenses = Math.round(rev * 0.2);
  const active   = stats?.activeMembers ?? 159;
  const checkins = stats?.checkInsToday ?? 54;
  const expiring = stats?.expiringSoon  ?? 34;
  const weekly   = stats?.weeklyAttendance?.map(d => d.count) ?? [62, 78, 54, 88, 96, 71, 43];
  const visits   = weekly.reduce((a, b) => a + b, 0);
  const avgCheck = active > 0 ? Math.round(rev / active) : 5731;
  const liveNow  = Math.max(1, Math.round(checkins * 0.15));

  const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const newRegs   = members.filter(m => new Date(m.joinedAt) >= thisMonth).length;

  const seg = {
    active:   members.filter(m => m.currentMembership?.status === 'ACTIVE').length,
    expiring: members.filter(m => m.currentMembership?.status === 'EXPIRING').length,
    frozen:   members.filter(m => m.currentMembership?.status === 'FROZEN').length,
    expired:  members.filter(m => m.currentMembership?.status === 'EXPIRED').length,
    none:     members.filter(m => !m.currentMembership).length,
  };
  const segTotal = Object.values(seg).reduce((a, b) => a + b, 0) || 1;

  const cardAmt = Math.round(rev * 0.663);
  const cashAmt = rev - cardAmt;

  const topStaff = staff
    .filter(s => s.isActive)
    .slice(0, 7)
    .map((s, i) => ({ name: s.fullName, role: s.role, revenue: MOCK_REVENUES[i] ?? 5000 }));

  return (
    <div style={{ maxWidth:'none' }}>

      {/* ── Шапка ── */}
      <div className="d-topbar">
        <h1 style={{ margin:0, fontSize:'22px', fontWeight:800, letterSpacing:'-.5px' }}>Рабочий стол</h1>
        <div className="d-controls">
          <select className="input" style={{ width:'auto', fontSize:'13px', padding:'7px 12px' }}
            value={clubId} onChange={e => setClubId(e.target.value)}>
            <option value="all">Все филиалы</option>
            {clubs.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <PeriodPicker from={dateFrom} to={dateTo} preset={preset} onChange={handlePeriod} />
        </div>
      </div>

      {/* ── KPI сетка ── */}
      <div className="d-kpi-grid">
        <KpiCard label="Выручка" value={`₽ ${rev.toLocaleString('ru')}`} accent="var(--lime)" sub="за выбранный период" />
        <KpiCard label="Расходы" value={`₽ ${expenses.toLocaleString('ru')}`} accent="var(--coral)" sub={`${Math.round(expenses/rev*100)}% от выручки`} />
        <KpiCard label="Новых регистраций" numValue={newRegs} sub="за выбранный период" />
        <KpiCard label="Активных клиентов" numValue={active} sub="с действующим абонементом" />
        <KpiCard label="Заканчивается абонементов" numValue={expiring} accent={expiring > 20 ? 'var(--coral)' : 'var(--lime)'} sub="в ближайшие 7 дней" />
        <KpiCard label="Посещений" numValue={visits} sub="за 7 дней" />
        <KpiCard label="Средний чек" value={`₽ ${avgCheck.toLocaleString('ru')}`} sub="по абонементам" />
        <KpiCard label="Сейчас в зале" numValue={liveNow} accent="var(--teal)" live sub="человек" />
      </div>

      {/* ── Графики ── */}
      <div className="d-row2">
        <div className="surf d-panel">
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
            <h3 style={{ margin:0, fontSize:'16px', fontWeight:700 }}>Выручка, ₽</h3>
            <span style={{ color:'var(--muted)', fontSize:'11px', fontFamily:'monospace' }}>7 ДНЕЙ</span>
          </div>
          <WeekChart data={weekly} />
        </div>
        <div className="surf d-panel">
          <h3 style={{ margin:'0 0 20px', fontSize:'16px', fontWeight:700 }}>Тип оплат, ₽</h3>
          <div style={{ display:'flex', flexDirection:'column', gap:'22px' }}>
            <PayBar label="Безналичная" amount={cardAmt} total={rev} color="var(--lime)" />
            <PayBar label="Наличные"    amount={cashAmt} total={rev} color="var(--teal)" />
          </div>
        </div>
      </div>

      {/* ── Топ сотрудников + Доли выручки ── */}
      <div className="d-row2" style={{ marginTop:16 }}>
        <div className="surf d-panel">
          <h3 style={{ margin:'0 0 14px', fontSize:'16px', fontWeight:700 }}>Топ сотрудников</h3>
          <table style={{ width:'100%', borderCollapse:'collapse', fontSize:'13px' }}>
            <thead><tr>
              {['#','ФИО','Сумма'].map(h => (
                <th key={h} style={{ textAlign: h==='Сумма'?'right':'left', color:'var(--muted)', fontSize:'10.5px', fontWeight:700, letterSpacing:'.5px', textTransform:'uppercase', padding:'0 0 12px', borderBottom:'1px solid var(--line)' }}>{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {topStaff.map((s, i) => (
                <tr key={i}>
                  <td style={{ padding:'11px 0', color:'var(--muted)', fontFamily:'monospace', width:'30px' }}>{i+1}</td>
                  <td style={{ padding:'11px 8px' }}>
                    <div style={{ fontWeight:600 }}>{s.name}</div>
                    <div style={{ color:'var(--muted)', fontSize:'11px', marginTop:2 }}>{s.role}</div>
                  </td>
                  <td style={{ padding:'11px 0', textAlign:'right', fontFamily:'monospace', fontWeight:700, color:'var(--lime)', fontSize:'14px' }}>
                    ₽ {s.revenue.toLocaleString('ru')}
                  </td>
                </tr>
              ))}
              {topStaff.length === 0 && (
                <tr><td colSpan={3} style={{ padding:'20px 0', color:'var(--muted)', fontSize:'13px', textAlign:'center' }}>Нет данных</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="surf d-panel">
          <h3 style={{ margin:'0 0 4px', fontSize:'16px', fontWeight:700 }}>Доли выручки</h3>
          <ShareBlock label="Новые"       pct={85} amount={Math.round(rev * .85)} color="var(--lime)" />
          <ShareBlock label="Продление"   pct={15} amount={Math.round(rev * .15)} color="var(--teal)" />
          <ShareBlock label="Возвращение" pct={0}  amount={0}                     color="var(--muted)" />
        </div>
      </div>

      {/* ── Сегменты клиентов ── */}
      <div className="surf d-panel" style={{ marginTop:16 }}>
        <h3 style={{ margin:'0 0 22px', fontSize:'16px', fontWeight:700 }}>
          Сегменты клиентов · <span style={{ color:'var(--muted)', fontFamily:'monospace' }}>{segTotal}</span> всего
        </h3>
        <div className="d-segments">
          <SegBar label="Активные"        count={seg.active}   total={segTotal} color="var(--teal)" />
          <SegBar label="Истекают"        count={seg.expiring} total={segTotal} color="var(--lime)" />
          <SegBar label="Заморожены"      count={seg.frozen}   total={segTotal} color="#7aa2ff" />
          <SegBar label="Истекли"         count={seg.expired}  total={segTotal} color="var(--coral)" />
          <SegBar label="Без абонемента"  count={seg.none}     total={segTotal} color="var(--muted)" />
        </div>
      </div>

    </div>
  );
}
