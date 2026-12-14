import { useEffect, useState } from 'react';
import { membersApi } from '../api/members.api';
import { Member } from '@pulse/shared';

// CRM = клиенты без абонемента или с истёкшим — воронка для возврата
export function CRM() {
  const [items, setItems] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    membersApi.list()
      .then(all => setItems(all.filter(m => !m.currentMembership || m.currentMembership.status === 'EXPIRED')))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  function fmtDate(d: string) { return new Date(d).toLocaleDateString('ru', { day:'numeric', month:'short' }); }

  const STAGES = [
    { key:'no_ms',   label:'Без абонемента', color:'#535c64', items: items.filter(m => !m.currentMembership) },
    { key:'expired', label:'Истёк',          color:'#ff5b39', items: items.filter(m => m.currentMembership?.status === 'EXPIRED') },
  ];

  return (
    <div>
      <div className="sec-head">
        <h1>CRM</h1>
        <div style={{ color:'var(--muted)', fontSize:'13px' }}>Клиенты для возврата — {items.length} чел.</div>
      </div>

      {loading ? (
        <div className="loading-center"><div className="spinner" /></div>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🎉</div>
          <h3>Отлично!</h3>
          <p>Все клиенты с активными абонементами. Нет потерянных.</p>
        </div>
      ) : (
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'16px' }}>
          {STAGES.map(stage => (
            <div key={stage.key} style={{ background:'var(--panel)', border:`1px solid var(--line)`, borderRadius:'16px', overflow:'hidden' }}>
              <div style={{ padding:'16px 20px', borderBottom:'1px solid var(--line)', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                <span style={{ fontWeight:700, fontSize:'15px' }}>{stage.label}</span>
                <span style={{ background:stage.color+'22', color:stage.color, border:`1px solid ${stage.color}44`, borderRadius:'8px', padding:'3px 10px', fontSize:'12px', fontWeight:700 }}>{stage.items.length}</span>
              </div>
              <div style={{ maxHeight:'420px', overflowY:'auto' }}>
                {stage.items.length === 0 ? (
                  <div style={{ padding:'20px', color:'var(--muted)', fontSize:'13px', textAlign:'center' }}>Пусто</div>
                ) : stage.items.map(m => (
                  <div key={m.id} style={{ display:'flex', alignItems:'center', padding:'12px 20px', borderBottom:'1px solid var(--line)', gap:'12px' }}>
                    <div style={{ flex:1 }}>
                      <div style={{ fontWeight:600, fontSize:'14px' }}>{m.fullName}</div>
                      <div style={{ color:'var(--muted)', fontSize:'12px' }}>{m.phone}</div>
                    </div>
                    {m.currentMembership && (
                      <div style={{ color:'var(--muted)', fontSize:'11px', fontFamily:'monospace' }}>
                        истёк {fmtDate(m.currentMembership.endDate)}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
