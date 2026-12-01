import { useEffect, useSyncExternalStore } from 'react';
import { Lectures } from './ds/Lectures';
import { Unit } from './ds/Unit';
import { Free } from './free/Free';
import { Home } from './Home';
import { Play } from './play/Play';
import { parseHash } from './route';
import { Stages } from './Stages';
import { Subjects } from './Subjects';
import { TopBar } from './TopBar';
import { UiGallery } from './UiGallery';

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
      return <Lectures />;
    case 'dsUnit':
      return <Unit key={route.id} id={route.id} devStep={route.step} />;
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
      return <UiGallery />;
    default:
      return (
        <main style={{ padding: 24 }}>
          <h1>찾을 수 없어요</h1>
          <a href="#/">첫 화면으로</a>
        </main>
      );
  }
}
