// 일본어 읽어 주기: 브라우저의 음성 합성(speechSynthesis)으로 읽는다. 음원 파일과 의존성 없이 쓴다. (최종계획서 19장)
// 효과음처럼 소리 끔(상단 바의 소리 버튼, 진행도 저장소의 sound)을 따르고, 일본어 목소리가 없는 기기에서는 단추를 숨긴다.
import { useSyncExternalStore } from 'react';
import { useProgress } from '../state/progress';

const synth = (): SpeechSynthesis | null => (typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null);

/** 일본어 목소리. lang은 기기마다 'ja-JP'나 'ja_JP'로 온다 */
const jaVoice = (): SpeechSynthesisVoice | undefined =>
  synth()
    ?.getVoices()
    .find((v) => v.lang.toLowerCase().startsWith('ja'));

/** 일본어를 읽는다. 읽던 것은 멈춘다. 소리가 꺼졌거나 목소리가 없으면 아무것도 하지 않는다 */
export function speakJa(text: string): void {
  const s = synth();
  const voice = jaVoice();
  if (!s || !voice || !useProgress.getState().sound || text.trim() === '') return;
  s.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = voice;
  u.lang = voice.lang;
  u.rate = 0.9;
  s.speak(u);
}

// 목소리 목록은 늦게 오기도 한다(크롬). 오면 다시 그린다
const subscribe = (onChange: () => void) => {
  const s = synth();
  s?.addEventListener('voiceschanged', onChange);
  return () => s?.removeEventListener('voiceschanged', onChange);
};

/** 읽어 주기 단추를 보일까: 소리가 켜져 있고 일본어 목소리가 있다 */
export function useCanSpeak(): boolean {
  const sound = useProgress((p) => p.sound);
  const voice = useSyncExternalStore(
    subscribe,
    () => jaVoice() !== undefined,
    () => false,
  );
  return sound && voice;
}
