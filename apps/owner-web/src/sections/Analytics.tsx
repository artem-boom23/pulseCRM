import { useEffect, useState } from 'react';
import { clubsApi } from '../api/clubs.api';
import { membersApi } from '../api/members.api';
import { DashboardStats, MembershipStatus } from '@pulse/shared';

function fmtPrice(c: number) { return `₽ ${(c/100).toLocaleString('ru')}`; }

export function Analytics() {
  const [stats, setStats]   = useState<DashboardStats | null>(null);
  const [counts, setCounts] = useState({ active:0, expiring:0, frozen:0, expired:0, noMs:0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([clubsApi.dashboard(), membersApi.list()])
      .then(([s, members]) => {
        setStats(s);
        const c = { active:0, expiring:0, frozen:0, expired:0, noMs:0 };
        members.forEach(m => {
          const st = m.currentMembership?.status;
          if (!st) c.noMs++;
          else if (st === MembershipStatus.ACTIVE) c.active++;
          else if (st === MembershipStatus.EXPIRING) c.expiring++;
          else if (st === MembershipStatus.FROZEN) c.frozen++;
          else c.expired++;
        });
        setCounts(c);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const week = stats?.weeklyAttendance ?? [];
  const maxWeek = Math.max(...week.map(d => d.count), 1);
  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  const segments = [
    { label:'Активные',  value:counts.active,   color:'#36e6c6' },
    { label:'Истекают',  value:counts.expiring,  color:'#d8fb2e' },
    { label:'Заморожены',value:counts.frozen,    color:'#7aa2ff' },
    { label:'Истекли',   value:counts.expired,   color:'#ff5b39' },
    { label:'Без абонемента', value:counts.noMs, color:'#535c64' },
  ];

  return (
    <div>
      <div className="sec-head"><h1>Аналитика</h1></div>

      {loading ? (
        <div className="loading-center"><div className="spinner" /></div>
      ) : (
        <>
          {/* KPI row */}
          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-val" style={{ color:'var(--teal)' }}>{stats?.activeMembers ?? 0}</div>
              <div className="kpi-lbl">Активных клиентов</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-val">{stats?.checkInsToday ?? 0}</div>
              <div className="kpi-lbl">Визитов сегодня</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-val" style={{ color:'var(--lime)' }}>{stats ? fmtPrice(stats.monthRevenueCents) : '—'}</div>
              <div className="kpi-lbl">Выручка месяца</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-val" style={{ color:stats && stats.expiringSoon > 5 ? 'var(--coral)' : 'inherit' }}>{stats?.expiringSoon ?? 0}</div>
              <div className="kpi-lbl">Истекают (7 дней)</div>
            </div>
          </div>

          <div style={{ display:'grid', gridTemplateColumns:'1.4fr 1fr', gap:'16px', marginBottom:'20px' }}>
            {/* Посещаемость */}
            <div style={{ background:'var(--panel)', border:'1px solid var(--line)', borderRadius:'16px', padding:'22px' }}>
              <div className="divider-label" style={{ marginTop:0 }}>Посещаемость · 7 дней</div>
              {week.length > 0 ? (
                <div className="week-chart">
                  {week.map((d, i) => (
                    <div key={i} className="wc-col">
                      <div className="wc-bar-wrap">
                        <div className="wc-bar" style={{ height:`${Math.max(4, (d.count / maxWeek) * 80)}px` }} />
                      </div>
                      <div className="wc-day">{d.day}</div>
                      <div style={{ color:'var(--muted)', fontSize:'10px', fontFamily:'monospace' }}>{d.count}</div>
                    </div>
                  ))}
                </div>
              ) : <div style={{ color:'var(--muted)', fontSize:'13px', padding:'20px 0' }}>Нет данных</div>}
            </div>

            {/* Структура базы */}
            <div style={{ background:'var(--panel)', border:'1px solid var(--line)', borderRadius:'16px', padding:'22px' }}>
              <div className="divider-label" style={{ marginTop:0 }}>Структура базы · {total} клиентов</div>
              <div style={{ display:'flex', flexDirection:'column', gap:'10px', marginTop:'4px' }}>
                {segments.filter(s => s.value > 0).map(s => (
                  <div key={s.label}>
                    <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'5px' }}>
                      <span style={{ fontSize:'12.5px', fontWeight:600 }}>{s.label}</span>
                      <span style={{ fontFamily:'monospace', fontSize:'12px', color:'var(--muted)' }}>
                        {s.value} · {total > 0 ? Math.round(s.value / total * 100) : 0}%
                      </span>
                    </div>
                    <div className="progress">
                      <div className="progress-fill" style={{ width:`${total > 0 ? s.value / total * 100 : 0}%`, background:s.color }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
