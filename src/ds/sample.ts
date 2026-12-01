// 컴포넌트 보기(#/ui)와 과목 카드에 쓰는 견본 그림. 콘텐츠가 아니라 화면 확인용이다. (최종계획서 17.2)
// 9강 콘텐츠에 아직 없는 것(띠, 세로 띠, 화살표 간선, 간선 글자, 넓은 노드, 표시 여섯 가지)을 한 장에 모았다.
import type { DsScene } from './types.ts';

export const SAMPLE_SCENE: DsScene = {
  nodes: [
    { id: 'A', at: [1, 0], text: 'A', sub: '거리 0', mark: 'done', order: 1 },
    { id: 'B', at: [3, 0], text: 'B', sub: '거리 4', mark: 'now', order: 2 },
    { id: 'C', at: [5, 0], text: 'C', sub: '거리 ∞', mark: 'warn' },
    { id: 'D', at: [1, 2], text: 'D', sub: '거리 7', mark: 'new' },
    { id: 'E', at: [3, 2], text: 'E', mark: 'gone' },
    { id: 'F', at: [5, 2], text: 'F', mark: 'dim' },
    { id: 'W', at: [7, 0], text: '10 | 20', w: 2 },
    { id: 'n1', at: [9.5, 3], text: '21' },
    { id: 'n2', at: [11, 3], text: '33', mark: 'new' },
    { id: 'n3', at: [9.5, 5], text: '45', mark: 'done' },
  ],
  edges: [
    { from: 'A', to: 'B', text: '4', arrow: true, mark: 'done' },
    { from: 'B', to: 'C', text: '2', arrow: true, mark: 'now' },
    { from: 'C', to: 'B', text: '-9', arrow: true, mark: 'warn' },
    { from: 'A', to: 'D', text: '7', mark: 'new' },
    { from: 'D', to: 'E', mark: 'gone' },
    { from: 'B', to: 'E', text: '1', arrow: true },
    { from: 'E', to: 'F', mark: 'dim' },
    { from: 'F', to: 'F', arrow: true },
    { from: 'W', to: 'W', arrow: true, text: '0', mark: 'now' },
    { from: 'C', to: 'W', arrow: true },
    { from: 'hash:0', to: 'n1', arrow: true },
    { from: 'n1', to: 'n2', arrow: true, mark: 'new' },
    { from: 'hash:2', to: 'n3', arrow: true },
    { from: 'D', to: 'queue', arrow: true, mark: 'dim' },
  ],
  strips: [
    {
      id: 'queue',
      at: [1, 4],
      label: '큐',
      cells: [
        { text: 'B', idx: '0', mark: 'gone' },
        { text: 'D', idx: '1', mark: 'now', order: 1 },
        { text: 'E', idx: '2', mark: 'done' },
        { text: 'F', idx: '3', mark: 'new' },
        { text: '', idx: '4', mark: 'dim' },
        { text: '', idx: '5' },
      ],
    },
    {
      id: 'hash',
      at: [8, 3],
      label: '해시 표',
      vertical: true,
      cells: [{ text: '•', idx: '0' }, { text: '', idx: '1', mark: 'now' }, { text: '•', idx: '2' }],
    },
  ],
  tags: [
    { text: 'cur', to: 'B' },
    { text: 'front', to: 'queue:1' },
    { text: 'rear', to: 'queue:3' },
    { text: 'a', to: 'D' },
    { text: 'f', to: 'D' },
    { text: 'h(k)', to: 'hash:1' },
  ],
};

/** 과목 카드의 작은 그림: 노드 셋짜리 트리 */
export const CARD_SCENE: DsScene = {
  nodes: [
    { id: 'a', at: [1, 0], text: '50', mark: 'done' },
    { id: 'b', at: [0, 1], text: '30', mark: 'now' },
    { id: 'c', at: [2, 1], text: '70' },
    { id: 'd', at: [3, 2], text: '80', mark: 'new' },
  ],
  edges: [
    { from: 'a', to: 'b' },
    { from: 'a', to: 'c' },
    { from: 'c', to: 'd', mark: 'new' },
  ],
  tags: [{ text: 'cur', to: 'b' }],
};
