import { lazy, Suspense, useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { Button } from '../ui';
import { Free } from './free/Free';
import { Home } from './Home';
import { LoadBoundary } from './LoadBoundary';
import { Play } from './play/Play';
import { parseHash } from './route';
import { Stages } from './Stages';
import { Subjects } from './Subjects';
import { TopBar } from './TopBar';

// 데이터 구조 화면과 컴포넌트 보기는 그 주소를 열 때 받는다. Verilog 첫 화면의 번들에 넣지 않는다 (최종계획서 17.2)
const Lectures = lazy(() => import('./ds/Lectures').then((m) => ({ default: m.Lectures })));
const Unit = lazy(() => import('./ds/Unit').then((m) => ({ default: m.Unit })));
/** 2부(코드) 단원. 컴파일러는 실행을 누를 때 받는다 (최종계획서 17.5) */
const Code = lazy(() => import('./ds/Code').then((m) => ({ default: m.Code })));
const Health = lazy(() => import('./health/Health').then((m) => ({ default: m.Health })));
/** 미디어일본어. 화면과 강의 본문, 사진 주소가 한 묶음이다 (최종계획서 19.2) */
const Mj = lazy(() => import('./mj/Mj').then((m) => ({ default: m.Mj })));
const UiGallery = lazy(() => import('./UiGallery').then((m) => ({ default: m.UiGallery })));

/** 화면 코드를 받는 동안과 받지 못했을 때: 상단 바는 먼저 보인다 */
function Loading({ current, failed }: { current: string; failed?: boolean }) {
  return (
    <>
      <TopBar current={current} />
      <main style={{ maxWidth: 1040, margin: '0 auto', padding: '24px clamp(20px, 4vw, 56px)', color: 'var(--muted)' }}>
        {failed ? (
          <div role="alert">
            <p>화면을 불러오지 못했어요. 연결을 확인하고 새로 고침해 봐요.</p>
            <Button onClick={() => window.location.reload()}>새로 고침</Button>
          </div>
        ) : (
          <p role="status">불러오는 중이에요.</p>
        )}
      </main>
    </>
  );
}

/** 따로 받는 화면: 받는 동안과 받지 못했을 때를 함께 맡는다 */
function Lazy({ current, children }: { current: string; children: ReactNode }) {
  return (
    <LoadBoundary fallback={<Loading current={current} failed />}>
      <Suspense fallback={<Loading current={current} />}>{children}</Suspense>
    </LoadBoundary>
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
  const page = route.name === 'dsUnit' ? `dsUnit/${route.id}` : route.name === 'mj' ? `mj/${JSON.stringify(route.view)}` : route.name;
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
        <Lazy key="ds" current="ds">
          <Lectures />
        </Lazy>
      );
    case 'dsUnit':
      return (
        <Lazy key="dsUnit" current="dsUnit">
          {/^d\d\d-c\d+$/.test(route.id) ? <Code key={route.id} id={route.id} /> : <Unit key={route.id} id={route.id} devStep={route.step} />}
        </Lazy>
      );
    case 'health':
      return (
        <Lazy key="health" current="health">
          <Health />
        </Lazy>
      );
    case 'mj':
      return (
        <Lazy key="mj" current="mj">
          <Mj view={route.view} fx={route.fx} />
        </Lazy>
      );
    case 'stages':
      return <Stages zone={route.zone} />;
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
        <Lazy key="ui" current="subjects">
          <UiGallery />
        </Lazy>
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
