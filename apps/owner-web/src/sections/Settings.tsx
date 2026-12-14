import { useEffect, useState } from 'react';
import { Plan } from '@pulse/shared';
import { plansApi } from '../api/plans.api';
import { clubsApi } from '../api/clubs.api';
import { Club } from '@pulse/shared';

function fmtPrice(c: number) { return (c / 100).toLocaleString('ru'); }

export function Settings() {
  const [plans, setPlans]   = useState<Plan[]>([]);
  const [clubs, setClubs]   = useState<Club[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [editPlan, setEditPlan] = useState<Plan | null>(null);

  const load = () => {
    setLoading(true);
    Promise.all([plansApi.list(true), clubsApi.list()])
      .then(([p, c]) => { setPlans(p); setClubs(c); })
      .catch(() => {})
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const togglePlan = async (p: Plan) => {
    try { await plansApi.update(p.id, { isActive: !p.isActive }); load(); }
    catch {}
  };

  return (
    <div>
      <div className="sec-head"><h1>Настройки</h1></div>

      {loading ? (
        <div className="loading-center"><div className="spinner" /></div>
      ) : (
        <>
          {/* Тарифы */}
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'14px' }}>
            <h2 style={{ fontSize:'18px', fontWeight:800 }}>Тарифы абонементов</h2>
            <button className="btn btn-primary btn-sm" onClick={() => setShowNew(true)}>+ Новый тариф</button>
          </div>
          <div className="tbl-wrap" style={{ marginBottom:'32px' }}>
            <table className="tbl">
              <thead><tr><th>Название</th><th>Цена</th><th>Срок</th><th>Визиты</th><th>Статус</th><th></th></tr></thead>
              <tbody>
                {plans.map(p => (
                  <tr key={p.id}>
                    <td style={{ fontWeight:600 }}>{p.name}</td>
                    <td style={{ fontFamily:'monospace', fontWeight:700 }}>₽ {fmtPrice(p.priceCents)}</td>
                    <td>{p.durationDays} дн.</td>
                    <td>{p.visitLimit ?? '∞'}</td>
                    <td>{p.isActive ? <span className="badge badge-active">Активен</span> : <span className="badge badge-inactive">Отключён</span>}</td>
                    <td>
                      <div className="tbl-actions">
                        <button className="btn btn-ghost btn-sm" onClick={() => setEditPlan(p)}>Изменить</button>
                        <button className={`btn btn-sm ${p.isActive ? 'btn-danger' : 'btn-teal'}`} onClick={() => togglePlan(p)}>
                          {p.isActive ? 'Откл.' : 'Вкл.'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Филиалы */}
          <h2 style={{ fontSize:'18px', fontWeight:800, marginBottom:'14px' }}>Филиалы</h2>
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Название</th><th>Адрес</th><th>Часовой пояс</th></tr></thead>
              <tbody>
                {clubs.map(c => (
                  <tr key={c.id}>
                    <td style={{ fontWeight:600 }}>{c.name}</td>
                    <td style={{ color:'var(--muted)' }}>{(c as any).address ?? '—'}</td>
                    <td style={{ fontFamily:'monospace', fontSize:'12px', color:'var(--muted)' }}>{(c as any).timezone ?? 'Europe/Moscow'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {showNew && <PlanModal onClose={() => setShowNew(false)} onSaved={() => { setShowNew(false); load(); }} />}
      {editPlan && <PlanModal plan={editPlan} onClose={() => setEditPlan(null)} onSaved={() => { setEditPlan(null); load(); }} />}
    </div>
  );
}

function PlanModal({ plan, onClose, onSaved }: { plan?: Plan; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({
    name: plan?.name ?? '',
    price: plan ? String(plan.priceCents / 100) : '',
    days: plan ? String(plan.durationDays) : '30',
    visits: plan?.visitLimit ? String(plan.visitLimit) : '',
  });
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    const data = {
      name: form.name,
      priceCents: Math.round(Number(form.price) * 100),
      durationDays: Number(form.days),
      visitLimit: form.visits ? Number(form.visits) : undefined,
    };
    try {
      if (plan) await plansApi.update(plan.id, data);
      else await plansApi.create(data as any);
      onSaved();
    } catch {}
    finally { setBusy(false); }
  };

  const f = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setForm(p => ({ ...p, [k]: e.target.value }));

  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h2>{plan ? 'Изменить тариф' : 'Новый тариф'}</h2>
        <form onSubmit={submit}>
          <div className="field"><label>Название</label><input className="input" required placeholder="Старт, Безлимит, Премиум…" value={form.name} onChange={f('name')} /></div>
          <div className="form-row">
            <div className="field"><label>Цена (₽)</label><input className="input" type="number" min="0" required placeholder="3990" value={form.price} onChange={f('price')} /></div>
            <div className="field"><label>Срок (дней)</label><input className="input" type="number" min="1" required value={form.days} onChange={f('days')} /></div>
          </div>
          <div className="field"><label>Лимит визитов (пусто = безлимит)</label><input className="input" type="number" min="1" placeholder="8" value={form.visits} onChange={f('visits')} /></div>
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Отмена</button>
            <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Сохранение…' : 'Сохранить'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
