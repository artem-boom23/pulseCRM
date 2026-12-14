const { chromium } = require('playwright');
const T = 'C:/Users/user/AppData/Local/Temp';

async function shot(p, name) {
  await p.screenshot({ path: `${T}/${name}.png`, fullPage: true });
  console.log('📸', name);
}

async function loginViaLS(p, email, password) {
  const res = await p.evaluate(async (creds) => {
    try {
      const r = await fetch('http://localhost:3001/api/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(creds),
      });
      const d = await r.json();
      if (d.accessToken) {
        localStorage.setItem('accessToken', d.accessToken);
        localStorage.setItem('refreshToken', d.refreshToken);
        return 'ok:' + d.user?.fullName;
      }
      return 'fail:' + JSON.stringify(d).slice(0, 80);
    } catch (e) { return 'err:' + e.message; }
  }, { email, password });
  return res;
}

(async () => {
  const b = await chromium.launch({ headless: true });

  // ── 1. OWNER-WEB (Vite, port 5173) ──────────────────────────────────────
  console.log('\n=== OWNER-WEB (сайт для владельца) ===');
  const ow = await b.newPage();
  ow.setViewportSize({ width: 1280, height: 800 });
  await ow.goto('http://localhost:5173');
  await ow.waitForTimeout(3000);
  await shot(ow, 'ow-01-login');

  // Логин через форму (Vite/React, не RN Web)
  const owInputs = await ow.locator('input').all();
  console.log('owner-web inputs:', owInputs.length);
  if (owInputs.length >= 2) {
    await owInputs[0].fill('owner@pulse.ru');
    await owInputs[1].fill('password123');
    // Найдем кнопку submit
    const btn = ow.locator('button[type="submit"], button').first();
    await btn.click();
    await ow.waitForTimeout(4000);
  }
  await shot(ow, 'ow-02-dashboard');

  // Кликаем по боковым разделам если есть навигация
  const navLinks = await ow.locator('nav a, [role="navigation"] a, aside a').allTextContents();
  console.log('owner-web nav:', navLinks.join(', '));

  // Попробуем кликнуть "Клиенты"
  const clientsLink = ow.locator('a, button').filter({ hasText: /клиент/i }).first();
  if (await clientsLink.count() > 0) {
    await clientsLink.click();
    await ow.waitForTimeout(2000);
    await shot(ow, 'ow-03-clients');
  }

  // Персонал
  const staffLink = ow.locator('a, button').filter({ hasText: /персонал|сотрудник/i }).first();
  if (await staffLink.count() > 0) {
    await staffLink.click();
    await ow.waitForTimeout(2000);
    await shot(ow, 'ow-04-staff');
  }

  // Расписание
  const schedLink = ow.locator('a, button').filter({ hasText: /расписание|занятие/i }).first();
  if (await schedLink.count() > 0) {
    await schedLink.click();
    await ow.waitForTimeout(2000);
    await shot(ow, 'ow-05-schedule');
  }

  await ow.close();

  // ── 2. STAFF-APP (Expo Web, port 8082) ─────────────────────────────────
  console.log('\n=== STAFF-APP (мобилка для тренеров и ресепшена) ===');
  const sa = await b.newPage();
  sa.setViewportSize({ width: 390, height: 844 }); // iPhone 14 размер
  await sa.goto('http://localhost:8082');
  await sa.waitForTimeout(12000);
  await shot(sa, 'sa-01-login');

  const saLogin = await loginViaLS(sa, 'manager@pulse.ru', 'password123');
  console.log('staff login:', saLogin);
  await sa.reload();
  await sa.waitForTimeout(8000);
  await shot(sa, 'sa-02-dashboard');

  // Кликаем по вкладкам
  const tabs = ['Сегодня', 'Занятия', 'Клиенты', 'Продажи'];
  for (const tab of tabs) {
    const tabEl = sa.locator('div[tabindex="0"]').filter({ hasText: new RegExp('^' + tab + '$') });
    if (await tabEl.count() > 0) {
      await tabEl.first().click({ force: true });
      await sa.waitForTimeout(2000);
      await shot(sa, `sa-${tabs.indexOf(tab) + 3}-${tab.toLowerCase()}`);
    }
  }

  await sa.close();

  // ── 3. CLIENT-APP (Expo Web, port 8083) ────────────────────────────────
  console.log('\n=== CLIENT-APP (мобилка для клиентов) ===');
  const ca = await b.newPage();
  ca.setViewportSize({ width: 390, height: 844 });
  await ca.goto('http://localhost:8083');
  await ca.waitForTimeout(14000);
  await shot(ca, 'ca-01-login');

  // Проверим есть ли уже экран без логина (или есть вкладка регистрации)
  const caText = await ca.evaluate(() => document.body.innerText.slice(0, 200));
  console.log('client-app text:', caText.slice(0, 100));

  // Нет клиентского юзера в seed — покажем экран регистрации если есть
  const regLink = ca.locator('div[tabindex="0"], a').filter({ hasText: /регистрац|зарегистр/i }).first();
  if (await regLink.count() > 0) {
    await regLink.click();
    await ca.waitForTimeout(1000);
    await shot(ca, 'ca-02-register');
  }

  await ca.close();
  await b.close();
  console.log('\n✅ Все скриншоты сохранены в', T);
})().catch(e => console.error('FAIL:', e.message));
