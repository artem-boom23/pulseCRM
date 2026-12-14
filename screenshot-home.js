const { chromium } = require('playwright');
const T = 'C:/Users/user/AppData/Local/Temp';

(async () => {
  const b = await chromium.launch({ headless: true });
  const p = await b.newPage();
  p.setViewportSize({ width: 390, height: 844 });

  await p.goto('http://localhost:8082');
  await p.waitForTimeout(12000);

  const res = await p.evaluate(async () => {
    const r = await fetch('http://localhost:3001/api/auth/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'manager@pulse.ru', password: 'password123' }),
    });
    const d = await r.json();
    if (d.accessToken) {
      localStorage.setItem('accessToken', d.accessToken);
      localStorage.setItem('refreshToken', d.refreshToken);
      return 'ok';
    }
    return 'fail';
  });
  console.log('login:', res);

  await p.reload();
  await p.waitForTimeout(8000);
  await p.screenshot({ path: `${T}/home-month.png`, fullPage: true });
  console.log('📸 home-month');

  await b.close();
})().catch(e => console.error('FAIL:', e.message));
