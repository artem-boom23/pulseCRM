import { useState } from 'react';
import { useAuth } from '../contexts/auth.context';

export function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('owner@pulse.ru');
  const [password, setPassword] = useState('password123');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(''); setBusy(true);
    try { await login(email.trim(), password); }
    catch { setErr('Неверный email или пароль'); }
    finally { setBusy(false); }
  };

  return (
    <div style={{ minHeight:'100vh', background:'var(--bg)', display:'flex', alignItems:'center', justifyContent:'center', padding:'20px' }}>
      <div style={{ width:'100%', maxWidth:'400px' }}>
        <div style={{ marginBottom:'32px', textAlign:'center' }}>
          <div style={{ width:'56px', height:'56px', borderRadius:'16px', background:'var(--lime)', display:'grid', placeItems:'center', margin:'0 auto 14px', fontSize:'26px', fontWeight:'800', color:'var(--bg)' }}>P</div>
          <div style={{ fontSize:'28px', fontWeight:'800', letterSpacing:'-1px' }}>PULSE</div>
          <div style={{ color:'var(--muted)', marginTop:'4px', fontSize:'14px' }}>Панель владельца</div>
        </div>

        <form onSubmit={onSubmit} style={{ background:'var(--panel)', border:'1px solid var(--line)', borderRadius:'20px', padding:'28px', display:'flex', flexDirection:'column', gap:'14px' }}>
          <div className="field" style={{ marginBottom:0 }}>
            <label>Email</label>
            <input className="input" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="owner@pulse.ru" required />
          </div>
          <div className="field" style={{ marginBottom:0 }}>
            <label>Пароль</label>
            <input className="input" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
          </div>
          {err && <div style={{ color:'var(--coral)', fontSize:'13px', fontWeight:'600' }}>{err}</div>}
          <button className="btn btn-primary" type="submit" disabled={busy} style={{ width:'100%', justifyContent:'center', padding:'13px', fontSize:'15px', marginTop:'4px' }}>
            {busy ? 'Вход…' : 'Войти'}
          </button>
        </form>
      </div>
    </div>
  );
}
