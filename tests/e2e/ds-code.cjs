// 데이터 구조 2부 스모크 테스트(임시): 브라우저 안의 Clang으로 빈칸을 채운 코드를 컴파일하고 채점까지 본다.
// shots.yml에서 돈다. 빈칸 이름과 정답은 콘텐츠 JSON에서 읽는다. 첫 실행은 컴파일러(27MB)를 받는다.
/* global document */
const fs = require('fs');
const path = require('path');
const { chromium } = require(process.env.PW_PATH || 'playwright');

const root = path.join(__dirname, '..', '..', 'content', 'ds');
const ids = JSON.parse(fs.readFileSync(path.join(root, 'lectures.json'), 'utf8')).lectures.flatMap((l) => l.code ?? []);
const unit = (id) => JSON.parse(fs.readFileSync(path.join(root, 'code', `${id}.json`), 'utf8'));

(async () => {
  const base = process.env.BASE || 'http://localhost:4173/StudyVerilog/';
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1366, height: 1000 } });
  const logs = [];
  page.on('console', (m) => logs.push(`[${m.type()}] ${m.text()}`));
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
  const fill = async (u, values) => {
    for (const [id, b] of Object.entries(u.blanks)) await page.getByLabel(b.label, { exact: true }).fill(values[id] ?? '');
  };
  const result = () => page.locator('h3').filter({ hasText: /맞았어요|출력이 달라요|컴파일 오류|멈췄어요|불러오지 못했어요/ }).first();
  try {
    if (ids.length === 0) throw new Error('2부 단원이 없다');
    // 1) 틀린 답: 빈칸을 모두 비우면 컴파일 오류나 다른 출력이어야 한다
    const first = unit(ids[0]);
    await page.goto(`${base}#/ds/${first.id}`);
    await fill(first, {});
    const t0 = Date.now();
    await page.getByRole('button', { name: '실행', exact: true }).click();
    await result().waitFor({ timeout: 180000 });
    const wrong = await result().innerText();
    console.log(`ok ${first.id} 빈칸 비움 → "${wrong}" (${Date.now() - t0}ms, 컴파일러 받기 포함)`);
    if (/맞았어요|불러오지 못했어요/.test(wrong)) throw new Error(`빈칸을 비웠는데 "${wrong}"`);
    await page.screenshot({ path: 'shots/ds-code-wrong.png', fullPage: true });
    // 2) 정답 예시: 앞의 몇 단원을 키보드(Ctrl+Enter)로 실행해 맞는지 본다
    for (const id of ids.slice(0, 4)) {
      const u = unit(id);
      await page.goto(`${base}#/ds/${id}`);
      await fill(u, u.solution);
      const t = Date.now();
      await page.keyboard.press('Control+Enter');
      // 같은 단원을 다시 돌리면 앞 결과가 남아 있다. 실행을 누르면 먼저 지워지므로 사라지기를 기다린다
      await result().waitFor({ state: 'detached', timeout: 5000 }).catch(() => undefined);
      await result().waitFor({ timeout: 60000 });
      const text = await result().innerText();
      if (!text.includes('맞았어요')) throw new Error(`${id}: 정답 예시인데 "${text}"`);
      console.log(`ok ${id} 정답 예시 → 맞았어요 (${Date.now() - t}ms)`);
    }
    await page.screenshot({ path: 'shots/ds-code-pass.png', fullPage: true });
    // 3) 끝낸 단원은 목록에 완료로 남는다
    await page.goto(`${base}#/ds`);
    const done = await page.locator(`a[href="#/ds/${ids[0]}"]`).innerText();
    if (!done.includes('완료')) throw new Error(`목록에 완료 표시가 없다: ${done}`);
    console.log('ok 목록의 완료 표시');
    // 4) 폭 390px에서 가로 스크롤이 없다
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto(`${base}#/ds/${ids[0]}`);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (over > 1) throw new Error(`폭 390px에서 가로 스크롤 ${over}px`);
    await page.screenshot({ path: 'shots/ds-code-390.png', fullPage: true });
    console.log('ok 폭 390px');
  } catch (e) {
    console.log(logs.slice(-30).join('\n'));
    console.error(e);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})();
