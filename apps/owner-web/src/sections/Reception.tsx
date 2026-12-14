import { useCallback, useEffect, useState } from 'react';
import { checkinsWebApi, CheckInRecord } from '../api/checkins.api';
import { membersApi } from '../api/members.api';
import { Member } from '@pulse/shared';

function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' });
}
function timeInClub(entered: string) {
  const mins = Math.floor((Date.now() - new Date(entered).getTime()) / 60000);
  if (mins < 60) return `${mins} мин`;
  return `${Math.floor(mins / 60)} ч ${mins % 60} мин`;
}
function avatar(name: string) {
  const colors = ['#d8fb2e','#36e6c6','#7aa2ff','#d98cff','#ff9f3f'];
  let h = 0; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) & 0xffffff;
  const col = colors[h % colors.length];
  const ini = name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  return { col, ini };
}

export function Reception() {
  const [inside, setInside]         = useState<CheckInRecord[]>([]);
  const [loading, setLoading]       = useState(true);
  const [search, setSearch]         = useState('');
  const [results, setResults]       = useState<Member[]>([]);
  const [searching, setSearching]   = useState(false);
  const [showResults, setShowResults] = useState(false);

  const load = useCallback(async () => {
    try { setInside(await checkinsWebApi.inside()); }
    catch { setInside([]); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [load]);

  const handleSearch = async (q: string) => {
    setSearch(q);
    if (q.length < 2) { setResults([]); setShowResults(false); return; }
    setSearching(true);
    setShowResults(true);
    try { setResults(await membersApi.list(q)); }
    catch { setResults([]); }
    finally { setSearching(false); }
  };

  const doCheckIn = async (memberId: string, name: string) => {
    try {
      await checkinsWebApi.checkIn(memberId);
      setSearch(''); setResults([]); setShowResults(false);
      load();
    } catch (e: any) {
      alert(e?.response?.data?.message ?? 'Ошибка при отметке входа');
    }
  };

  const doCheckOut = async (id: string) => {
    try { await checkinsWebApi.checkOut(id); load(); }
    catch { alert('Ошибка при отметке выхода'); }
  };

  const insideIds = new Set(inside.map(c => c.memberId));

  return (
    <div>
      <div className="sec-head">
        <h1>Ресепшен</h1>
        <div style={{ display:'flex', alignItems:'center', gap:'10px' }}>
          <div style={{ display:'flex', alignItems:'center', gap:'8px', background:'rgba(54,230,198,.08)', border:'1px solid rgba(54,230,198,.25)', borderRadius:'12px', padding:'8px 16px' }}>
            <span style={{ width:8, height:8, borderRadius:'50%', background:'var(--teal)', boxShadow:'0 0 6px var(--teal)', display:'inline-block', animation:'db 1.6s infinite' }} />
            <span style={{ color:'var(--teal)', fontWeight:700, fontSize:'14px' }}>
              Сейчас в клубе: <strong>{inside.length}</strong> чел.
            </span>
          </div>
        </div>
      </div>

      {/* Поиск для чек-ина */}
      <div style={{ position:'relative', marginBottom:28 }}>
        <input
          className="search-input"
          style={{ width:'100%', fontSize:'14px', padding:'12px 16px' }}
          placeholder="Поиск по имени или телефону для быстрого чек-ина…"
          value={search}
          onChange={e => handleSearch(e.target.value)}
          onBlur={() => setTimeout(() => setShowResults(false), 180)}
          onFocus={() => results.length > 0 && setShowResults(true)}
        />
        {showResults && (
          <div style={{ position:'absolute', top:'100%', left:0, right:0, background:'var(--panel)', border:'1px solid var(--line)', borderRadius:'14px', marginTop:6, zIndex:200, overflow:'hidden', boxShadow:'0 24px 48px rgba(0,0,0,.6)' }}>
            {searching ? (
              <div style={{ padding:'20px', textAlign:'center' }}><div className="spinner" /></div>
            ) : results.length === 0 ? (
              <div style={{ padding:'16px 20px', color:'var(--muted)', fontSize:'13px' }}>Клиентов не найдено</div>
            ) : results.slice(0, 7).map(m => {
              const av = avatar(m.fullName);
              const alreadyIn = insideIds.has(m.id);
              return (
                <div key={m.id}
                  style={{ display:'flex', alignItems:'center', gap:'12px', padding:'12px 16px', borderBottom:'1px solid var(--line)', cursor: alreadyIn ? 'default' : 'pointer', opacity: alreadyIn ? .5 : 1 }}
                  onMouseDown={() => !alreadyIn && doCheckIn(m.id, m.fullName)}>
                  <div style={{ width:36, height:36, borderRadius:'10px', background:av.col+'22', color:av.col, display:'grid', placeItems:'center', fontWeight:700, fontSize:'13px', flexShrink:0 }}>{av.ini}</div>
                  <div style={{ flex:1 }}>
                    <div style={{ fontWeight:600, fontSize:'14px' }}>{m.fullName}</div>
                    <div style={{ color:'var(--muted)', fontSize:'12px' }}>{m.phone}</div>
                  </div>
                  {alreadyIn
                    ? <span style={{ color:'var(--teal)', fontSize:'12px', fontWeight:700 }}>В зале</span>
                    : <button className="btn btn-teal btn-sm" style={{ pointerEvents:'none' }}>Отметить вход</button>
                  }
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Таблица присутствующих */}
      {loading ? (
        <div className="loading-center"><div className="spinner" /></div>
      ) : inside.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon" style={{ fontSize:48 }}>🏋️</div>
          <h3>В клубе никого нет</h3>
          <p>Используйте поиск выше чтобы отметить вход клиента</p>
        </div>
      ) : (
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr>
              <th>#</th>
              <th>Клиент</th>
              <th>Абонемент</th>
              <th>Вход</th>
              <th>В клубе</th>
              <th></th>
            </tr></thead>
            <tbody>
              {inside.map((ci, i) => {
                const m = ci.member;
                const ms = m?.memberships?.[0];
                const av = m ? avatar(m.fullName) : { col:'#535c64', ini:'?' };
                return (
                  <tr key={ci.id}>
                    <td style={{ color:'var(--muted)', fontFamily:'monospace', fontSize:'12px', width:30 }}>{i + 1}</td>
                    <td>
                      <div style={{ display:'flex', alignItems:'center', gap:'10px' }}>
                        <div style={{ width:34, height:34, borderRadius:'9px', background:av.col+'22', color:av.col, display:'grid', placeItems:'center', fontWeight:700, fontSize:'12px', flexShrink:0 }}>{av.ini}</div>
                        <div>
                          <div style={{ fontWeight:600 }}>{m?.fullName ?? '—'}</div>
                          <div style={{ color:'var(--muted)', fontSize:'12px' }}>{m?.phone}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ color:'var(--muted)', fontSize:'13px' }}>{ms?.plan?.name ?? <span style={{ color:'var(--line)' }}>—</span>}</td>
                    <td style={{ fontFamily:'monospace', fontSize:'13px', color:'var(--teal)', fontWeight:700 }}>{fmtTime(ci.enteredAt)}</td>
                    <td style={{ fontFamily:'monospace', fontSize:'13px' }}>{timeInClub(ci.enteredAt)}</td>
                    <td>
                      <div className="tbl-actions" style={{ opacity:1 }}>
                        <button className="btn btn-ghost btn-sm" onClick={() => doCheckOut(ci.id)}>Выход</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
