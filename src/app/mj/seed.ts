/**
 * 새 씨앗. 한 번 풀기를 시작할 때와 단추를 눌렀을 때만 부른다(화면을 그리는 중에는 부르지 않는다).
 * 문제를 섞는 일은 이 씨앗으로 만든 난수(src/fx/random.ts)가 한다.
 */
export const newSeed = (): number => (Math.random() * 0x100000000) >>> 0;

/** 지금 시각(ms). 단추를 눌렀을 때만 부른다 */
export const nowMs = (): number => performance.now();
