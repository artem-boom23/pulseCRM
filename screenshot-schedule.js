const { chromium } = require('playwright');
const T = 'C:/Users/user/AppData/Local/Temp';

(async () => {
  const b = await chromium.launch({ headless: true });
  const p = await b.newPage();
  p.setViewportSize({ width: 390, height: 844 });

  await p.goto('http://localhost:8082');
  await p.waitForTimeout(12000);

  await p.evaluate(async () => {
    const r = await fetch('http://localhost:3001/api/auth/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'manager@pulse.ru', password: 'password123' }),
    });
    const d = await r.json();
    if (d.accessToken) {
      localStorage.setItem('accessToken', d.accessToken);
      localStorage.setItem('refreshToken', d.refreshToken);
    }
  });

  await p.reload();
  await p.waitForTimeout(8000);

  // Переключиться на вкладку Schedule через JS (RN Web не реагирует на Playwright click)
  await p.evaluate(() => {
    const tabs = Array.from(document.querySelectorAll('div[tabindex="0"]'));
    const schedule = tabs.find(el => el.textContent && el.textContent.trim() === 'Schedule');
    if (schedule) {
      const r = schedule.getBoundingClientRect();
      ['pointerdown','pointerup','click'].forEach(t =>
        schedule.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId:1, clientX: r.x + r.width/2, clientY: r.y + r.height/2 }))
      );
    }
  });
  await p.waitForTimeout(3000);
  await p.screenshot({ path: `${T}/schedule.png`, fullPage: true });
  console.log('📸 schedule');

  const txt = await p.evaluate(() => document.body.innerText.slice(0, 300));
  console.log('TEXT:', txt);

  await b.close();
})().catch(e => console.error('FAIL:', e.message));
