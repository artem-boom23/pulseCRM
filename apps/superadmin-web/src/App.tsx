import { HashRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom';
import { Tenants } from './sections/Tenants';
import { PlatformAnalytics } from './sections/PlatformAnalytics';
import { Support } from './sections/Support';
import { FeatureFlags } from './sections/FeatureFlags';
import { Infrastructure } from './sections/Infrastructure';

const NAV: [string, string, JSX.Element][] = [
  ['/tenants', 'Арендаторы', <Tenants />],
  ['/analytics', 'Аналитика платформы', <PlatformAnalytics />],
  ['/support', 'Поддержка', <Support />],
  ['/flags', 'Feature Flags', <FeatureFlags />],
  ['/infra', 'Инфраструктура', <Infrastructure />],
];

export function App() {
  return (
    <HashRouter>
      <div className="layout">
        <aside className="side">
          <div className="brand">PULSE · admin</div>
          <nav className="nav">{NAV.map(([p, l]) => <NavLink key={p} to={p} className={({ isActive }) => (isActive ? 'active' : '')}>{l}</NavLink>)}</nav>
        </aside>
        <main className="main">
          <Routes>
            <Route path="/" element={<Navigate to="/tenants" replace />} />
            {NAV.map(([p, , el]) => <Route key={p} path={p} element={el} />)}
          </Routes>
        </main>
      </div>
    </HashRouter>
  );
}
