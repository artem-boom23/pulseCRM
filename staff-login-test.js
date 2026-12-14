const { chromium } = require('playwright');

(async () => {
  const b = await chromium.launch({ headless: true });
  const p = await b.newPage();
  const errs = [];
  const reqs = [];
  p.on('pageerror', e => errs.push(e.message.slice(0, 80)));
  p.on('request', r => { if (!r.url().startsWith('http://localhost:8082') && !r.url().includes('favicon')) reqs.push(r.method() + ' ' + r.url().slice(0, 80)); });
  p.on('response', r => { if (!r.url().startsWith('http://localhost:8082') && !r.url().includes('favicon')) reqs.push('  -> ' + r.status()); });

  await p.goto('http://localhost:8082');
  await p.waitForTimeout(12000);

  await p.screenshot({ path: 'C:/Users/user/AppData/Local/Temp/staff-01-login.png', fullPage: true });

  // RN Web: inputs are <input>, buttons are <div role="button">
  const inputs = await p.locator('input').all();
  console.log('inputs found:', inputs.length);

  // Bypass RN Web click issues: login via fetch in page context, set tokens in localStorage
  const loginResult = await p.evaluate(async () => {
    try {
      const res = await fetch('http://localhost:3001/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'manager@pulse.ru', password: 'password123' }),
      });
      const data = await res.json();
      if (data.accessToken) {
        localStorage.setItem('accessToken', data.accessToken);
        localStorage.setItem('refreshToken', data.refreshToken);
        return 'ok:' + data.user?.fullName;
      }
      return 'no token: ' + JSON.stringify(data).slice(0, 100);
    } catch (e) {
      return 'fetch error: ' + e.message;
    }
  });
  console.log('login result:', loginResult);
  // Check localStorage before reload
  const lsBefore = await p.evaluate(() => ({
    access: localStorage.getItem('accessToken')?.slice(0, 30),
    refresh: localStorage.getItem('refreshToken')?.slice(0, 30),
  }));
  console.log('localStorage before reload:', lsBefore);

  await p.reload();
  await p.waitForTimeout(10000);

  // Check localStorage after reload
  const lsAfter = await p.evaluate(() => ({
    access: localStorage.getItem('accessToken')?.slice(0, 30),
    refresh: localStorage.getItem('refreshToken')?.slice(0, 30),
  }));
  console.log('localStorage after reload:', lsAfter);

  await p.screenshot({ path: 'C:/Users/user/AppData/Local/Temp/staff-02-main.png', fullPage: true });
  const txt = await p.evaluate(() => document.body.innerText.slice(0, 500));
  console.log('PAGE TEXT after login:', txt);
  console.log('API REQUESTS:', reqs.length ? reqs.join('\n  ') : 'none');
  console.log('ERRORS:', errs.join(' | ') || 'none');

  await b.close();
})().catch(e => console.error('FAIL:', e.message));
