import { describe, expect, it } from 'vitest';
import { describeScene, MARKS, marksUsed, parseInline } from '../src/ds/text';
import type { DsUnit } from '../src/ds/types';

// 개념 글의 표기와 그림을 글로 옮기기 (최종계획서 17.2, 17.3)
const units = Object.values(import.meta.glob<DsUnit>('../content/ds/units/*.json', { eager: true, import: 'default' }));

describe('parseInline', () => {
  it('**굵게**와 `코드체`만 해석한다', () => {
    expect(parseInline('BST는 **넣는 순서**에 따라 `bf`가 달라요.')).toEqual([
      { kind: 'text', text: 'BST는 ' },
      { kind: 'bold', text: '넣는 순서' },
      { kind: 'text', text: '에 따라 ' },
      { kind: 'code', text: 'bf' },
      { kind: 'text', text: '가 달라요.' },
    ]);
  });

  it('표기가 없으면 글 하나다', () => {
    expect(parseInline('그냥 글')).toEqual([{ kind: 'text', text: '그냥 글' }]);
    expect(parseInline('')).toEqual([]);
  });

  it('짝이 맞지 않는 표기와 다른 표기는 글자 그대로 둔다', () => {
    expect(parseInline('2 ** 3')).toEqual([{ kind: 'text', text: '2 ** 3' }]);
    expect(parseInline('백틱 ` 하나')).toEqual([{ kind: 'text', text: '백틱 ` 하나' }]);
    expect(parseInline('*기울임* _밑줄_ <b>태그</b> [링크](x)')).toEqual([{ kind: 'text', text: '*기울임* _밑줄_ <b>태그</b> [링크](x)' }]);
  });

  it('코드체 안의 별표는 그대로다', () => {
    expect(parseInline('`a ** b`')).toEqual([{ kind: 'code', text: 'a ** b' }]);
  });

  for (const u of units) {
    it(`${u.id}: 개념 글을 조각으로 나눠도 글자가 없어지지 않는다`, () => {
      for (const p of u.concept) {
        const plain = parseInline(p)
          .map((s) => s.text)
          .join('');
        expect(plain).toBe(p.replace(/\*\*([^*]+?)\*\*|`([^`]+?)`/g, '$1$2'));
        expect(plain).not.toContain('**');
      }
    });
  }
});

describe('marksUsed', () => {
  it('그림들에 쓰인 표시를 정해진 순서로 돌려준다', () => {
    expect(
      marksUsed([
        { nodes: [{ id: 'a', at: [0, 0], text: 'A', mark: 'warn' }] },
        { edges: [{ from: 'a', to: 'a', mark: 'now' }], strips: [{ id: 's', at: [0, 1], cells: [{ text: '', mark: 'dim' }] }] },
      ]),
    ).toEqual(['now', 'warn', 'dim']);
    expect(marksUsed([{}])).toEqual([]);
    expect(MARKS).toHaveLength(6);
  });
});

describe('describeScene', () => {
  it('노드, 간선, 이름표를 글로 옮긴다', () => {
    expect(
      describeScene({
        nodes: [
          { id: 'MAR', at: [0, 0], text: 'MAR', sub: 'BF -2', mark: 'warn' },
          { id: 'MAY', at: [1, 1], text: 'MAY', order: 2 },
        ],
        edges: [{ from: 'MAR', to: 'MAY' }],
        tags: [{ text: 'A', to: 'MAR' }],
      }),
    ).toBe('노드 MAR(BF -2, 규칙이 깨진 곳), MAY(2번째). 간선 MAR–MAY. 이름표 A는 MAR.');
  });

  it('띠와 화살표, 간선의 글자', () => {
    expect(
      describeScene({
        nodes: [{ id: 'n', at: [3, 0], text: 'N' }],
        strips: [{ id: 'q', at: [0, 0], label: '큐', cells: [{ text: 'A', idx: '0', mark: 'now' }, { text: '' }] }],
        edges: [{ from: 'q:0', to: 'n', arrow: true, text: '5' }],
        tags: [{ text: 'front', to: 'q:0' }],
      }),
    ).toBe('노드 N. 큐 A(지금 보는 것), 빈칸. 간선 큐의 0번 칸→N(5). 이름표 front는 큐의 0번 칸.');
  });

  it('빈 그림', () => {
    expect(describeScene({})).toBe('빈 그림.');
  });
});
