// 미디어일본어 과목의 콘텐츠 형식. content/mj/index.json, content/mj/lectures/<id>.json, content/mj/photos.json (최종계획서 19장)
// 화면은 이 형식을 그리기만 하고 강의별 코드를 쓰지 않는다. 퀴즈는 데이터 구조의 형식(DsQuiz)에 사진만 더했다.
// Node가 바로 불러올 수 있게 import에 .ts를 붙이고 런타임 TS 문법을 쓰지 않는다.
import type { DsQuiz } from '../ds/types.ts';

/**
 * 글의 꾸밈: **굵게**와 {漢字|よみ}(후리가나)만 쓴다.
 * 후리가나는 정리, 연표, 퀴즈의 문제 글·이유·힌트에 쓸 수 있다. 보기(choices)와 순서 조각(items)은 꾸밈 없이 그대로 보인다.
 */

/**
 * 사진을 붙일 수 있는 퀴즈. photo는 content/mj/photos.json의 id.
 * level은 난이도(1 쉬움, 2 보통, 3 어려움). 없으면 유형으로 정한다(src/mj/learn.ts의 levelOf).
 * note는 배우며 풀기에서 이 문제 앞에 읽을 줄의 번호(0부터, 정리 다음에 연표가 이어진다: 연표 k번은 notes.length + k).
 * 없으면 답과 문제 글이 겹치는 줄을 찾는다(src/mj/learn.ts의 neededUnit)
 */
export type MjQuiz = DsQuiz & { photo?: string; level?: 1 | 2 | 3; note?: number };

/** 연표 한 줄 */
export interface MjEvent {
  /** "1972.5.15", "1970년대 중반"처럼 적힌 그대로 */
  when: string;
  what: string;
}

/** 파트 하나 = 정리 한 묶음과 그 퀴즈. 한 번에 푸는 단위다 */
export interface MjPart {
  /** 'm13-1'. 강의 id에 순서(1부터)를 붙인다 */
  id: string;
  title: string;
  /** 정리 위에 보여 주는 사진 id */
  photo?: string;
  /** 정리. 한 줄이 한 항목이다 */
  notes: string[];
  timeline?: MjEvent[];
  quiz: MjQuiz[];
}

/** 낱말 카드 한 장. 강의자료에 일본어로 나온 말 */
export interface MjTerm {
  /** 일본어 표기. 終身雇用, サラリーマン */
  ja: string;
  /** 읽는 법(가나). 표기가 가나뿐이면 적지 않는다 */
  yomi?: string;
  /** 우리말 */
  ko: string;
  /** 한 줄 설명 */
  note?: string;
}

/** 서술형 연습. 점수는 없고, 적은 답에 핵심어가 몇 개 들었는지 보여 준 뒤 예시 답안을 펼쳐 스스로 견준다 */
export interface MjEssay {
  prompt: string;
  answer: string;
  /** 핵심어. 같은 뜻의 다른 표기는 /로 잇는다("종신고용/終身雇用") */
  keys: string[];
}

/** content/mj/lectures/<id>.json */
export interface MjLecture {
  /** 'm13' */
  id: string;
  /** 강의자료의 번호. 13~23(22는 자료가 없다) */
  no: number;
  title: string;
  /** 목록에 보일 한 줄 */
  topics: string;
  /** 목록과 강의 머리에 보여 주는 사진 id */
  cover?: string;
  /** 이 강의의 움직이는 그림. 없으면 묶음(theme)의 것을 쓴다 */
  sticker?: string;
  parts: MjPart[];
  terms: MjTerm[];
  essays?: MjEssay[];
}

/** 목록에 쓰는 강의 요약. content/mj/make-index.mjs가 강의 파일에서 만든다 */
export interface MjLectureMeta {
  id: string;
  no: number;
  title: string;
  topics: string;
  cover?: string;
  sticker?: string;
  /** 파트마다 id, 제목, 문제 수 */
  parts: { id: string; title: string; quiz: number }[];
  /** 낱말 수 */
  terms: number;
  /** 서술형 연습 수 */
  essays: number;
}

/** 강의 묶음(주제). 목록 화면이 이 순서로 묶어 보여 준다 */
export interface MjTheme {
  id: string;
  title: string;
  /** 이 묶음의 움직이는 그림(src/app/mj/Sticker.tsx의 이름) */
  sticker: string;
  lectures: string[];
}

/**
 * content/mj/index.json 전체. 과목 고르기 화면이 강의 본문을 읽지 않고도 진행도를 보여 줄 수 있게
 * 강의마다 파트와 문제 수를 여기에도 적는다(tests/mj-content.test.ts가 본문과 같은지 본다).
 */
export interface MjIndex {
  subject: string;
  /** 초안 안내 */
  draft: string;
  themes: MjTheme[];
  lectures: MjLectureMeta[];
}

/** 사진 한 장. 파일은 content/mj/photos/<file>. 퍼블릭 도메인이나 CC0인 것만 싣는다(최종계획서 15.1, 19장) */
export interface MjPhoto {
  id: string;
  /** 'shuri-castle.jpg' */
  file: string;
  w: number;
  h: number;
  /** 화면 읽기 프로그램용 설명 */
  alt: string;
  /** 사진 아래 한 줄 */
  caption: string;
  /** 찍은 사람이나 낸 곳 */
  credit: string;
  /** 'Public domain' 또는 'CC0' */
  license: string;
  /** 출처(Wikimedia Commons 파일 쪽 주소) */
  source: string;
}

/** content/mj/photos.json */
export interface MjPhotos {
  note: string;
  photos: MjPhoto[];
}
