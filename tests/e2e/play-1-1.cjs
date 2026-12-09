// 화면 스모크 테스트(임시): 1-1의 빈칸을 채우고 실행해서 결과 판을 본다.
// shots.yml에서 돈다. Playwright를 package.json에 넣기 전까지 쓰는 스크립트다.
/* global document, window -- page.evaluate 안의 코드는 브라우저에서 돈다 */
const { chromium } = require(process.env.PW_PATH || 'playwright');

(async () => {
  const base = process.env.BASE || 'http://localhost:4173/StudyVerilog/';
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1366, height: 1000 } });
  const logs = [];
  page.on('console', (m) => logs.push(`[${m.type()}] ${m.text()}`));
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));

  const step = async (name, fn) => {
    const t0 = Date.now();
    await fn();
    console.log(`ok ${name} (${Date.now() - t0}ms)`);
  };

  try {
    await step('open', () => page.goto(base + '#/play/v1-01'));
    // 틀린 답 먼저
    await step('wrong answer', async () => {
      await page.getByLabel('빈칸 1: D를 만드는 연산자').fill('&');
      await page.getByLabel('빈칸 2: E를 만드는 연산자').fill('&');
      await page.getByRole('button', { name: '실행', exact: true }).click();
      await page.getByRole('button', { name: '끝으로' }).click({ timeout: 30000 });
      await page.getByRole('dialog').waitFor({ timeout: 10000 });
      console.log('dialog:', (await page.getByRole('dialog').innerText()).replace(/\n+/g, ' | '));
      await page.screenshot({ path: 'shots/play-wrong.png' });
      await page.getByRole('button', { name: '고치러 가기' }).click();
    });
    await step('right answer', async () => {
      await page.getByLabel('빈칸 1: D를 만드는 연산자').fill('|');
      await page.keyboard.press('Control+Enter');
      await page.getByRole('button', { name: '끝으로' }).click({ timeout: 30000 });
      await page.getByRole('dialog').waitFor({ timeout: 10000 });
      const text = await page.getByRole('dialog').innerText();
      console.log('dialog:', text.replace(/\n+/g, ' | '));
      await page.screenshot({ path: 'shots/play-right.png' });
      if (!text.includes('맞았어요')) throw new Error('정답인데 맞았어요가 아니다');
    });
    await step('compile error', async () => {
      await page.getByRole('button', { name: '다시 보기' }).click();
      await page.getByLabel('빈칸 1: D를 만드는 연산자').fill('||| (');
      await page.getByRole('button', { name: '실행', exact: true }).click();
      await page.waitForTimeout(3000);
      console.log('console:', (await page.locator('pre').last().innerText()).slice(0, 400));
      await page.screenshot({ path: 'shots/play-error.png' });
    });
    await step('predict 1-2', async () => {
      await page.goto(base + '#/play/v1-02');
      await page.getByRole('radio', { name: '0' }).check();
      await page.getByRole('button', { name: '실행', exact: true }).click();
      await page.getByRole('button', { name: '끝으로' }).click({ timeout: 30000 });
      await page.getByRole('dialog').waitFor({ timeout: 10000 });
      console.log('dialog:', (await page.getByRole('dialog').innerText()).replace(/\n+/g, ' | '));
      await page.screenshot({ path: 'shots/play-predict.png' });
    });
    await step('design 1-12', async () => {
      await page.goto(base + '#/play/v1-12');
      await page.getByLabel('design.sv').fill('module circuit(input A, input B, input C, output Y);\n  assign Y = (A & B) | ~C;\nendmodule\n');
      await page.getByRole('button', { name: '실행', exact: true }).click();
      await page.getByRole('button', { name: '끝으로' }).click({ timeout: 30000 });
      await page.getByRole('dialog').waitFor({ timeout: 10000 });
      console.log('dialog:', (await page.getByRole('dialog').innerText()).replace(/\n+/g, ' | '));
      await page.screenshot({ path: 'shots/play-design.png' });
    });
    await step('timing 1-11', async () => {
      await page.goto(base + '#/play/v1-11');
      await page.getByRole('spinbutton').fill('5');
      await page.getByRole('button', { name: '실행', exact: true }).click();
      await page.getByRole('button', { name: '끝으로' }).click({ timeout: 30000 });
      await page.getByRole('dialog').waitFor({ timeout: 10000 });
      console.log('dialog:', (await page.getByRole('dialog').innerText()).replace(/\n+/g, ' | '));
      await page.screenshot({ path: 'shots/play-timing.png' });
    });
    const result = async (shot) => {
      await page.getByRole('button', { name: '끝으로' }).click({ timeout: 30000 });
      await page.getByRole('dialog').waitFor({ timeout: 10000 });
      const text = (await page.getByRole('dialog').innerText()).replace(/\n+/g, ' | ');
      console.log('dialog:', text);
      await page.screenshot({ path: `shots/${shot}.png` });
      return text;
    };
    await step('predict + fill 1-4', async () => {
      await page.goto(base + '#/play/v1-04');
      await page.getByLabel('빈칸 1: AND 건물을 지나는 데 걸리는 시간').fill('#2');
      await page.getByRole('radio', { name: '0', exact: true }).check();
      await page.getByRole('button', { name: '실행', exact: true }).click();
      if (!(await result('play-1-4')).includes('맞았어요')) throw new Error('1-4 정답인데 맞았어요가 아니다');
      // t=11: A가 t=10에 바뀌어 OR(#3)를 지나는 중이다. 칸 3개 중 2개가 찬다
      await page.getByRole('button', { name: '다시 보기' }).click();
      await page.getByRole('slider', { name: '시간' }).fill('11');
      const world = page.getByRole('img', { name: /3틱 중 2틱째/ });
      await world.waitFor({ timeout: 5000 });
      console.log('world at t=11:', await world.getAttribute('aria-label'));
      await page.screenshot({ path: 'shots/play-1-4-t11.png' });
      // 대본 위치 고정(개발용): 구간 2에서 w1이 걷는 순간(5,050~5,750ms). 걷는 동안 시각은 t=13에 멈춰 있다
      await page.evaluate(() => {
        window.location.hash = '#/play/v1-04?ms=5400';
      });
      const frozen = page.getByRole('img', { name: /^t=13의 마을\..*w1=1.*E=0/ });
      await frozen.waitFor({ timeout: 5000 });
      console.log('world at ms=5400:', await frozen.getAttribute('aria-label'));
      // 자막과 꼬리표(#3)
      await page.getByText('OR #3 · 3틱 뒤 t=13에 w1: 0 → 1', { exact: true }).waitFor({ timeout: 5000 });
      await page.waitForTimeout(300);
      await page.screenshot({ path: 'shots/play-1-4-ms5400.png' });
    });
    await step('no $finish 1-9', async () => {
      await page.goto(base + '#/play/v1-09');
      await page.getByRole('button', { name: '실행', exact: true }).click();
      // 해가 지지 않는 코드는 재생 없이 바로 결과 판이 뜬다
      await page.getByRole('dialog').waitFor({ timeout: 30000 });
      const text = (await page.getByRole('dialog').innerText()).replace(/\n+/g, ' | ');
      console.log('dialog:', text);
      await page.screenshot({ path: 'shots/play-1-9.png' });
      if (!text.includes('10000')) throw new Error('1-9 시작 코드에서 끝나지 않는다는 안내가 없다');
    });
    await step('boss 1-15 (실행 뒤 답하기)', async () => {
      await page.goto(base + '#/play/v1-15');
      await page.getByLabel('빈칸 1: 인스턴스 이름(문패)').fill('ins_name');
      await page.getByLabel('빈칸 2: 맨 위 모듈의 신호만 적는 깊이').fill('1');
      await page.getByLabel('빈칸 3: 나머지 일곱 조합을 넣는 되풀이').fill('repeat (7)');
      await page.getByRole('button', { name: '실행', exact: true }).click();
      if (!(await result('play-1-15-first')).includes('파형을 보고')) throw new Error('1-15 답 없이 실행하면 파형을 보라고 해야 한다');
      await page.getByRole('button', { name: '고치러 가기' }).click();
      await page.getByRole('radio', { name: '(~A & B) | (A & C)', exact: true }).check();
      await page.getByRole('button', { name: '실행', exact: true }).click();
      if (!(await result('play-1-15')).includes('맞았어요')) throw new Error('1-15 정답인데 맞았어요가 아니다');
    });
    await step('keyboard bar 1-4 (징검다리 → 실행)', async () => {
      await page.goto(base + '#/play/v1-04');
      // 뒤로 링크 다음 Tab 한 번에 징검다리의 지금 칸에 닿는다
      await page.getByRole('link', { name: '스테이지 목록으로' }).focus();
      await page.keyboard.press('Tab');
      const cur = await page.evaluate(() => document.activeElement?.getAttribute('aria-current'));
      if (cur !== 'step') throw new Error(`Tab 한 번에 지금 칸에 닿아야 하는데 ${cur}`);
      await page.keyboard.press('ArrowRight');
      const next = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? '');
      console.log('arrow right:', next);
      if (!next.startsWith('1-5')) throw new Error('방향키로 다음 칸에 가야 한다');
      let tabs = 0;
      for (; tabs < 6; tabs++) {
        const name = await page.evaluate(() => (document.activeElement?.textContent ?? '').trim());
        if (name === '실행') break;
        await page.keyboard.press('Tab');
      }
      console.log('tabs from stones to run:', tabs);
      if (tabs >= 6) throw new Error('징검다리에서 Tab 몇 번 안에 실행 버튼에 닿아야 한다');
      await page.screenshot({ path: 'shots/play-bar.png' });
    });
    await step('1-1 구간 2: 출력이 그대로인 AND (?ms=4600)', async () => {
      await page.goto(base + '#/play/v1-01');
      await page.getByLabel('빈칸 1: D를 만드는 연산자').fill('|');
      await page.getByLabel('빈칸 2: E를 만드는 연산자').fill('&');
      await page.getByRole('button', { name: '실행', exact: true }).click();
      await page.getByRole('button', { name: '끝으로' }).waitFor({ timeout: 30000 });
      await page.waitForTimeout(500);
      await page.evaluate(() => {
        window.location.hash = '#/play/v1-01?ms=4600';
      });
      await page.getByText('AND · 입력이 바뀌어도 출력(E)은 그대로예요', { exact: true }).waitFor({ timeout: 5000 });
      await page.waitForTimeout(300);
      await page.screenshot({ path: 'shots/play-1-1-ms4600.png' });
    });
    await step('help 1-8 (키보드로 힌트 1 → 정답 → 빈칸에 넣기)', async () => {
      await page.goto(base + '#/play/v1-08');
      const help = page.getByRole('region', { name: '도움' });
      await help.getByRole('button', { name: '힌트 보기' }).focus();
      for (let k = 0; k < 4; k++) await page.keyboard.press('Enter'); // 힌트 1, 2, 3, 정답 보기
      await help.getByRole('button', { name: '빈칸에 넣기' }).waitFor({ timeout: 5000 });
      const focused = await page.evaluate(() => (document.activeElement?.textContent ?? '').trim());
      console.log('focus after answer:', focused);
      await page.keyboard.press('Enter'); // 초점이 옮겨 온 [빈칸에 넣기]
      const v1 = await page.getByLabel('빈칸 1: 정해진 횟수만큼 되풀이하는 낱말').inputValue();
      const v2 = await page.getByLabel('빈칸 2: 되풀이할 횟수').inputValue();
      console.log('filled:', v1, v2);
      if (v1 !== 'repeat' || v2 !== '7') throw new Error(`빈칸에 넣기가 정답을 넣지 않았다: ${v1}, ${v2}`);
      await page.screenshot({ path: 'shots/play-help.png' });
      await page.goto(base + '#/stages');
      await page.getByText('정답 봄').first().waitFor({ timeout: 5000 });
    });
    await step('free (자유 Verilog: 예제 실행)', async () => {
      await page.goto(base + '#/free');
      await page.getByRole('link', { name: '자유 Verilog' }).waitFor({ timeout: 5000 });
      await page.getByRole('combobox', { name: '예제 불러오기' }).selectOption('delay');
      await page.getByRole('button', { name: '실행', exact: true }).click();
      await page.getByRole('img', { name: /파형/ }).waitFor({ timeout: 30000 });
      const log = await page.locator('pre').last().innerText();
      console.log('free console:', log.replace(/\n+/g, ' | ').slice(0, 200));
      if (!log.includes('15: A=1 B=0 C=1 w1=1 E=1')) throw new Error('자유 Verilog 예제의 $monitor 출력이 없다');
      await page.screenshot({ path: 'shots/free.png' });
      // 새로고침해도 쓰던 코드가 남는다
      await page.getByLabel('testbench.sv').fill('module t_mine;\n  initial begin\n    $display("hello");\n    $finish;\n  end\nendmodule\n');
      await page.reload();
      const kept = await page.getByLabel('testbench.sv').inputValue();
      if (!kept.includes('t_mine')) throw new Error('새로고침하니 쓰던 코드가 없다');
    });
    await step('subjects (과목 고르기: 카드 둘, 과목별 메뉴)', async () => {
      await page.goto(base + '#/');
      await page.getByRole('heading', { name: 'Verilog', exact: true }).waitFor({ timeout: 5000 });
      await page.getByRole('heading', { name: '데이터 구조', exact: true }).waitFor({ timeout: 5000 });
      // 과목 고르기에는 과목 메뉴가 없다
      if ((await page.getByRole('link', { name: '자유 Verilog' }).count()) !== 0) throw new Error('과목 고르기에 자유 Verilog 메뉴가 보인다');
      await page.screenshot({ path: 'shots/subjects.png' });
      // Verilog 첫 화면은 #/verilog로 옮겼다. 메뉴는 그대로다
      await page.getByRole('button', { name: 'Verilog 홈' }).click();
      await page.getByRole('heading', { name: '값 읽는 법' }).waitFor({ timeout: 5000 });
      if (!page.url().endsWith('#/verilog')) throw new Error(`Verilog 홈의 주소가 ${page.url()}`);
      for (const name of ['홈', '스테이지', '자유 Verilog', '도감']) await page.getByRole('link', { name, exact: true }).waitFor({ timeout: 5000 });
      // 상단 바의 과목 표시를 누르면 과목 고르기로 돌아간다
      await page.getByRole('link', { name: /과목 고르기 \(지금 과목: Verilog\)/ }).click();
      await page.getByRole('heading', { name: '데이터 구조', exact: true }).waitFor({ timeout: 5000 });
      // 데이터 구조 과목에는 Verilog 전용 메뉴가 없다
      // 미디어일본어 카드에도 "강의 목록"이 있어서 데이터 구조 카드(앞의 것)를 누른다
      await page.getByRole('button', { name: '강의 목록' }).first().click();
      await page.getByRole('heading', { name: '기말 범위' }).waitFor({ timeout: 5000 });
      if (!page.url().endsWith('#/ds')) throw new Error(`강의 목록의 주소가 ${page.url()}`);
      for (const name of ['자유 Verilog', '도감', '스테이지']) {
        if ((await page.getByRole('link', { name, exact: true }).count()) !== 0) throw new Error(`데이터 구조 과목에 ${name} 메뉴가 보인다`);
      }
      const rows = await page.getByRole('listitem').filter({ hasText: '준비 중' }).count();
      console.log('lectures not ready:', rows);
      await page.screenshot({ path: 'shots/ds-lectures.png' });
    });
    await step('ds player (재생 바: 다음 단계, 재생, ?step=)', async () => {
      await page.goto(base + '#/ds/d09-04');
      const label = (n) => page.locator(`[data-step="${n}"]`);
      await label(1).waitFor({ timeout: 5000 });
      const say1 = await page.locator('[data-caption]').innerText();
      // 키보드로 다음 단계: 그림이 옮겨 가고 자막과 메모리 칸이 따라간다
      await page.getByRole('button', { name: '다음 단계' }).focus();
      await page.keyboard.press('Enter');
      await label(2).waitFor({ timeout: 5000 });
      const say2 = await page.locator('[data-caption]').innerText();
      if (say1 === say2) throw new Error('다음 단계에서 자막이 바뀌지 않았다');
      const mem = (await page.getByRole('complementary', { name: '메모리' }).innerText()).replace(/\n+/g, ' | ');
      console.log('step 2:', say2, '|', mem);
      if (!mem.includes('+4')) throw new Error('메모리 칸에 달라진 만큼(+4)이 없다');
      // 슬라이더는 방향키로 옮긴다
      await page.getByRole('slider', { name: '단계' }).focus();
      await page.keyboard.press('ArrowRight');
      await label(3).waitFor({ timeout: 5000 });
      await page.keyboard.press('Home');
      await label(1).waitFor({ timeout: 5000 });
      // 재생하면 단계가 넘어가고, 정지하면 멈춘다
      await page.getByRole('button', { name: '재생' }).click();
      await label(2).waitFor({ timeout: 15000 });
      await page.getByRole('button', { name: '정지' }).click();
      await page.getByRole('button', { name: '재생' }).waitFor({ timeout: 5000 });
      // 개발용 주소: 그 단계를 그리고 멈춘다
      await page.goto(base + '#/ds/d09-06?step=12');
      await label(12).waitFor({ timeout: 5000 });
      const fig = page.getByRole('img', { name: /^12 \/ 18 단계\./ });
      console.log('figure at step 12:', (await fig.getAttribute('aria-label')).slice(0, 160));
      await page.screenshot({ path: 'shots/ds-unit-step12.png', fullPage: true });
    });
    // 단원의 퀴즈를 키보드만으로 푼다. 답은 콘텐츠 JSON에서 읽어서 콘텐츠가 바뀌어도 그대로 돈다
    const solveUnit = async (unitId, { wrongFirst = false } = {}) => {
      const fs = require('fs');
      const path = require('path');
      const unit = JSON.parse(fs.readFileSync(path.join(__dirname, '../../content/ds/units', `${unitId}.json`), 'utf8'));
      await page.goto(base + '#/ds/' + unitId);
      await page.getByRole('heading', { name: unit.title, level: 1 }).waitFor({ timeout: 5000 });
      const focus = () =>
        page.evaluate(() => {
          const el = document.activeElement;
          const quiz = el?.closest('[data-quiz]');
          return {
            quiz: quiz ? Number(quiz.getAttribute('data-quiz')) : null,
            tag: el?.tagName ?? '',
            key: el?.getAttribute('data-key') ?? null,
            text: (el?.textContent ?? '').trim(),
          };
        });
      /** Tab으로 조건에 맞는 곳까지 간다 */
      const tabTo = async (what, ok, max = 80) => {
        for (let i = 0; i < max; i++) {
          const f = await focus();
          if (ok(f)) return f;
          await page.keyboard.press('Tab');
        }
        throw new Error(`${unitId}: Tab으로 ${what}에 닿지 못했다`);
      };
      let tabs = 0;
      for (let k = 0; k < unit.quiz.length; k++) {
        const q = unit.quiz[k];
        const no = k + 1;
        const card = page.locator(`[data-quiz="${no}"]`);
        const verdict = (v) => card.locator(`[data-verdict="${v}"]`);
        await tabTo(`문제 ${no}`, (f) => f.quiz === no && (f.tag === 'INPUT' || f.tag === 'BUTTON'));
        tabs++;
        if (q.kind === 'choice') {
          if (wrongFirst && k === 0) {
            // 틀린 보기를 먼저 낸다: 벌점 없이 답을 바꿔 다시 낸다
            const wrong = q.answer === 0 ? 1 : 0;
            if (wrong === 0) await page.keyboard.press('Space');
            else await page.keyboard.press('ArrowDown');
            await page.keyboard.press('Enter');
            await verdict('no').waitFor({ timeout: 5000 });
            for (let i = wrong; i < q.answer; i++) await page.keyboard.press('ArrowDown');
            for (let i = wrong; i > q.answer; i--) await page.keyboard.press('ArrowUp');
          } else if (q.answer === 0) {
            await page.keyboard.press('Space');
          } else {
            for (let i = 0; i < q.answer; i++) await page.keyboard.press('ArrowDown');
          }
          await page.keyboard.press('Enter');
        } else if (q.kind === 'number') {
          if (wrongFirst && k === 0) {
            await page.keyboard.type(String(q.answer + 1));
            await page.keyboard.press('Enter');
            await verdict('no').waitFor({ timeout: 5000 });
            console.log(`${unitId} q${no} wrong:`, (await verdict('no').innerText()).replace(/\n+/g, ' | ').slice(0, 120));
            await page.keyboard.press('Control+A');
          }
          await page.keyboard.type(String(q.answer));
          await page.keyboard.press('Enter');
        } else {
          // 순서: 글 조각이나 그림의 노드를 Tab으로 옮겨 가며 Enter로 누른다
          const keys = await card.locator('button[data-key]').evaluateAll((list) => list.map((b) => b.getAttribute('data-key')));
          for (const id of q.answer) {
            const at = keys.indexOf((await focus()).key);
            const to = keys.indexOf(id);
            if (at < 0 || to < 0) throw new Error(`${unitId} 문제 ${no}: ${id}를 누를 수 없다`);
            for (let i = at; i < to; i++) await page.keyboard.press('Tab');
            for (let i = at; i > to; i--) await page.keyboard.press('Shift+Tab');
            await page.keyboard.press('Enter');
          }
          await tabTo(`문제 ${no}의 확인`, (f) => f.quiz === no && f.tag === 'BUTTON' && f.text === '확인', 40);
          await page.keyboard.press('Enter');
        }
        await verdict('ok').waitFor({ timeout: 5000 });
        // 맞히면 초점이 결과로 옮겨 간다(다음 Tab이 다음 문제로 간다)
        const after = await focus();
        if (after.quiz !== no || after.tag !== 'DIV') throw new Error(`${unitId} 문제 ${no}: 맞힌 뒤 초점이 결과에 없다(${after.tag})`);
      }
      console.log(`${unitId}: quizzes solved by keyboard:`, tabs, unit.quiz.map((q) => q.kind).join(','));
      await page.getByRole('heading', { name: '단원을 끝냈어요' }).waitFor({ timeout: 5000 });
      return { unit, tabTo };
    };
    await step('ds unit d09-06 (키보드로 퀴즈를 모두 풀어 완료 표시가 남는다)', async () => {
      const { tabTo } = await solveUnit('d09-06', { wrongFirst: true });
      await page.screenshot({ path: 'shots/ds-unit-done.png', fullPage: true });
      // 끝나면 다음 단원으로 가는 단추가 주 행동이다
      await tabTo('다음 단원 단추', (f) => f.tag === 'BUTTON' && f.text.startsWith('다음 단원'), 10);
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => window.location.hash === '#/ds/d09-07', null, { timeout: 5000 });
      // 완료 표시는 강의 목록에 남고 새로고침해도 남는다
      await page.goto(base + '#/ds');
      const row = page.locator('a[href="#/ds/d09-06"]');
      await row.getByText('✓ 완료').waitFor({ timeout: 5000 });
      await page.reload();
      await row.getByText('✓ 완료').waitFor({ timeout: 5000 });
      console.log('lecture row:', (await row.innerText()).replace(/\n+/g, ' | '));
      await page.screenshot({ path: 'shots/ds-lectures-done.png' });
      // 과목 고르기의 데이터 구조 카드가 이어서 할 곳을 보여 준다
      await page.goto(base + '#/');
      await page.getByRole('button', { name: '데이터 구조 이어서 하기' }).waitFor({ timeout: 5000 });
      await page.screenshot({ path: 'shots/subjects-resume.png' });
    });
    await step('ds unit d09-07 (글 조각을 순서대로 누르는 퀴즈)', async () => {
      await solveUnit('d09-07');
      await page.screenshot({ path: 'shots/ds-unit-order.png', fullPage: true });
    });
    await step('ds all units (모든 단원을 열어 그림을 끝까지 넘기고 퀴즈를 모두 푼다)', async () => {
      // 콘텐츠가 늘어도 그대로 돈다: 목록과 답을 콘텐츠 JSON에서 읽는다. 단원 본문은 열 때 불러온다
      const fs = require('fs');
      const path = require('path');
      const root = path.join(__dirname, '../../content/ds');
      const ids = JSON.parse(fs.readFileSync(path.join(root, 'lectures.json'), 'utf8')).lectures.flatMap((l) => l.units);
      let quizzes = 0;
      let frames = 0;
      for (const id of ids) {
        const unit = JSON.parse(fs.readFileSync(path.join(root, 'units', `${id}.json`), 'utf8'));
        try {
          await page.goto(base + '#/ds/' + id);
          await page.getByRole('heading', { name: unit.title, level: 1, exact: true }).waitFor({ timeout: 10000 });
          if (unit.viz) {
            const n = unit.viz.frames.length;
            await page.getByRole('button', { name: '끝으로' }).click();
            await page.locator(`[data-step="${n}"]`).waitFor({ timeout: 5000 });
            frames += n;
          }
          for (const [k, q] of unit.quiz.entries()) {
            const card = page.locator(`[data-quiz="${k + 1}"]`);
            if (q.kind === 'choice') await card.getByRole('radio').nth(q.answer).check({ timeout: 5000 });
            else if (q.kind === 'number') await card.getByRole('textbox').fill(String(q.answer));
            else for (const key of q.answer) await card.locator(`button[data-key="${key.replace(/"/g, '\\"')}"]`).click({ timeout: 5000 });
            await card.getByRole('button', { name: '확인', exact: true }).click({ timeout: 5000 });
            await card.locator('[data-verdict="ok"]').waitFor({ timeout: 5000 });
            quizzes++;
          }
          await page.getByRole('heading', { name: '단원을 끝냈어요' }).waitFor({ timeout: 5000 });
        } catch (e) {
          await page.screenshot({ path: `shots/ds-fail-${id}.png`, fullPage: true });
          throw new Error(`${id}: ${e.message.split('\n')[0]}`, { cause: e });
        }
      }
      console.log(`ds all units: ${ids.length} units, ${frames} frames, ${quizzes} quizzes`);
      await page.goto(base + '#/ds');
      const doneRows = await page.getByText('✓ 완료').count();
      console.log('lectures done rows:', doneRows);
      if (doneRows !== ids.length) throw new Error(`완료 표시가 ${doneRows}개다(단원은 ${ids.length}개)`);
      await page.screenshot({ path: 'shots/ds-lectures-all.png', fullPage: true });
    });
    await step('mobile 1-1 (390px, touch)', async () => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
      const m = await ctx.newPage();
      await m.goto(base + '#/play/v1-01');
      await m.getByLabel('빈칸 1: D를 만드는 연산자').tap();
      await m.getByLabel('빈칸 1: D를 만드는 연산자').fill('|');
      await m.getByLabel('빈칸 2: E를 만드는 연산자').fill('&');
      const run = m.getByRole('button', { name: '실행', exact: true });
      if ((await run.count()) !== 1) throw new Error(`보이는 실행 버튼이 ${await run.count()}개`);
      const box = await run.boundingBox();
      console.log('mobile run button box:', JSON.stringify(box));
      if (!box || box.y + box.height > 844 || box.y < 0) throw new Error('실행 버튼이 화면 밖에 있다');
      const wide = await m.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      console.log('mobile horizontal overflow:', wide);
      if (wide > 0) throw new Error(`폭 390px에서 가로 스크롤이 ${wide}px 생긴다`);
      await m.screenshot({ path: 'shots/mobile-before-run.png' });
      await run.tap();
      await m.getByRole('button', { name: '끝으로' }).tap({ timeout: 30000 });
      await m.getByRole('dialog').waitFor({ timeout: 10000 });
      console.log('mobile dialog:', (await m.getByRole('dialog').innerText()).replace(/\n+/g, ' | '));
      await m.screenshot({ path: 'shots/mobile-result.png' });
      await m.goto(base + '#/free');
      await m.getByRole('button', { name: '실행', exact: true }).waitFor({ timeout: 5000 });
      const freeWide = await m.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      console.log('mobile free overflow:', freeWide);
      if (freeWide > 0) throw new Error(`자유 Verilog가 폭 390px에서 가로 스크롤이 ${freeWide}px 생긴다`);
      await m.screenshot({ path: 'shots/mobile-free.png' });
      // 과목 고르기, 강의 목록, 단원 화면도 폭 390px에서 가로 스크롤이 없다(그림은 폭에 맞춰 줄인다)
      for (const [name, hash] of [
        ['subjects', '#/'],
        // 구역 고르기 줄은 줄바꿈한다
        ['stages', '#/stages'],
        ['ds', '#/ds'],
        ['ds-unit', '#/ds/d09-06?step=12'],
        ['ds-unit-01', '#/ds/d09-01?step=4'],
        // 14칸짜리 그림과 세로 띠가 있는 그림
        ['ds-unit-wide', '#/ds/d12-05?step=5'],
        ['ds-unit-strips', '#/ds/d15-01?step=4'],
      ]) {
        await m.goto(base + hash);
        // 단원 본문은 열 때 불러온다. 재생 바가 뜰 때까지 기다린다
        if (hash.includes('?step=')) await m.locator(`[data-step="${hash.split('=')[1]}"]`).waitFor({ timeout: 10000 });
        await m.waitForTimeout(400);
        const over = await m.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        console.log(`mobile ${name} overflow:`, over);
        if (over > 0) throw new Error(`${hash}가 폭 390px에서 가로 스크롤이 ${over}px 생긴다`);
        await m.screenshot({ path: `shots/mobile-${name}.png`, fullPage: name !== 'ds' });
      }
      await ctx.close();
    });
    console.log('E2E PASS');
  } catch (e) {
    console.log('E2E FAIL', e.message);
    await page.screenshot({ path: 'shots/play-fail.png' });
    process.exitCode = 1;
  } finally {
    console.log(logs.slice(-30).join('\n'));
    await browser.close();
  }
})();
