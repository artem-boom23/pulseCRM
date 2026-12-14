import { useCallback, useEffect, useState } from 'react';
import { ClassSession } from '@pulse/shared';
import { classesApi } from '../api/classes.api';
import { staffApi, StaffMember } from '../api/staff.api';

const DAYS_RU = ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];

function monday(offset = 0): Date {
  const d = new Date(); const day = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - day + offset * 7); d.setHours(0, 0, 0, 0); return d;
}

function weekDays(offset = 0) {
  const mon = monday(offset);
  return Array.from({ length: 7 }, (_, i) => { const d = new Date(mon); d.setDate(d.getDate() + i); return d; });
}

function fmt(iso: string) {
  const d = new Date(iso); return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
}

function fmtDay(d: Date) { return d.toLocaleDateString('ru', { day:'numeric', month:'short' }); }

function sessionTopPct(startIso: string, minH = 6, maxH = 22) {
  const d = new Date(startIso);
  return ((d.getHours() + d.getMinutes()/60 - minH) / (maxH - minH)) * 100;
}

function sessionHeightPct(startIso: string, endIso: string, minH = 6, maxH = 22) {
  const dur = (new Date(endIso).getTime() - new Date(startIso).getTime()) / 3600000;
  return (dur / (maxH - minH)) * 100;
}

export function Schedule() {
  const [weekOffset, setWeekOffset] = useState(0);
  const [sessions, setSessions] = useState<ClassSession[]>([]);
  const [trainers, setTrainers] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [newDay, setNewDay] = useState<string>('');
  const [detailSession, setDetailSession] = useState<ClassSession | null>(null);

  const days = weekDays(weekOffset);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const from = days[0].toISOString();
      const to = new Date(days[6]); to.setHours(23, 59, 59, 999);
      setSessions(await classesApi.schedule(from, to.toISOString()));
    } catch { setSessions([]); }
    finally { setLoading(false); }
  }, [weekOffset]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { staffApi.list().then(s => setTrainers(s.filter(u => u.role === 'TRAINER'))).catch(() => {}); }, []);

  const deleteSession = async (id: string) => {
    if (!confirm('Удалить занятие?')) return;
    try { await classesApi.delete(id); setDetailSession(null); load(); } catch {}
  };

  const COLORS = ['#d8fb2e','#36e6c6','#7aa2ff','#d98cff','#ff9f3f','#ff5b39'];
  const titleColors = new Map<string, string>();
  sessions.forEach(s => {
    if (!titleColors.has(s.title)) titleColors.set(s.title, COLORS[titleColors.size % COLORS.length]);
  });

  const today = new Date(); today.setHours(0,0,0,0);

  return (
    <div>
      <div className="sec-head">
        <h1>Расписание</h1>
        <div className="sec-head-actions">
          <button className="btn btn-ghost btn-sm" onClick={() => setWeekOffset(w => w - 1)}>‹ Нед.</button>
          <button className="btn btn-ghost btn-sm" onClick={() => setWeekOffset(0)}>Сегодня</button>
          <button className="btn btn-ghost btn-sm" onClick={() => setWeekOffset(w => w + 1)}>Нед. ›</button>
          <button className="btn btn-primary btn-sm" onClick={() => { setNewDay(''); setShowNew(true); }}>+ Занятие</button>
        </div>
      </div>

      {/* Неделя */}
      <div style={{ display:'grid', gridTemplateColumns:`60px repeat(7, 1fr)`, border:'1px solid var(--line)', borderRadius:'16px', overflow:'hidden', background:'var(--panel)' }}>
        {/* Заголовки дней */}
        <div style={{ borderBottom:'1px solid var(--line)', borderRight:'1px solid var(--line)', padding:'12px 0' }} />
        {days.map((d, i) => {
          const isToday = d.getTime() === today.getTime();
          return (
            <div key={i} style={{
              borderBottom:'1px solid var(--line)', borderRight: i < 6 ? '1px solid var(--line)' : undefined,
              padding:'10px 8px', textAlign:'center',
              background: isToday ? 'rgba(216,251,46,.06)' : undefined,
            }}>
              <div style={{ color:'var(--muted)', fontSize:'11px', fontWeight:700, textTransform:'uppercase' }}>{DAYS_RU[i]}</div>
              <div style={{ fontWeight:isToday?800:600, fontSize:'16px', color: isToday?'var(--lime)':'var(--text)' }}>{d.getDate()}</div>
              <div style={{ color:'var(--muted)', fontSize:'10px' }}>{fmtDay(d)}</div>
            </div>
          );
        })}

        {/* Тело */}
        <div style={{ borderRight:'1px solid var(--line)', padding:'0 8px' }}>
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} style={{ height:'60px', borderBottom: i < 7 ? '1px solid var(--line)' : undefined,
              display:'flex', alignItems:'flex-start', paddingTop:'4px',
              fontFamily:'monospace', fontSize:'11px', color:'var(--muted)' }}>
              {String(i + 8).padStart(2,'0')}:00
            </div>
          ))}
        </div>
        {days.map((day, di) => {
          const dayStr = day.toISOString().slice(0, 10);
          const daySessions = sessions.filter(s => s.startsAt.slice(0, 10) === dayStr);
          const isToday = day.getTime() === today.getTime();
          return (
            <div key={di} style={{
              borderRight: di < 6 ? '1px solid var(--line)' : undefined,
              position:'relative', height:'480px',
              background: isToday ? 'rgba(216,251,46,.03)' : undefined,
              cursor:'pointer',
            }}
              onClick={() => { setNewDay(dayStr); setShowNew(true); }}
            >
              {loading ? null : daySessions.map(ss => {
                const top = sessionTopPct(ss.startsAt, 8, 16);
                const height = sessionHeightPct(ss.startsAt, ss.endsAt, 8, 16);
                const col = titleColors.get(ss.title) ?? '#d8fb2e';
                const full = ss.spotsLeft === 0;
                return (
                  <div key={ss.id}
                    onClick={e => { e.stopPropagation(); setDetailSession(ss); }}
                    style={{
                      position:'absolute', left:'4px', right:'4px',
                      top:`${top}%`, height:`${Math.max(height, 6)}%`,
                      background: col + '22', border:`1px solid ${col}55`,
                      borderRadius:'8px', padding:'4px 7px', overflow:'hidden', cursor:'pointer',
                      borderLeft:`3px solid ${col}`,
                      opacity: full ? 0.7 : 1,
                    }}>
                    <div style={{ fontSize:'11px', fontWeight:700, color:col, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{ss.title}</div>
                    <div style={{ fontSize:'10px', color:'var(--muted)' }}>{fmt(ss.startsAt)} · {ss.bookedCount}/{ss.capacity}</div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Модал — новое занятие */}
      {showNew && (
        <NewSessionModal
          trainers={trainers}
          defaultDate={newDay}
          onClose={() => setShowNew(false)}
          onCreated={() => { setShowNew(false); load(); }}
        />
      )}

      {/* Боковая панель — деталь занятия */}
      {detailSession && (
        <div className="modal-bg" onClick={() => setDetailSession(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>{detailSession.title}</h2>
            <div style={{ color:'var(--muted)', marginBottom:'16px', fontSize:'14px' }}>
              {fmt(detailSession.startsAt)} – {fmt(detailSession.endsAt)} · {detailSession.trainerName ?? 'Тренер не назначен'}
            </div>
            <div style={{ display:'flex', gap:'12px', marginBottom:'16px' }}>
              <div style={{ flex:1, background:'var(--bg)', borderRadius:'12px', padding:'14px', textAlign:'center' }}>
                <div style={{ fontFamily:'monospace', fontSize:'22px', fontWeight:700 }}>{detailSession.bookedCount}</div>
                <div style={{ color:'var(--muted)', fontSize:'12px' }}>записано</div>
              </div>
              <div style={{ flex:1, background:'var(--bg)', borderRadius:'12px', padding:'14px', textAlign:'center' }}>
                <div style={{ fontFamily:'monospace', fontSize:'22px', fontWeight:700 }}>{detailSession.spotsLeft}</div>
                <div style={{ color:'var(--muted)', fontSize:'12px' }}>свободно</div>
              </div>
              <div style={{ flex:1, background:'var(--bg)', borderRadius:'12px', padding:'14px', textAlign:'center' }}>
                <div style={{ fontFamily:'monospace', fontSize:'22px', fontWeight:700 }}>{detailSession.capacity}</div>
                <div style={{ color:'var(--muted)', fontSize:'12px' }}>вместимость</div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-danger btn-sm" onClick={() => deleteSession(detailSession.id)}>Удалить</button>
              <button className="btn btn-ghost" onClick={() => setDetailSession(null)}>Закрыть</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function NewSessionModal({ trainers, defaultDate, onClose, onCreated }: {
  trainers: StaffMember[]; defaultDate: string; onClose: () => void; onCreated: () => void;
}) {
  const [form, setForm] = useState({
    title: '', date: defaultDate || new Date().toISOString().slice(0,10),
    startTime: '18:00', endTime: '19:00', capacity: '15', trainerId: '',
  });
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    try {
      await classesApi.create({
        title: form.title,
        startsAt: `${form.date}T${form.startTime}:00.000Z`,
        endsAt: `${form.date}T${form.endTime}:00.000Z`,
        capacity: Number(form.capacity),
        trainerId: form.trainerId || undefined,
      });
      onCreated();
    } catch {}
    finally { setBusy(false); }
  };

  const f = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(p => ({ ...p, [k]: e.target.value }));

  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h2>Новое занятие</h2>
        <form onSubmit={submit}>
          <div className="field"><label>Название</label><input className="input" required placeholder="Йога, Бокс, Функционалка…" value={form.title} onChange={f('title')} /></div>
          <div className="form-row">
            <div className="field"><label>Дата</label><input className="input" type="date" required value={form.date} onChange={f('date')} /></div>
            <div className="field"><label>Вместимость</label><input className="input" type="number" min="1" required value={form.capacity} onChange={f('capacity')} /></div>
          </div>
          <div className="form-row">
            <div className="field"><label>Начало</label><input className="input" type="time" required value={form.startTime} onChange={f('startTime')} /></div>
            <div className="field"><label>Конец</label><input className="input" type="time" required value={form.endTime} onChange={f('endTime')} /></div>
          </div>
          <div className="field">
            <label>Тренер (необязательно)</label>
            <select className="input" value={form.trainerId} onChange={f('trainerId')}>
              <option value="">— без тренера —</option>
              {trainers.map(t => <option key={t.id} value={t.id}>{t.fullName}</option>)}
            </select>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Отмена</button>
            <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Создание…' : 'Создать'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
