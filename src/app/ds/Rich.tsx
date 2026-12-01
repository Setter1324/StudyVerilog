import { Fragment } from 'react';
import { parseInline } from '../../ds/text';
import s from './Rich.module.css';

/** 개념 글 한 줄. **굵게**와 `코드체`만 해석한다. (최종계획서 17.3) */
export function Rich({ text }: { text: string }) {
  return (
    <>
      {parseInline(text).map((sp, i) =>
        sp.kind === 'bold' ? (
          <strong key={i}>{sp.text}</strong>
        ) : sp.kind === 'code' ? (
          <code key={i} className={s.code}>
            {sp.text}
          </code>
        ) : (
          <Fragment key={i}>{sp.text}</Fragment>
        ),
      )}
    </>
  );
}
