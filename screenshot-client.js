const { chromium } = require('playwright');
const T = 'C:/Users/user/AppData/Local/Temp';

(async () => {
  const b = await chromium.launch({ headless: true });
  const p = await b.newPage();
  p.setViewportSize({ width: 390, height: 844 });

  await p.goto('http://localhost:8083');
  await p.waitForTimeout(12000);

  // Login via localStorage (bypass RN Web click issue)
  const res = await p.evaluate(async () => {
    const r = await fetch('http://localhost:3001/api/auth/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'anna@pulse.ru', password: 'password123' }),
    });
    const d = await r.json();
    if (d.accessToken) {
      localStorage.setItem('accessToken', d.accessToken);
      localStorage.setItem('refreshToken', d.refreshToken);
      return 'ok:' + d.user?.role;
    }
    return 'fail';
  });
  console.log('login:', res);

  await p.reload();
  await p.waitForTimeout(10000);
  await p.screenshot({ path: `${T}/ca-home.png`, fullPage: true });
  console.log('📸 ca-home');

  // Click tabs via JS (RN Web doesn't respond to Playwright click)
  const tabNames = ['Расписание', 'Абонемент', 'Прогресс', 'Профиль'];
  for (const tab of tabNames) {
    await p.evaluate((tabText) => {
      const all = Array.from(document.querySelectorAll('div[tabindex="0"]'));
      const el = all.find(e => e.textContent && e.textContent.trim() === tabText);
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
      ['pointerover','pointerenter','pointerdown','pointerup','click'].forEach(type => {
        el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, clientX: x, clientY: y }));
      });
    }, tab);
    await p.waitForTimeout(2500);
    await p.screenshot({ path: `${T}/ca-${tab.toLowerCase()}.png`, fullPage: true });
    console.log('📸 ca-' + tab);
  }

  const txt = await p.evaluate(() => document.body.innerText.slice(0, 300));
  console.log('PAGE TEXT:', txt);

  await b.close();
})().catch(e => console.error('FAIL:', e.message));
