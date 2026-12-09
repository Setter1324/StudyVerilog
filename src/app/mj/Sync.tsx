import { useEffect, useState } from 'react';
import { decodeShare, encodeShare, shareSummary, type ShareData } from '../../mj/share';
import { useMj } from '../../state/mjProgress';
import { Button } from '../../ui';
import { TopBar } from '../TopBar';
import p from './Photos.module.css';
import s from './Sync.module.css';

function Summary({ data, label }: { data: ShareData; label: string }) {
  const sum = shareSummary(data);
  return (
    <ul className={s.sum} aria-label={label}>
      <li>
        <b>{sum.solved}</b>맞힌 문제
      </li>
      <li>
        <b>{sum.wrong}</b>오답 노트
      </li>
      <li>
        <b>{sum.stars}</b>별
      </li>
      <li>
        <b>{sum.known}</b>아는 낱말
      </li>
      <li>
        <b>{sum.xp}</b>점수
      </li>
    </ul>
  );
}

/** 복사. 클립보드를 쓸 수 없으면(오래된 Safari, http) false: 화면이 코드 칸을 골라 두고 손으로 복사하게 한다 */
async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** 공유 시트(메시지, 메모, 에어드롭)로 보낼 수 있나. 휴대폰과 아이패드의 Safari에 있다 */
const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

/**
 * 기록 옮기기(#/mj/sync): 미디어일본어의 진행도와 오답 노트를 짧은 코드로 복사해 다른 기기(아이패드, 휴대폰)에 붙여 넣는다.
 * 서버가 없어서 코드 자체가 기록이다. 붙여 넣으면 이 기기의 기록에 합친다(어느 쪽도 지우지 않는다). (최종계획서 19.3)
 */
export function Sync() {
  const shareData = useMj((m) => m.shareData);
  const importShare = useMj((m) => m.importShare);
  // 지금 기기의 요약은 화면을 그릴 때마다 새로 읽는다
  useMj((m) => m.q);
  const [code, setCode] = useState('');
  const [copied, setCopied] = useState<'' | 'ok' | 'manual'>('');
  const [paste, setPaste] = useState('');
  const [found, setFound] = useState<ShareData | null>(null);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [area, setArea] = useState<HTMLTextAreaElement | null>(null);

  const make = async () => {
    const c = await encodeShare(shareData());
    setCode(c);
    setCopied((await copy(c)) ? 'ok' : 'manual');
  };

  // 처음 누를 때는 코드 칸이 아직 없다. 칸이 그려진 뒤에 골라 둔다
  useEffect(() => {
    if (copied === 'manual') area?.select();
  }, [copied, area, code]);

  const send = () => navigator.share({ title: '미디어일본어 기록 코드', text: code }).catch(() => undefined);

  const check = async () => {
    setError('');
    setFound(null);
    setDone(false);
    try {
      setFound(await decodeShare(paste));
    } catch (e) {
      setError(e instanceof Error ? e.message : '코드를 읽지 못했어요.');
    }
  };

  const apply = () => {
    if (!found) return;
    importShare(found);
    setFound(null);
    setPaste('');
    setDone(true);
  };

  return (
    <div className={p.page}>
      <TopBar current="mjSync" />
      <main className={p.main}>
        <a className={p.back} href="#/mj">
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M12 4 6 10l6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          강의 목록
        </a>
        <h1 className={p.title}>기록 옮기기</h1>
        <p className={p.lede}>
          휴대폰에서 푼 기록을 아이패드로(또는 그 반대로) 옮겨요. 이 기기에서 코드를 복사해 메모나 메시지로 보내고, 다른 기기의 이 화면에 붙여 넣으면 돼요. 미디어일본어의 맞힌 문제, 오답 노트, 별, 아는 낱말,
          점수만 옮겨요.
        </p>

        <section className={s.box} aria-labelledby="sync-out">
          <h2 id="sync-out" className={s.h2}>
            <span className={s.step}>1</span> 이 기기의 기록 복사하기
          </h2>
          <Summary data={shareData()} label="이 기기의 기록" />
          <Button onClick={() => void make()} data-sync-make>
            코드 만들고 복사하기
          </Button>
          {code && (
            <>
              <textarea ref={setArea} className={s.code} value={code} readOnly rows={4} aria-label="기록 코드" data-sync-code onFocus={(e) => e.currentTarget.select()} />
              <p className={s.note} role="status">
                {copied === 'ok' ? `복사했어요! (${code.length}글자) 다른 기기에 붙여 넣어 주세요.` : '코드를 골라 두었어요. 길게 눌러 복사해 주세요.'}
              </p>
              {canShare && (
                <Button variant="secondary" onClick={() => void send()} data-sync-share>
                  메시지나 메모로 보내기
                </Button>
              )}
            </>
          )}
        </section>

        <section className={s.box} aria-labelledby="sync-in">
          <h2 id="sync-in" className={s.h2}>
            <span className={s.step}>2</span> 다른 기기의 코드 붙여 넣기
          </h2>
          <textarea
            className={s.code}
            value={paste}
            onChange={(e) => setPaste(e.target.value)}
            rows={4}
            placeholder="MJ1Z.로 시작하는 코드를 붙여 넣어요"
            aria-label="붙여 넣을 코드"
            data-sync-paste
          />
          <Button variant="secondary" onClick={() => void check()} disabled={paste.trim() === ''} data-sync-check>
            코드 읽기
          </Button>
          {error && (
            <p className={s.error} role="alert">
              {error}
            </p>
          )}
          {found && (
            <div className={s.found}>
              <p className={s.note}>이 코드에 든 기록이에요. 합치면 이 기기의 기록은 지우지 않고, 더 잘한 쪽을 남겨요.</p>
              <Summary data={found} label="코드에 든 기록" />
              <Button onClick={apply} data-sync-apply>
                이 기기의 기록에 합치기
              </Button>
            </div>
          )}
          {done && (
            <p className={s.ok} role="status" data-sync-done>
              기록을 합쳤어요!
            </p>
          )}
        </section>
      </main>
    </div>
  );
}
