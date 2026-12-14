export function Marketing() {
  const CARDS = [
    { icon:'📢', title:'Push-рассылки', desc:'Напоминания о занятиях, акциях и новостях клуба прямо в приложение', status:'Скоро' },
    { icon:'✉️', title:'Email-кампании', desc:'Персональные письма с предложениями и напоминаниями', status:'Скоро' },
    { icon:'💬', title:'SMS', desc:'Коротные уведомления для клиентов без смартфона', status:'Скоро' },
    { icon:'🎟', title:'Промокоды', desc:'Создавайте скидки и подарочные абонементы для акций', status:'Скоро' },
    { icon:'🔗', title:'Реферальная программа', desc:'Клиент приводит друга — оба получают бонус', status:'Скоро' },
    { icon:'🏆', title:'Программа лояльности', desc:'Баллы, уровни и награды за регулярные посещения', status:'Скоро' },
  ];

  return (
    <div>
      <div className="sec-head">
        <h1>Маркетинг</h1>
        <div style={{ color:'var(--muted)', fontSize:'13px' }}>Инструменты удержания и привлечения — в разработке</div>
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(280px, 1fr))', gap:'14px' }}>
        {CARDS.map(c => (
          <div key={c.title} style={{ background:'var(--panel)', border:'1px solid var(--line)', borderRadius:'16px', padding:'22px', opacity:.75 }}>
            <div style={{ fontSize:'32px', marginBottom:'12px' }}>{c.icon}</div>
            <div style={{ fontWeight:700, fontSize:'15px', marginBottom:'6px' }}>{c.title}</div>
            <div style={{ color:'var(--muted)', fontSize:'13px', lineHeight:'1.5', marginBottom:'14px' }}>{c.desc}</div>
            <span style={{ background:'rgba(216,251,46,.08)', border:'1px solid rgba(216,251,46,.2)', color:'var(--lime)', borderRadius:'8px', padding:'4px 10px', fontSize:'11px', fontWeight:700 }}>{c.status}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
