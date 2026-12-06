import { describe, expect, it } from 'vitest';
import { cleanLog, parseDiagnostics } from '../src/cxx/compile';
import { blankIds, compareOutput, fillCode, outputLines } from '../src/cxx/grade';

describe('2부 채점', () => {
  it('빈칸을 채우고, 없는 값은 비운다', () => {
    expect(fillCode('a = {{b1}}; b = {{b2}};', { b1: 'x' })).toBe('a = x; b = ;');
    expect(blankIds('{{b2}} {{b1}} {{b2}}')).toEqual(['b2', 'b1']);
  });

  it('줄 끝 공백, 끝의 빈 줄, CRLF는 보지 않는다', () => {
    expect(outputLines('a  \r\nb\n\n')).toEqual(['a', 'b']);
    expect(compareOutput('1 2 3\n', '1 2 3 \r\n\n').same).toBe(true);
  });

  it('처음 다른 줄을 찾는다', () => {
    const d = compareOutput('a\nb\nc\n', 'a\nB\n');
    expect(d.same).toBe(false);
    expect(d.firstDiff).toBe(1);
    expect(d.rows[2]).toEqual({ expect: 'c', actual: undefined, same: false });
  });

  it('clang 오류 줄을 읽고 링커의 임시 파일 이름을 줄인다', () => {
    const log = "main.cpp:3:12: error: expected ';' after expression\nmain.cpp:5:1: warning: unused variable 'x'\nwasm-ld: error: /tmp/main-62bf3f.o: undefined symbol: f";
    expect(parseDiagnostics(log)).toEqual([
      { line: 3, col: 12, severity: 'error', message: "expected ';' after expression" },
      { line: 5, col: 1, severity: 'warning', message: "unused variable 'x'" },
    ]);
    expect(cleanLog(log)).toContain('wasm-ld: error: main.o: undefined symbol: f');
  });
});
