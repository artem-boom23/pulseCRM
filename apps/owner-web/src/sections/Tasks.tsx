import { useCallback, useEffect, useRef, useState } from 'react';
import { tasksApi, Task } from '../api/tasks.api';
import { staffApi, StaffMember } from '../api/staff.api';
import './tasks.css';

// ── Date helpers ──────────────────────────────────────────────────────────────
function toDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
function dayOf(iso: string) {
  const d = new Date(iso); return toDay(d);
}
function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('ru', { day: 'numeric', month: 'long', year: 'numeric' });
}
function addDays(n: number) {
  const d = new Date(); d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}
function nextMonday() {
  const d = new Date();
  const delta = (8 - d.getDay()) % 7 || 7;
  d.setDate(d.getDate() + delta);
  return d.toISOString().slice(0, 10);
}

function classify(t: Task): 'overdue' | 'today' | 'tomorrow' | 'other' {
  if (!t.dueDate) return 'other';
  const now  = toDay(new Date());
  const due  = dayOf(t.dueDate);
  const diff = (due.getTime() - now.getTime()) / 86400000;
  if (diff < 0)  return 'overdue';
  if (diff === 0) return 'today';
  if (diff === 1) return 'tomorrow';
  return 'other';
}

// ── Reschedule popover ────────────────────────────────────────────────────────
function ReschedulePop({ onPick, onClose }: { onPick: (d: string) => void; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    setTimeout(() => document.addEventListener('mousedown', handler), 0);
    return () => document.removeEventListener('mousedown', handler);
  }, [onClose]);

  return (
    <div className="tk-reschedule-pop" ref={ref}>
      <button className="tk-pop-opt" onClick={() => onPick(addDays(1))}>Завтра</button>
      <button className="tk-pop-opt" onClick={() => onPick(addDays(3))}>Через 3 дня</button>
      <button className="tk-pop-opt" onClick={() => onPick(addDays(7))}>Через неделю</button>
      <button className="tk-pop-opt" onClick={() => onPick(nextMonday())}>В следующий понедельник</button>
      <div className="tk-pop-divider" />
      <div className="tk-pop-custom">
        <label>Выбрать дату</label>
        <input
          type="date"
          className="tk-pop-date"
          min={addDays(1)}
          onChange={e => { if (e.target.value) { onPick(e.target.value); } }}
        />
      </div>
    </div>
  );
}

// ── Task card ─────────────────────────────────────────────────────────────────
function TaskCard({ task, onDone, onDelete, onReschedule }: {
  task: Task;
  onDone: (id: string) => void;
  onDelete: (id: string) => void;
  onReschedule: (id: string, date: string) => void;
}) {
  const [showReschedule, setShowReschedule] = useState(false);
  const cls = task.dueDate ? classify(task) : 'other';
  const dateColor = cls === 'overdue' ? 'tk-date-overdue' : cls === 'today' ? 'tk-date-today' : 'tk-date-future';

  return (
    <div className={`tk-card${cls === 'overdue' && !task.isDone ? ' tk-card-overdue' : ''}`}>
      {/* Title + checkbox */}
      <div className="tk-card-top">
        <span className="tk-card-title" style={task.isDone ? { textDecoration: 'line-through', opacity: .5 } : {}}>
          {task.title}
        </span>
        <button
          className={`tk-checkbox${task.isDone ? ' tk-checkbox-done' : ''}`}
          onClick={() => onDone(task.id)}
          title={task.isDone ? 'Снять отметку' : 'Выполнить'}
        >
          {task.isDone && <div className="tk-checkbox-check" />}
        </button>
      </div>

      {/* Date + assignee */}
      <div className="tk-card-meta">
        {task.dueDate && (
          <span className={`tk-date ${dateColor}`}>{fmtDate(task.dueDate)}</span>
        )}
        {task.dueDate && task.assignee && <span className="tk-separator">·</span>}
        {task.assignee && (
          <span className="tk-assignee">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>
            </svg>
            {task.assignee.fullName}
          </span>
        )}
      </div>

      {/* Description */}
      {task.description && <p className="tk-desc">{task.description}</p>}

      {/* Actions */}
      <div className="tk-actions">
        <button
          className={task.isDone ? 'tk-btn tk-btn-undone' : 'tk-btn tk-btn-done'}
          onClick={() => onDone(task.id)}
        >
          {task.isDone ? '↩ Вернуть' : '✓ Выполнить'}
        </button>

        {!task.isDone && (
          <div className="tk-reschedule-wrap">
            <button
              className="tk-btn tk-btn-move"
              onClick={() => setShowReschedule(v => !v)}
            >
              📅 Перенести
            </button>
            {showReschedule && (
              <ReschedulePop
                onPick={d => { onReschedule(task.id, d); setShowReschedule(false); }}
                onClose={() => setShowReschedule(false)}
              />
            )}
          </div>
        )}

        <button
          className="tk-btn tk-btn-delete"
          onClick={() => onDelete(task.id)}
        >
          🗑 Удалить
        </button>
      </div>
    </div>
  );
}

// ── Column ────────────────────────────────────────────────────────────────────
function Column({ title, badgeClass, tasks, sub, onDone, onDelete, onReschedule }: {
  title: string;
  badgeClass: string;
  tasks: Task[];
  sub?: string;
  onDone: (id: string) => void;
  onDelete: (id: string) => void;
  onReschedule: (id: string, d: string) => void;
}) {
  return (
    <div className="tk-col">
      <div className="tk-col-head">
        <span className="tk-col-title">{title}</span>
        {tasks.length > 0 && (
          <span className={`tk-col-badge ${badgeClass}`}>{tasks.length}</span>
        )}
        {sub && <span className="tk-col-sub">{sub}</span>}
      </div>
      {tasks.length === 0 ? (
        <div className="tk-col-empty">Ничего не найдено</div>
      ) : (
        <div className="tk-cards">
          {tasks.map(t => (
            <TaskCard
              key={t.id}
              task={t}
              onDone={onDone}
              onDelete={onDelete}
              onReschedule={onReschedule}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ── Create modal ──────────────────────────────────────────────────────────────
function CreateModal({ staff, onClose, onCreated }: { staff: StaffMember[]; onClose: () => void; onCreated: () => void }) {
  const [form, setForm] = useState({ assigneeId: '', title: '', description: '', dueDate: '' });
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.assigneeId || !form.title) return;
    setBusy(true);
    try {
      await tasksApi.create({
        assigneeId: form.assigneeId,
        title: form.title,
        description: form.description || undefined,
        dueDate: form.dueDate || undefined,
      });
      onCreated();
    } catch {} finally { setBusy(false); }
  };

  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h2>Новая задача</h2>
        <form onSubmit={submit}>
          <div className="field">
            <label>Название</label>
            <input className="input" required placeholder="Что нужно сделать?" value={form.title} onChange={e => set('title', e.target.value)} />
          </div>
          <div className="field">
            <label>Назначить сотруднику</label>
            <select className="input" required value={form.assigneeId} onChange={e => set('assigneeId', e.target.value)}>
              <option value="">— выберите сотрудника —</option>
              {staff.filter(s => s.isActive).map(s => (
                <option key={s.id} value={s.id}>{s.fullName}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Срок выполнения</label>
            <input className="input" type="date" value={form.dueDate} onChange={e => set('dueDate', e.target.value)} />
          </div>
          <div className="field">
            <label>Описание <span style={{ color: 'var(--muted)', fontWeight: 400 }}>(необязательно)</span></label>
            <textarea className="input" rows={3} value={form.description} onChange={e => set('description', e.target.value)} style={{ resize: 'vertical' }} />
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Отмена</button>
            <button type="submit" className="btn btn-primary" disabled={busy || !form.assigneeId || !form.title}>
              {busy ? 'Создание…' : 'Создать задачу'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────
export function Tasks() {
  const [tasks, setTasks]     = useState<Task[]>([]);
  const [staff, setStaff]     = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try { setTasks(await tasksApi.all()); }
    catch { setTasks([]); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { staffApi.list().then(setStaff).catch(() => {}); }, []);

  const handleDone = async (id: string) => { await tasksApi.toggle(id); load(); };
  const handleDelete = async (id: string) => {
    if (!confirm('Удалить задачу?')) return;
    await tasksApi.remove(id); load();
  };
  const handleReschedule = async (id: string, dueDate: string) => {
    await tasksApi.reschedule(id, dueDate); load();
  };

  // Bucket by date
  const overdue  = tasks.filter(t => classify(t) === 'overdue' && !t.isDone);
  const todayAll = tasks.filter(t => classify(t) === 'today');
  const todayPending = todayAll.filter(t => !t.isDone);
  const todayDone    = todayAll.filter(t => t.isDone).length;
  const tomorrow = tasks.filter(t => classify(t) === 'tomorrow' && !t.isDone);

  const sharedProps = { onDone: handleDone, onDelete: handleDelete, onReschedule: handleReschedule };

  return (
    <div>
      <div className="sec-head">
        <h1>Задачи</h1>
        <div className="sec-head-actions">
          <button className="btn btn-primary btn-sm" onClick={() => setShowCreate(true)}>+ Создать задачу</button>
        </div>
      </div>

      {loading ? (
        <div className="loading-center"><div className="spinner" /></div>
      ) : (
        <div className="tk-board">
          <Column
            title="Просроченные задачи"
            badgeClass="tk-col-badge-red"
            tasks={overdue}
            {...sharedProps}
          />
          <Column
            title="Сегодня"
            badgeClass="tk-col-badge-lime"
            tasks={todayPending}
            sub={`Уже выполнено: ${todayDone}`}
            {...sharedProps}
          />
          <Column
            title="Завтра"
            badgeClass="tk-col-badge-muted"
            tasks={tomorrow}
            {...sharedProps}
          />
        </div>
      )}

      {showCreate && (
        <CreateModal staff={staff} onClose={() => setShowCreate(false)} onCreated={() => { setShowCreate(false); load(); }} />
      )}
    </div>
  );
}
