// 데이터 구조 과목의 콘텐츠 형식. content/ds/lectures.json, content/ds/units/<id>.json (최종계획서 17.3)
// 단계(frame)는 미리 만들어 둔 그림 한 장이다. 화면은 계산하지 않고 그리기만 한다.

export interface DsLecture {
  /** 'd09' */
  id: string;
  no: number;
  title: string;
  /** 목록에 보일 한 줄 */
  topics: string;
  exam: 'mid' | 'final';
  /** 1부(개념) 단원 id. 이 순서로 푼다. 비어 있으면 "준비 중" */
  units: string[];
}

/** 단원 하나 = 개념 하나. 개념 글 → 그림 → 퀴즈 순서로 보여 준다 */
export interface DsUnit {
  /** 'd09-01' */
  id: string;
  title: string;
  /** 초안이면 그 이유 */
  draft?: string;
  /** 개념 문단. **굵게**와 `코드체`만 쓴다 */
  concept: string[];
  viz?: DsViz;
  quiz: DsQuiz[];
}

export interface DsViz {
  title: string;
  /** 칸을 세는 법. 예: "노드 1개 = 4칸(data, left, right, bf)" */
  unit?: string;
  /** 공간 복잡도. 예: "O(n)" */
  space?: string;
  frames: DsFrame[];
}

/**
 * 표시. 화면은 색, 모양, 글자를 함께 써서 구분한다.
 * now 지금 보는 것(반짝인다) · done 끝난 것(방문, 확정) · new 방금 생긴 것 ·
 * gone 없어진 것(삭제, 가지치기) · warn 규칙이 깨진 곳 · dim 이번 단계와 상관없는 것
 */
export type DsMark = 'now' | 'done' | 'new' | 'gone' | 'warn' | 'dim';

/** 그림 한 장. 격자 크기는 적지 않는다(화면이 자리에서 구한다) */
export interface DsScene {
  nodes?: DsNode[];
  edges?: DsEdge[];
  strips?: DsStrip[];
  tags?: DsTag[];
}

export interface DsFrame extends DsScene {
  /** 자막 한 줄 */
  say: string;
  mem?: DsMem;
}

export interface DsNode {
  /** ':'을 쓰지 않는다. 같은 id는 단계 사이에서 자리를 옮겨 간다 */
  id: string;
  /** 격자 자리 [x, y]. 소수도 된다 */
  at: [number, number];
  text: string;
  /** 아래 작은 글씨(BF, 거리 등) */
  sub?: string;
  /** 가로 칸 수. 기본 1 */
  w?: number;
  mark?: DsMark;
  /** 순서 번호(방문 순서) */
  order?: number;
}

export interface DsEdge {
  /** 노드 id, 띠 id, 또는 '띠id:칸번호' */
  from: string;
  to: string;
  /** 가중치 같은 글자 */
  text?: string;
  /** 화살표(포인터, 방향 간선) */
  arrow?: boolean;
  mark?: DsMark;
}

/** 칸이 한 줄로 붙은 띠: 배열, 스택, 큐, 해시 테이블 */
export interface DsStrip {
  id: string;
  /** 첫 칸의 자리. 칸은 한 칸씩 오른쪽(vertical이면 아래)으로 놓인다 */
  at: [number, number];
  label?: string;
  vertical?: boolean;
  cells: DsCell[];
}

export interface DsCell {
  text: string;
  /** 칸 밖에 적는 번호(인덱스) */
  idx?: string;
  mark?: DsMark;
  order?: number;
}

/** 이름표: 변수가 가리키는 곳(cur, front, root) */
export interface DsTag {
  text: string;
  /** 노드 id 또는 '띠id:칸번호' */
  to: string;
}

/** 이 단계에서 쓰는 메모리(칸 수) */
export interface DsMem {
  /** 구조가 쓰는 칸 */
  struct: number;
  /** 연산 중에 더 쓰는 칸(재귀 스택, 큐, 보조 배열, 임시 포인터) */
  extra: number;
  note?: string;
}

interface QuizBase {
  prompt: string;
  /** 답을 낸 뒤 보여 주는 이유 */
  why: string;
  /** 문제와 함께 보여 주는 그림 */
  show?: DsScene;
}

export type DsQuiz =
  /** O/X도 choices가 둘인 choice다. answer는 choices의 번호(0부터) */
  | (QuizBase & { kind: 'choice'; choices: string[]; answer: number })
  | (QuizBase & { kind: 'number'; answer: number })
  /**
   * 순서대로 누른다. items가 있으면 글 조각을 누르고 answer는 items를 바르게 늘어놓은 것이다.
   * items가 없으면 show의 노드나 칸을 누르고 answer는 그 id다(일부만 눌러도 되는 문제가 있다).
   */
  | (QuizBase & { kind: 'order'; items?: string[]; answer: string[] });
