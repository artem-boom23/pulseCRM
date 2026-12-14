import { useEffect, useState } from 'react';
import { HashRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/auth.context';
import { Dashboard }  from './sections/Dashboard';
import { Schedule }   from './sections/Schedule';
import Leads         from './sections/Leads';
import { Members }    from './sections/Members';
import { Finance }    from './sections/Finance';
import { Staff }      from './sections/Staff';
import { Analytics }  from './sections/Analytics';
import { Settings }   from './sections/Settings';
import { Reception }  from './sections/Reception';
import { Tasks }      from './sections/Tasks';
import { Login }      from './sections/Login';
import { tasksApi }   from './api/tasks.api';
import { leadsApi }   from './api/leads.api';

interface NavItem {
  path: string;
  label: string;
  Component: React.ComponentType;
  badge?: number;
}

function Shell() {
  const { user, loading, logout } = useAuth();
  const [overdueTasks, setOverdueTasks] = useState(0);
  const [leadsCount, setLeadsCount]     = useState(0);

  useEffect(() => {
    if (!user) return;
    tasksApi.all({ done: false })
      .then(tasks => setOverdueTasks(tasks.filter(t => t.dueDate && new Date(t.dueDate) < new Date()).length))
      .catch(() => {});
    leadsApi.all()
      .then(ls => setLeadsCount(ls.filter(l => l.stage === 'NEW' || l.stage === 'NO_RESPONSE').length))
      .catch(() => {});
  }, [user]);

  if (loading) return (
    <div style={{ height:'100vh', display:'grid', placeItems:'center', background:'var(--bg)' }}>
      <div className="spinner" />
    </div>
  );
  if (!user) return <Login />;

  const NAV: NavItem[] = [
    { path:'/dashboard', label:'Рабочий стол', Component: Dashboard },
    { path:'/leads',     label:'Заявки',        Component: Leads,     badge: leadsCount },
    { path:'/members',   label:'Клиенты',       Component: Members },
    { path:'/tasks',     label:'Задачи',         Component: Tasks,     badge: overdueTasks },
    { path:'/schedule',  label:'Расписание',     Component: Schedule },
    { path:'/staff',     label:'Сотрудники',     Component: Staff },
    { path:'/analytics', label:'Отчёты',         Component: Analytics },
    { path:'/finance',   label:'Касса',          Component: Finance },
    { path:'/reception', label:'Ресепшен',       Component: Reception },
    { path:'/settings',  label:'Настройки',      Component: Settings },
  ];

  return (
    <div className="layout">
      <aside className="side">
        <div className="brand" style={{ display:'flex', alignItems:'center', gap:'8px' }}>
          <div style={{ width:32, height:32, borderRadius:'9px', background:'var(--lime)', display:'grid', placeItems:'center', fontWeight:'800', color:'var(--bg)', fontSize:'16px', flexShrink:0 }}>P</div>
          PULSE
        </div>

        <nav className="nav">
          {NAV.map(({ path, label, badge }) => (
            <NavLink key={path} to={path} className={({ isActive }) => isActive ? 'active' : ''}>
              <span style={{ flex:1 }}>{label}</span>
              {badge !== undefined && badge > 0 && (
                <span style={{
                  background:'var(--coral)', color:'#fff', borderRadius:'10px',
                  padding:'1px 7px', fontSize:'11px', fontWeight:800, lineHeight:'18px',
                  minWidth:18, textAlign:'center',
                }}>
                  {badge > 99 ? '99+' : badge}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div style={{ marginTop:'auto', padding:'12px 14px', borderTop:'1px solid var(--line)' }}>
          <div style={{ fontSize:'13px', fontWeight:600, marginBottom:2 }}>{user.fullName}</div>
          <div style={{ fontSize:'11px', color:'var(--muted)', marginBottom:8 }}>{user.role}</div>
          <button onClick={logout} style={{ background:'none', border:'none', color:'var(--muted)', fontSize:'12px', cursor:'pointer', padding:0 }}>
            Выйти
          </button>
        </div>
      </aside>

      <main className="main">
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          {NAV.map(({ path, Component }) => (
            <Route key={path} path={path} element={<Component />} />
          ))}
        </Routes>
      </main>
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <Shell />
      </HashRouter>
    </AuthProvider>
  );
}
