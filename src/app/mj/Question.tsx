import { useState, type FormEvent } from 'react';
import { answerReady, togglePick, type QuizAnswer } from '../../ds/quiz';
import type { MjQuiz } from '../../mj/types';
import { Button } from '../../ui';
import { jaSpeech } from '../../mj/text';
import { Photo, Plain, Rich, SpeakButton } from './parts';
import s from './Question.module.css';

/** 낸 답과 채점 결과. answer가 null이면 "모르겠어요"를 눌렀다 */
export interface Shown {
  answer: QuizAnswer | null;
  ok: boolean;
}

const isOX = (q: MjQuiz) => q.kind === 'choice' && q.choices.length === 2 && q.choices[0] === 'O' && q.choices[1] === 'X';

/** 문제 유형의 이름. 꼬리표에 적는다 */
export function kindLabel(q: MjQuiz): string {
  if (q.kind === 'choice') return isOX(q) ? 'O/X' : '고르기';
  if (q.kind === 'number') return '숫자';
  if (q.kind === 'order') return '순서';
  return /\(\s*\)/.test(q.prompt) ? '괄호 넣기' : '단답형';
}

function Mark({ ok }: { ok: boolean }) {
  return (
    <svg className={s.mark} viewBox="0 0 20 20" aria-hidden="true">
      {ok ? (
        <path d="m4.5 10.5 3.5 3.5 7.5-8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <path d="m5.5 5.5 9 9m0-9-9 9" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      )}
    </svg>
  );
}

interface Props {
  q: MjQuiz;
  /** 낸 답과 결과. 아직 내지 않았으면 null */
  shown: Shown | null;
  /** 답을 낸다. null은 "모르겠어요" */
  onAnswer: (answer: QuizAnswer | null) => void;
}

/**
 * 문제 하나를 묻는다. 한 번만 답할 수 있다: 고르기와 O/X는 누르면 바로 답이 되고, 숫자·글·순서는 "확인"을 누른다.
 * 답을 낸 뒤에는 무엇이 정답이었는지 그 자리에서 보여 준다(색, 모양, 글자를 함께 쓴다).
 */
export function Question({ q, shown, onAnswer }: Props) {
  const [text, setText] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [hint, setHint] = useState(false);
  // 순서 문제의 힌트: 조각 하나의 바른 자리를 무작위로 알려 준다(힌트를 누를 때 정한다)
  const [spot, setSpot] = useState<number | null>(null);
  const orderHint = q.kind === 'order' && q.answer.length > 1;
  const done = shown !== null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!done && answerReady(q, text)) onAnswer(text);
  };

  return (
    <div className={s.question}>
      {q.photo && <Photo id={q.photo} caption={false} eager className={s.photo} />}
      <p className={s.prompt} data-quiz-prompt>
        <Rich text={q.prompt} />
        <SpeakButton text={jaSpeech(q.prompt)} className={s.speak} />
      </p>

      {q.kind === 'choice' && (
        <div className={isOX(q) ? s.ox : s.choices} role="group" aria-label="보기">
          {q.choices.map((c, i) => {
            const right = done && i === q.answer;
            const wrong = done && shown.answer === i && i !== q.answer;
            const cls = [s.choice, right ? s.right : '', wrong ? s.wrong : '', done && !right && !wrong ? s.dim : ''].filter(Boolean).join(' ');
            return (
              <button key={i} type="button" className={cls} disabled={done} data-choice={i} onClick={() => onAnswer(i)}>
                {!isOX(q) && (
                  <span className={s.badge} aria-hidden="true">
                    {i + 1}
                  </span>
                )}
                <span className={s.choiceText}>
                  <Plain text={c} />
                </span>
                {right && (
                  <span className={s.tag}>
                    <Mark ok /> 정답
                  </span>
                )}
                {wrong && (
                  <span className={s.tag}>
                    <Mark ok={false} /> 내 답
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {(q.kind === 'number' || q.kind === 'text') && (
        <form className={s.form} onSubmit={submit}>
          <input
            className={[s.input, done ? (shown.ok ? s.inputRight : s.inputWrong) : ''].filter(Boolean).join(' ')}
            type="text"
            inputMode={q.kind === 'number' ? 'decimal' : 'text'}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="done"
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={done}
            data-quiz-input
            aria-label={q.kind === 'number' ? '답(숫자)' : '답'}
            placeholder={q.kind === 'number' ? '숫자를 적어요' : '답을 적어요'}
          />
          {!done && (
            <Button type="submit" disabled={!answerReady(q, text)} data-quiz-submit>
              확인
            </Button>
          )}
        </form>
      )}

      {q.kind === 'order' && q.items && (
        <div className={s.order}>
          <p className={s.orderHelp}>{done ? '내가 누른 순서예요.' : '순서대로 눌러요. 다시 누르면 빠져요.'}</p>
          <div className={s.pool} role="group" aria-label="순서대로 누를 조각">
            {q.items.map((it) => {
              const at = picked.indexOf(it);
              return (
                <button
                  key={it}
                  type="button"
                  className={[s.piece, at >= 0 ? s.picked : ''].filter(Boolean).join(' ')}
                  disabled={done}
                  data-piece={it}
                  aria-pressed={at >= 0}
                  onClick={() => setPicked((now) => togglePick(now, it))}
                >
                  <span className={s.badge} aria-hidden="true">
                    {at >= 0 ? at + 1 : ''}
                  </span>
                  <span className={s.choiceText}>
                    <Plain text={it} />
                  </span>
                </button>
              );
            })}
          </div>
          {!done && (
            <div className={s.orderActions}>
              <Button variant="secondary" disabled={picked.length === 0} onClick={() => setPicked([])}>
                처음부터
              </Button>
              <Button disabled={!answerReady(q, picked)} data-quiz-submit onClick={() => onAnswer(picked)}>
                확인
              </Button>
            </div>
          )}
        </div>
      )}

      {!done && (
        <div className={s.helpers}>
          {(q.hint || orderHint) &&
            (hint ? (
              <p className={s.hint} role="note" data-quiz-hint>
                <b>힌트</b>{' '}
                {q.kind === 'order' && spot !== null && (
                  <>
                    {spot + 1}번째 조각은 「<Plain text={q.answer[spot] ?? ''} />」예요.{' '}
                  </>
                )}
                {q.hint && <Rich text={q.hint} />}
              </p>
            ) : (
              <button
                type="button"
                className={s.link}
                onClick={() => {
                  if (orderHint) setSpot(Math.floor(Math.random() * q.answer.length));
                  setHint(true);
                }}
              >
                힌트 보기
              </button>
            ))}
          <button type="button" className={s.link} data-quiz-skip onClick={() => onAnswer(null)}>
            모르겠어요
          </button>
        </div>
      )}
    </div>
  );
}
