// 미디어일본어 스모크 테스트: 휴대폰과 아이패드 크기에서 퀴즈를 풀고, 폭죽이 그려지는지, 진행도가 남는지 본다. (최종계획서 19장)
// 끝에는 모든 문제를 한 번씩 푼다. shots.yml에서 돈다. 정답은 콘텐츠 JSON에서 읽는다. 장면은 shots/에 남긴다.
/* global document -- page.evaluate 안의 코드는 브라우저에서 돈다 */
const fs = require('fs');
const path = require('path');
const { chromium } = require(process.env.PW_PATH || 'playwright');

const root = path.join(__dirname, '..', '..', 'content', 'mj');
const index = JSON.parse(fs.readFileSync(path.join(root, 'index.json'), 'utf8'));
const lectures = index.lectures.map((l) => JSON.parse(fs.readFileSync(path.join(root, 'lectures', `${l.id}.json`), 'utf8')));
const base = process.env.BASE || 'http://localhost:4173/StudyVerilog/';

/** 'm13-1:4' → 문제 */
const quizOf = (key) => {
  const [part, n] = key.split(':');
  const q = lectures.flatMap((l) => l.parts).find((p) => p.id === part)?.quiz[Number(n)];
  if (!q) throw new Error(`없는 문제 ${key}`);
  return q;
};

/** 축하 판(캔버스)에 그려진 점의 수 */
const painted = (page) =>
  page.evaluate(() => {
    const c = document.querySelector('canvas[data-party]');
    if (!c || c.width === 0) return 0;
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++;
    return n;
  });

const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/** 지금 문제에 답한다. right가 false면 일부러 틀린다. 답한 문제의 이름을 돌려준다 */
async function answer(page, right = true) {
  const key = await page.locator('[data-quiz-key]').getAttribute('data-quiz-key');
  const q = quizOf(key);
  if (q.kind === 'choice') {
    // 무작위·모의고사·오답 노트는 보기를 섞으므로 글로 찾는다
    const want = right ? q.choices[q.answer] : q.choices[(q.answer + 1) % q.choices.length];
    const at = await page.$$eval('[data-choice]', (els, text) => els.findIndex((e) => [...e.querySelectorAll('span')].some((s) => s.textContent === text)), want);
    if (at < 0) throw new Error(`${key}: 보기 "${want}"가 화면에 없다`);
    await page.locator('[data-choice]').nth(at).click();
  } else if (q.kind === 'number' || q.kind === 'text') {
    await page.fill('[data-quiz-input]', right ? String(q.kind === 'text' ? q.answer[0] : q.answer) : '0000');
    await page.click('[data-quiz-submit]');
  } else {
    // 조각은 이름이 똑같은 것을 누른다("단카이 주니어"와 "포스트 단카이 주니어"처럼 한쪽이 다른 쪽에 들어 있는 조각이 있다)
    for (const it of right ? q.answer : [...q.answer].reverse()) {
      const at = await page.$$eval('[data-piece]', (els, text) => els.findIndex((e) => e.getAttribute('data-piece') === text), it);
      if (at < 0) throw new Error(`${key}: 조각 "${it}"가 화면에 없다`);
      await page.locator('[data-piece]').nth(at).click();
    }
    await page.click('[data-quiz-submit]');
  }
  const got = await page.locator('[data-quiz-result]').getAttribute('data-quiz-result');
  if (got !== (right ? 'ok' : 'no')) throw new Error(`${key}: ${right ? '정답' : '오답'}을 냈는데 결과가 "${got}"`);
  return key;
}

/** 배우며 풀기: 읽기 카드가 나와 있으면 "읽었어요, 문제 풀기"를 누른다. 읽기 카드였으면 true */
async function readIfShown(page) {
  await page.locator('[data-learn-read], [data-quiz-key]').first().waitFor();
  if (!(await page.locator('[data-learn-read]').count())) return false;
  await page.click('[data-learn-next]');
  await page.locator('[data-quiz-key]').waitFor();
  return true;
}

/** 다음 문제로. 답한 바로 뒤에는 단추가 잠깐 눌리지 않아서(두 번 눌림 막기), 넘어갈 때까지 다시 누른다 */
async function next(page) {
  for (let tries = 0; ; tries++) {
    await page.waitForTimeout(tries === 0 ? 400 : 200);
    await page.click('[data-quiz-next]');
    try {
      await page.locator('[data-quiz-result]').waitFor({ state: 'detached', timeout: 1500 });
      return;
    } catch (e) {
      if (tries >= 3) throw new Error('다음 문제로 넘어가지 않는다', { cause: e });
    }
  }
}

/**
 * 강의 하나의 화면을 휴대폰 폭에서 열어 보고, 모든 문제를 푼다(강의 전체 풀기는 문제와 보기를 섞어 낸다).
 * 콘텐츠의 정답이 화면에서도 정답인지, 가로로 넘치는 곳이 없는지 본다. 푼 문제 수를 돌려준다.
 */
async function sweep(open, lecture) {
  const page = await open({ width: 390, height: 844 });
  // 강의 화면(정리, 낱말 표, 서술형 연습)도 휴대폰 폭에서 넘치지 않아야 한다
  await page.goto(`${base}#/mj/${lecture.id}`);
  await page.locator(`[data-mj-part="${lecture.parts[lecture.parts.length - 1].id}"]`).waitFor();
  const wide = await overflow(page);
  if (wide > 1) throw new Error(`${lecture.id} 강의 화면: 폭 390px에서 가로로 ${wide}px 넘친다`);
  await page.goto(`${base}#/mj/quiz/${lecture.id}`);
  await page.locator('[data-quiz-key]').waitFor();
  const total = lecture.parts.reduce((n, p) => n + p.quiz.length, 0);
  const seen = new Set();
  for (let i = 0; i < total; i++) {
    const key = await answer(page);
    seen.add(key);
    const over = await overflow(page);
    if (over > 1) throw new Error(`${key}: 폭 390px에서 가로로 ${over}px 넘친다`);
    await next(page);
  }
  await page.locator('[data-quiz-done]').waitFor();
  const score = await page.locator('[data-quiz-score]').getAttribute('data-quiz-score');
  if (score !== `${total}/${total}` || seen.size !== total) throw new Error(`${lecture.id}: 모두 맞혔는데 점수가 ${score}, 푼 문제는 ${seen.size}개(${total}개여야 한다)`);
  await page.context().close();
  return total;
}

const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('kwss-mj') ?? '{"state":{}}').state);

(async () => {
  const browser = await chromium.launch();
  const logs = [];
  const open = async (viewport, extra = {}) => {
    const ctx = await browser.newContext({ viewport, hasTouch: true, ...extra });
    const page = await ctx.newPage();
    page.on('console', (m) => m.type() === 'error' && logs.push(`[console] ${m.text()}`));
    page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
    return page;
  };
  fs.mkdirSync('shots', { recursive: true });

  try {
    const first = lectures[0];
    const part = first.parts[0];

    // ── 휴대폰(390×844) ──
    const page = await open({ width: 390, height: 844 });
    await page.goto(`${base}#/mj`);
    await page.locator('[data-mj-resume]').waitFor();
    if ((await overflow(page)) > 1) throw new Error('첫 화면: 폭 390px에서 가로 스크롤이 있다');
    await page.screenshot({ path: 'shots/mj-home-390.png', fullPage: true });

    // 1) "시작하기"로 첫 파트를 정리를 읽으며(배우며 풀기) 모두 맞힌다
    await page.click('[data-mj-resume]');
    if (!(await readIfShown(page))) throw new Error('시작하기: 첫 문제 앞에 읽기 카드가 없다');
    if (!page.url().endsWith(`#/mj/learn/${part.id}`)) throw new Error(`시작하기가 ${part.id}의 배우며 풀기로 가지 않았다: ${page.url()}`);
    for (let i = 0; i < part.quiz.length; i++) {
      if (i > 0) await readIfShown(page);
      await answer(page);
      if (i === 0) {
        // 폭죽: 왼쪽·오른쪽·아래에서 터지고 위에서 내린다. 판에 무언가 그려져야 한다
        await page.waitForTimeout(450);
        const n = await painted(page);
        if (n < 200) throw new Error(`맞혔는데 축하 판에 그려진 것이 없다(${n})`);
        await page.screenshot({ path: 'shots/mj-correct-390.png' });
        console.log(`ok 첫 문제 정답 → 축하 판에 ${n}점`);
      }
      if (i === 2) {
        await page.waitForTimeout(600);
        await page.screenshot({ path: 'shots/mj-combo-390.png' });
      }
      if ((await overflow(page)) > 1) throw new Error(`${part.id} 문제 ${i + 1}: 가로 스크롤이 있다`);
      await next(page);
    }
    await page.locator('[data-quiz-done]').waitFor();
    const score = await page.locator('[data-quiz-score]').getAttribute('data-quiz-score');
    if (score !== `${part.quiz.length}/${part.quiz.length}`) throw new Error(`모두 맞혔는데 점수가 ${score}`);
    if ((await page.getByRole('img', { name: '별 3개(3개 중)' }).count()) === 0) throw new Error('모두 맞혔는데 별 3개가 아니다');
    await page.waitForTimeout(900);
    await page.screenshot({ path: 'shots/mj-finish-390.png' });
    let st = await saved(page);
    if (st.stars?.[part.id] !== 3 || st.bestCombo !== part.quiz.length) throw new Error(`저장이 다르다: ${JSON.stringify({ stars: st.stars, bestCombo: st.bestCombo })}`);
    console.log(`ok ${part.id} ${score}, 별 3개, 이어 맞힌 수 ${st.bestCombo}`);

    // 2) 다음 파트에서 한 문제를 틀리면 오답 노트에 들어가고, 다시 맞히면 빠진다
    const second = first.parts[1] ?? part;
    await page.goto(`${base}#/mj/quiz/${second.id}`);
    await page.locator('[data-quiz-key]').waitFor();
    const missed = await answer(page, false);
    const shown = await page.locator('[data-quiz-result]').innerText();
    if (!shown.includes('정답')) throw new Error('틀렸을 때 정답을 보여 주지 않는다');
    await page.screenshot({ path: 'shots/mj-wrong-390.png' });
    await page.goto(`${base}#/mj/quiz/review`);
    await page.locator('[data-quiz-key]').waitFor();
    const again = await answer(page);
    if (again !== missed) throw new Error(`오답 노트에 ${missed}가 아니라 ${again}가 나왔다`);
    await next(page);
    await page.locator('[data-quiz-done]').waitFor();
    await page.goto(`${base}#/mj`);
    await page.goto(`${base}#/mj/quiz/review`);
    await page.getByRole('heading', { name: '오답 노트가 비었어요' }).waitFor();
    console.log(`ok 오답 노트: ${missed}를 틀리고 다시 맞혔다`);

    // 3) 낱말 카드: 뒤집고 "알아요"
    await page.goto(`${base}#/mj/cards/${first.id}`);
    await page.locator('[data-card]').waitFor();
    await page.click('[data-card-flip]');
    if ((await page.locator('[data-card]').getAttribute('data-flipped')) !== 'true') throw new Error('카드가 뒤집히지 않았다');
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'shots/mj-cards-390.png' });
    await page.click('[data-card-known]');
    st = await saved(page);
    if (Object.keys(st.known ?? {}).length !== 1) throw new Error('아는 낱말이 저장되지 않았다');
    if ((await overflow(page)) > 1) throw new Error('낱말 카드: 가로 스크롤이 있다');
    console.log('ok 낱말 카드');

    // 4) 짝 맞추기: 여섯 쌍을 모두 맞춘다
    await page.goto(`${base}#/mj/match/${first.id}`);
    await page.locator('[data-match-board]').waitFor();
    const tiles = await page.$$eval('[data-match-board] button', (els) => els.map((e, i) => ({ i, pair: e.dataset.pair, side: e.dataset.side })));
    const tile = (i) => page.locator('[data-match-board] button').nth(i);
    for (const ja of tiles.filter((t) => t.side === 'ja')) {
      await tile(ja.i).click();
      await tile(tiles.find((t) => t.side === 'ko' && t.pair === ja.pair).i).click();
    }
    await page.locator('[data-match-done]').waitFor();
    await page.waitForTimeout(700);
    await page.screenshot({ path: 'shots/mj-match-390.png' });
    st = await saved(page);
    if (!(st.matchBest?.[first.id] > 0)) throw new Error('짝 맞추기 기록이 저장되지 않았다');
    console.log(`ok 짝 맞추기 ${Math.round(st.matchBest[first.id])}ms`);

    // 5) 과목 고르기: 진행도가 보이고 "이어서 하기"가 된다
    await page.goto(base);
    const card = page.locator('section[aria-labelledby="subject-mj"]');
    await card.waitFor();
    const text = await card.innerText();
    if (!text.includes('이어서 하기') || !text.includes(`${part.quiz.length + 1} /`)) throw new Error(`과목 카드에 진행이 보이지 않는다: ${text}`);
    console.log('ok 과목 고르기의 진행도');

    // ── 아이패드 세로(820×1180): 모의고사 ──
    const pad = await open({ width: 820, height: 1180 });
    await pad.goto(`${base}#/mj`);
    await pad.locator('[data-mj-resume]').waitFor();
    if ((await overflow(pad)) > 1) throw new Error('첫 화면: 폭 820px에서 가로 스크롤이 있다');
    await pad.screenshot({ path: 'shots/mj-home-820.png', fullPage: true });
    await pad.goto(`${base}#/mj/quiz/exam`);
    await pad.locator('[data-quiz-key]').waitFor();
    const total = Math.min(20, lectures.reduce((n, l) => n + l.parts.reduce((m, p) => m + p.quiz.length, 0), 0));
    for (let i = 0; i < total; i++) {
      // 세 문제마다 하나씩 틀린다
      await answer(pad, i % 3 !== 2);
      if (i === 1) {
        await pad.waitForTimeout(500);
        await pad.screenshot({ path: 'shots/mj-exam-820.png' });
      }
      await next(pad);
    }
    await pad.locator('[data-quiz-done]').waitFor();
    const examScore = await pad.locator('[data-quiz-score]').getAttribute('data-quiz-score');
    const want = `${total - Math.floor(total / 3)}/${total}`;
    if (examScore !== want) throw new Error(`모의고사 점수가 ${examScore}(바라는 값 ${want})`);
    await pad.waitForTimeout(600);
    await pad.screenshot({ path: 'shots/mj-exam-result-820.png', fullPage: true });
    console.log(`ok 모의고사 ${examScore}`);

    // ── 아이패드 가로(1180×820): 강의 정리 ──
    const wide = await open({ width: 1180, height: 820 });
    await wide.goto(`${base}#/mj/${first.id}`);
    await wide.locator(`[data-mj-part="${part.id}"]`).waitFor();
    if ((await overflow(wide)) > 1) throw new Error('강의: 폭 1180px에서 가로 스크롤이 있다');
    await wide.screenshot({ path: 'shots/mj-lecture-1180.png' });
    console.log('ok 강의 정리');

    // ── "움직임 줄이기"를 켠 기기: 폭죽을 그리지 않는다 ──
    const calm = await open({ width: 390, height: 844 }, { reducedMotion: 'reduce' });
    await calm.goto(`${base}#/mj/quiz/${part.id}`);
    await calm.locator('[data-quiz-key]').waitFor();
    await answer(calm);
    await calm.waitForTimeout(300);
    const quiet = await painted(calm);
    if (quiet !== 0) throw new Error(`움직임 줄이기인데 축하 판에 ${quiet}점이 그려졌다`);
    console.log('ok 움직임 줄이기에서는 폭죽이 없다');

    // ── 사진: 출처 화면의 사진이 모두 뜬다 ──
    const photos = JSON.parse(fs.readFileSync(path.join(root, 'photos.json'), 'utf8')).photos;
    const gallery = await open({ width: 820, height: 1180 });
    await gallery.goto(`${base}#/mj/photos`);
    await gallery.getByRole('heading', { name: '사진 출처' }).waitFor();
    const imgs = gallery.locator('main img');
    if ((await imgs.count()) !== photos.length) throw new Error(`사진 출처: 사진이 ${await imgs.count()}장(목록은 ${photos.length}장)`);
    for (let i = 0; i < photos.length; i++) {
      // 사진은 보일 때 받는다(loading="lazy")
      await imgs.nth(i).scrollIntoViewIfNeeded();
      const shown = await gallery
        .waitForFunction((n) => document.querySelectorAll('main img')[n]?.naturalWidth > 0, i, { timeout: 10000 })
        .then(() => true)
        .catch(() => false);
      if (!shown) throw new Error(`사진 "${photos[i].id}"(${photos[i].file})가 뜨지 않는다`);
    }
    if ((await overflow(gallery)) > 1) throw new Error('사진 출처: 폭 820px에서 가로 스크롤이 있다');
    console.log(`ok 사진 ${photos.length}장`);

    // ── 배우며 풀기: 정리를 읽고(읽기 카드) 문제를 푸는 일이 번갈아 나오고, 끝나면 별을 준다 ──
    const learnPart = lectures[1].parts[0];
    const learner = await open({ width: 390, height: 844 });
    await learner.goto(`${base}#/mj/learn/${learnPart.id}`);
    let reads = 0;
    let wrongKey = null;
    for (let i = 0; i < learnPart.quiz.length; i++) {
      await learner.locator('[data-learn-read], [data-quiz-key]').first().waitFor();
      if (await learner.locator('[data-learn-read]').count()) {
        reads++;
        await learner.click('[data-learn-next]');
      }
      await learner.locator('[data-quiz-key]').waitFor();
      // 첫 문제는 일부러 틀려서 오답 노트에 남긴다
      const k = await answer(learner, i !== 0);
      if (i === 0) wrongKey = k;
      await next(learner);
    }
    await learner.locator('[data-quiz-done]').waitFor();
    if (reads < 2) throw new Error(`배우며 풀기: 읽기 카드가 ${reads}번(두 번 이상이어야 번갈아 나온다)`);
    const learned = await saved(learner);
    if (!learned.stars?.[learnPart.id]) throw new Error('배우며 풀기: 파트를 끝냈는데 별이 없다');
    if (!(learned.xp > 0)) throw new Error('배우며 풀기: 점수가 오르지 않았다');
    if ((await overflow(learner)) > 1) throw new Error('배우며 풀기: 폭 390px에서 가로 스크롤이 있다');
    console.log(`ok 배우며 풀기(읽기 ${reads}번, 점수 ${learned.xp})`);

    // ── 오답 노트(#/mj/wrong): 틀린 문제가 모여 있다 ──
    await learner.goto(`${base}#/mj/wrong`);
    await learner.locator(`[data-wrong-key="${wrongKey}"]`).waitFor();
    if ((await overflow(learner)) > 1) throw new Error('오답 노트: 폭 390px에서 가로 스크롤이 있다');
    console.log('ok 오답 노트 목록');

    // ── 기록 옮기기: 이 기기의 코드를 새 기기(빈 저장소)에 붙여 넣으면 같은 기록이 된다 ──
    await learner.goto(`${base}#/mj/sync`);
    await learner.click('[data-sync-make]');
    const code = await learner.inputValue('[data-sync-code]');
    if (!code.startsWith('MJ1')) throw new Error(`기록 옮기기: 코드가 이상하다(${code.slice(0, 20)})`);
    const other = await open({ width: 820, height: 1180 });
    await other.goto(`${base}#/mj/sync`);
    await other.fill('[data-sync-paste]', code);
    await other.click('[data-sync-check]');
    await other.click('[data-sync-apply]');
    await other.locator('[data-sync-done]').waitFor();
    const moved = await saved(other);
    if (moved.q?.[wrongKey]?.last !== 'no' || moved.stars?.[learnPart.id] !== learned.stars[learnPart.id] || moved.xp !== learned.xp)
      throw new Error('기록 옮기기: 붙여 넣은 기록이 원래 기록과 다르다');
    await other.fill('[data-sync-paste]', 'hello');
    await other.click('[data-sync-check]');
    await other.getByRole('alert').waitFor();
    console.log(`ok 기록 옮기기(코드 ${code.length}글자)`);

    // ── 모든 문제: 강의마다 전체 풀기로 한 번씩 맞힌다(휴대폰 폭, 다섯 강의씩 함께) ──
    const queue = [...lectures];
    let solved = 0;
    await Promise.all(
      Array.from({ length: 5 }, async () => {
        for (let l = queue.shift(); l; l = queue.shift()) {
          // 기다린 뒤에 더한다(solved += await …는 기다리기 전의 값에 더해서 다른 줄이 더한 것을 잃는다)
          const n = await sweep(open, l);
          solved += n;
        }
      }),
    );
    const all = lectures.reduce((n, l) => n + l.parts.reduce((m, p) => m + p.quiz.length, 0), 0);
    if (solved !== all) throw new Error(`문제 ${all}개 가운데 ${solved}개만 풀었다`);
    console.log(`ok 모든 문제 ${solved}개를 폭 390px에서 풀었다`);

    if (logs.length) throw new Error(`콘솔 오류:\n${logs.join('\n')}`);
    console.log('ok 미디어일본어 스모크 테스트');
  } catch (e) {
    console.error(String(e));
    if (logs.length) console.error(logs.join('\n'));
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})();
