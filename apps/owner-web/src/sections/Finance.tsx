import { useEffect, useState } from 'react';
import { membersApi } from '../api/members.api';
import { plansApi } from '../api/plans.api';
import { clubsApi } from '../api/clubs.api';
import { Member, Plan, DashboardStats } from '@pulse/shared';

function fmtPrice(c: number) { return `₽ ${(c/100).toLocaleString('ru')}`; }
function fmtDate(d: string)  { return new Date(d).toLocaleDateString('ru', { day:'numeric', month:'short', year:'numeric' }); }

export function Finance() {
  const [stats, setStats]     = useState<DashboardStats | null>(null);
  const [plans, setPlans]     = useState<Plan[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([clubsApi.dashboard(), plansApi.list(true), membersApi.list()])
      .then(([s, p, m]) => { setStats(s); setPlans(p); setMembers(m); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const activeMemberships = members.filter(m => m.currentMembership?.status === 'ACTIVE');
  const expiring = members.filter(m => m.currentMembership?.status === 'EXPIRING');
  const totalDebt = expiring.length;

  return (
    <div>
      <div className="sec-head"><h1>Финансы</h1></div>

      {loading ? (
        <div className="loading-center"><div className="spinner" /></div>
      ) : (
        <>
          {/* KPI */}
          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-val" style={{ color:'var(--lime)' }}>{stats ? fmtPrice(stats.monthRevenueCents) : '—'}</div>
              <div className="kpi-lbl">Выручка за месяц</div>
              <div className="kpi-delta">из продажи абонементов</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-val">{activeMemberships.length}</div>
              <div className="kpi-lbl">Активных абонементов</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-val" style={{ color: totalDebt > 0 ? 'var(--coral)' : 'inherit' }}>{totalDebt}</div>
              <div className="kpi-lbl">Истекают скоро</div>
              <div className="kpi-delta" style={{ color:'var(--coral)' }}>требуют продления</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-val">{plans.filter(p => p.isActive).length}</div>
              <div className="kpi-lbl">Активных тарифов</div>
            </div>
          </div>

          {/* Тарифы */}
          <h2 style={{ fontSize:'18px', fontWeight:800, marginBottom:'14px' }}>Тарифы</h2>
          <div className="tbl-wrap" style={{ marginBottom:'28px' }}>
            <table className="tbl">
              <thead><tr><th>Название</th><th>Цена</th><th>Срок</th><th>Визиты</th><th>Статус</th></tr></thead>
              <tbody>
                {plans.map(p => (
                  <tr key={p.id}>
                    <td style={{ fontWeight:600 }}>{p.name}</td>
                    <td style={{ fontFamily:'monospace', fontWeight:700, color:'var(--lime)' }}>{fmtPrice(p.priceCents)}</td>
                    <td>{p.durationDays} дней</td>
                    <td>{p.visitLimit ?? '∞'}</td>
                    <td>{p.isActive ? <span className="badge badge-active">Активен</span> : <span className="badge badge-inactive">Отключён</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Истекающие — приоритет для обзвона */}
          {expiring.length > 0 && (
            <>
              <h2 style={{ fontSize:'18px', fontWeight:800, marginBottom:'14px', color:'var(--coral)' }}>
                Истекают — обзвон ({expiring.length})
              </h2>
              <div className="tbl-wrap">
                <table className="tbl">
                  <thead><tr><th>Клиент</th><th>Телефон</th><th>Тариф</th><th>Истекает</th></tr></thead>
                  <tbody>
                    {expiring.map(m => (
                      <tr key={m.id}>
                        <td style={{ fontWeight:600 }}>{m.fullName}</td>
                        <td style={{ color:'var(--muted)' }}>{m.phone}</td>
                        <td>{m.currentMembership?.planName}</td>
                        <td style={{ color:'var(--coral)', fontWeight:600, fontFamily:'monospace' }}>
                          {m.currentMembership ? fmtDate(m.currentMembership.endDate) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
