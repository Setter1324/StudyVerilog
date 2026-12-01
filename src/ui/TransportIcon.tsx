/** 재생 바 아이콘의 이름: 처음으로, 이전, 재생, 정지, 다음, 끝으로 */
export type TransportIconName = 'first' | 'prev' | 'play' | 'pause' | 'next' | 'last';

/** 20×20 칸 안의 그림. 세로는 4~16(12px)으로 맞춘다. 모양은 예전 글자(⏮ ◀ ▶ ❚❚ ▶| ⏭)를 따른다 */
const PATHS: Record<TransportIconName, string> = {
  first: 'M2.5 4h2v12h-2zM11.5 4v12l-6-6zM17.5 4v12l-6-6z',
  prev: 'M13 4v12l-9-6z',
  play: 'M7 4v12l9-6z',
  pause: 'M5 4h3.5v12H5zM11.5 4H15v12h-3.5z',
  next: 'M4 4v12l9-6zM14 4h2v12h-2z',
  last: 'M2.5 4v12l6-6zM8.5 4v12l6-6zM15.5 4h2v12h-2z',
};

/**
 * 재생 바 단추의 아이콘. 플레이 화면과 데이터 구조 단원이 같이 쓴다. (최종계획서 6.1, 17.2)
 * 글자로 쓰면 색 이모지 글꼴이 있는 환경에서 ⏮·⏭만 이모지 상자로 바뀌므로 SVG로 그린다.
 * 장식이다: 이름은 단추의 `aria-label`이 주고, 색은 단추의 글자색(`currentColor`)을 따른다.
 */
export function TransportIcon({ name }: { name: TransportIconName }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
