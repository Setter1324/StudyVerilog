import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { placeScene, viewBoxOf } from '../../ds/layout';
import { answerReady, answerText, flipSign, gradeQuiz, togglePick, type QuizAnswer } from '../../ds/quiz';
import { describeScene } from '../../ds/text';
import type { DsQuiz } from '../../ds/types';
import { Button, Chip } from '../../ui';
import { Figure } from './Figure';
import s from './Quiz.module.css';
import { Rich } from './Rich';

const isOX = (q: DsQuiz) => q.kind === 'choice' && q.choices.length === 2 && q.choices[0] === 'O' && q.choices[1] === 'X';
const kindName = (q: DsQuiz) =>
  q.kind === 'number' ? '숫자' : q.kind === 'order' ? '순서' : q.kind === 'text' ? (q.prompt.includes('( )') ? '괄호 넣기' : '단답형') : isOX(q) ? 'O/X' : '고르기';

export interface QuizProps {
  q: DsQuiz;
  /** 문제 번호(1부터) */
  no: number;
  /** 처음 맞혔을 때 한 번 부른다 */
  onSolved: () => void;
}

/**
 * 퀴즈 하나: 보기 고르기(O/X 포함), 숫자 적기, 글 적기(단답형, 괄호 넣기), 순서대로 누르기. (최종계획서 17.2)
 * hint가 있으면 "힌트 보기" 단추로 한 줄을 보여 준다.
 * 답을 내면 맞음과 틀림, 이유를 보여 준다. 틀려도 벌점 없이 답을 바꿔 다시 낸다.
 */
export function Quiz({ q, no, onSolved }: QuizProps) {
  const id = useId();
  const [choice, setChoice] = useState<number | null>(null);
  const [text, setText] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  /** null: 아직 내지 않았다(또는 낸 뒤에 답을 바꿨다) */
  const [verdict, setVerdict] = useState<boolean | null>(null);
  const [hintOn, setHintOn] = useState(false);
  const feedback = useRef<HTMLDivElement>(null);
  const show = useMemo(() => (q.show ? placeScene(q.show) : null), [q.show]);
  const showView = useMemo(() => (show ? viewBoxOf([show]) : null), [show]);

  const answer: QuizAnswer | null = q.kind === 'choice' ? choice : q.kind === 'number' || q.kind === 'text' ? text : picked;
  const ready = answerReady(q, answer);
  const solved = verdict === true;

  // 맞히면 입력 칸이 잠기므로 초점을 결과로 옮긴다. 다음 Tab이 다음 문제로 간다
  useEffect(() => {
    if (solved) feedback.current?.focus({ preventScroll: true });
  }, [solved]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (solved || !ready) return;
    const ok = gradeQuiz(q, answer);
    setVerdict(ok);
    if (ok) onSolved();
  };
  const pick = (key: string) => {
    setPicked(togglePick(picked, key));
    setVerdict(null);
  };
  const onShow = q.kind === 'order' && !q.items;
  const names = new Map(show?.boxes.map((b) => [b.key, b.text]));

  return (
    <form className={solved ? `${s.quiz} ${s.solved}` : s.quiz} onSubmit={submit} aria-labelledby={`${id}-title`} data-quiz={no} noValidate>
      <div className={s.head}>
        <h3 id={`${id}-title`} className={s.no}>
          문제 {no}
        </h3>
        <Chip>{kindName(q)}</Chip>
        {solved && <span className={s.check}>✓ 맞힘</span>}
      </div>
      <p className={s.prompt} id={`${id}-prompt`}>
        <Rich text={q.prompt} />
      </p>

      {show && showView && (
        <div className={s.show}>
          <Figure
            placed={show}
            view={showView}
            still
            maxScale={1.1}
            title={`문제 ${no}의 그림. ${describeScene(q.show!)}`}
            pick={onShow ? { picked, onPick: pick, disabled: solved } : undefined}
          />
        </div>
      )}

      {q.kind === 'choice' && (
        <div className={isOX(q) ? `${s.choices} ${s.ox}` : s.choices} role="radiogroup" aria-labelledby={`${id}-prompt`}>
          {q.choices.map((c, i) => (
            <label key={i} className={[s.choice, choice === i ? s.on : '', choice === i && verdict === false ? s.wrong : ''].filter(Boolean).join(' ')}>
              <input
                type="radio"
                name={`${id}-choice`}
                checked={choice === i}
                disabled={solved}
                onChange={() => {
                  setChoice(i);
                  setVerdict(null);
                }}
              />
              <span>{c}</span>
            </label>
          ))}
        </div>
      )}

      {q.kind === 'number' && (
        <div className={s.number}>
          <input
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={text}
            disabled={solved}
            onChange={(e) => {
              setText(e.target.value);
              setVerdict(null);
            }}
            aria-labelledby={`${id}-prompt`}
            aria-invalid={verdict === false || undefined}
            placeholder="숫자"
          />
          {/* 휴대폰 숫자 자판에는 빼기 기호가 없어서 단추로 부호를 바꾼다 */}
          <button
            type="button"
            className={s.sign}
            disabled={solved}
            onClick={() => {
              setText(flipSign(text));
              setVerdict(null);
            }}
            aria-label="부호 바꾸기"
            title="부호 바꾸기"
          >
            ±
          </button>
          {text.trim() !== '' && !ready && <span className={s.hint}>숫자로 적어요.</span>}
        </div>
      )}

      {q.kind === 'text' && (
        <div className={`${s.number} ${s.text}`}>
          <input
            type="text"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            value={text}
            disabled={solved}
            onChange={(e) => {
              setText(e.target.value);
              setVerdict(null);
            }}
            aria-labelledby={`${id}-prompt`}
            aria-invalid={verdict === false || undefined}
            placeholder="답"
          />
        </div>
      )}

      {q.kind === 'order' && q.items && (
        <div className={s.items} role="group" aria-label="순서대로 누를 글 조각">
          {q.items.map((it, i) => {
            const at = picked.indexOf(it);
            return (
              <button
                key={i}
                type="button"
                className={at >= 0 ? `${s.item} ${s.itemOn}` : s.item}
                aria-pressed={at >= 0}
                aria-label={at >= 0 ? `${it}, ${at + 1}번째로 눌렀어요` : it}
                data-key={it}
                disabled={solved}
                onClick={() => pick(it)}
              >
                <span className={s.itemNo} aria-hidden="true">
                  {at >= 0 ? at + 1 : ''}
                </span>
                {it}
              </button>
            );
          })}
        </div>
      )}

      {q.kind === 'order' && (
        <p className={s.sequence} aria-live="polite">
          {picked.length === 0
            ? onShow
              ? '그림의 노드나 칸을 순서대로 눌러요. 다시 누르면 빠져요.'
              : '글 조각을 순서대로 눌러요. 다시 누르면 빠져요.'
            : `누른 순서: ${picked.map((k) => (onShow ? (names.get(k) ?? k) : k)).join(' → ')}`}
        </p>
      )}

      {!solved && (
        <div className={s.actions}>
          <Button type="submit" disabled={!ready}>
            확인
          </Button>
          {q.kind === 'order' && (
            <Button
              variant="secondary"
              disabled={picked.length === 0}
              onClick={() => {
                setPicked([]);
                setVerdict(null);
              }}
            >
              지우기
            </Button>
          )}
          {q.hint && (
            <Button variant="secondary" disabled={hintOn} onClick={() => setHintOn(true)}>
              힌트 보기
            </Button>
          )}
        </div>
      )}

      {q.hint && (
        <p className={s.hintLine} aria-live="polite">
          {hintOn && <Rich text={`**힌트** ${q.hint}`} />}
        </p>
      )}

      <div role="status" aria-live="polite" className={s.status}>
        {verdict !== null && (
          <div ref={feedback} tabIndex={-1} className={verdict ? `${s.feedback} ${s.ok}` : `${s.feedback} ${s.bad}`} data-verdict={verdict ? 'ok' : 'no'}>
            <p className={s.verdict}>
              <span className={s.mark} aria-hidden="true">
                {verdict ? '✓' : '×'}
              </span>
              {verdict ? `맞았어요. 답은 ${answerText(q)}.` : '아직이에요. 답을 바꿔서 다시 내 봐요. 벌점은 없어요.'}
            </p>
            <p className={s.why}>
              <Rich text={q.why} />
            </p>
          </div>
        )}
      </div>
    </form>
  );
}
