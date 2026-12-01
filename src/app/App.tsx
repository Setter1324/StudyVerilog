import { lazy, Suspense, useEffect, useSyncExternalStore } from 'react';
import { Free } from './free/Free';
import { Home } from './Home';
import { Play } from './play/Play';
import { parseHash } from './route';
import { Stages } from './Stages';
import { Subjects } from './Subjects';
import { TopBar } from './TopBar';

// 데이터 구조 화면과 컴포넌트 보기는 그 주소를 열 때 받는다. Verilog 첫 화면의 번들에 넣지 않는다 (최종계획서 17.2)
const Lectures = lazy(() => import('./ds/Lectures').then((m) => ({ default: m.Lectures })));
const Unit = lazy(() => import('./ds/Unit').then((m) => ({ default: m.Unit })));
const UiGallery = lazy(() => import('./UiGallery').then((m) => ({ default: m.UiGallery })));

/** 화면 코드를 받는 동안: 상단 바는 먼저 보인다 */
function Loading({ current }: { current: string }) {
  return (
    <>
      <TopBar current={current} />
      <main style={{ maxWidth: 1040, margin: '0 auto', padding: '24px clamp(20px, 4vw, 56px)', color: 'var(--muted)' }}>
        <p role="status">불러오는 중이에요.</p>
      </main>
    </>
  );
}

function subscribe(cb: () => void) {
  window.addEventListener('hashchange', cb);
  return () => window.removeEventListener('hashchange', cb);
}
const getHash = () => window.location.hash;

export function App() {
  const route = parseHash(useSyncExternalStore(subscribe, getHash));

  // 단원에서 다음 단원으로 갈 때도 맨 위에서 시작한다
  const page = route.name === 'dsUnit' ? `dsUnit/${route.id}` : route.name;
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);

  switch (route.name) {
    case 'subjects':
      return <Subjects />;
    case 'verilog':
      return <Home />;
    case 'ds':
      return (
        <Suspense fallback={<Loading current="ds" />}>
          <Lectures />
        </Suspense>
      );
    case 'dsUnit':
      return (
        <Suspense fallback={<Loading current="dsUnit" />}>
          <Unit key={route.id} id={route.id} devStep={route.step} />
        </Suspense>
      );
    case 'stages':
      return <Stages />;
    case 'play':
      return <Play key={route.id} id={route.id} devMs={route.ms} />;
    case 'free':
      return <Free />;
    case 'guide':
      return (
        <>
          <TopBar current="guide" />
          <main style={{ maxWidth: 960, margin: '0 auto', padding: '24px clamp(20px, 4vw, 56px)' }}>
            <h1>도감</h1>
            <p>비유 체계와 문법 요약은 3단계에서 채워요.</p>
          </main>
        </>
      );
    case 'ui':
      return (
        <Suspense fallback={null}>
          <UiGallery />
        </Suspense>
      );
    default:
      return (
        <main style={{ padding: 24 }}>
          <h1>찾을 수 없어요</h1>
          <a href="#/">첫 화면으로</a>
        </main>
      );
  }
}
