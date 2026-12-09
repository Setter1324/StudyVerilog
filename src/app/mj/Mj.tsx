import { PartyLayer } from '../../fx/PartyLayer';
import type { MjView } from '../route';
import { Cards } from './Cards';
import { Home } from './Home';
import { Lecture } from './Lecture';
import { Match } from './Match';
import { Photos } from './Photos';
import { Play } from './Play';
import { Sync } from './Sync';
import { Wrong } from './Wrong';

function Screen({ view }: { view: MjView }) {
  switch (view.page) {
    case 'home':
      return <Home />;
    case 'lecture':
      return <Lecture key={view.id} id={view.id} />;
    case 'quiz':
      return <Play key={view.scope} scope={view.scope} />;
    case 'cards':
      return <Cards key={view.lecture ?? 'all'} lecture={view.lecture} />;
    case 'match':
      return <Match key={view.lecture ?? 'all'} lecture={view.lecture} />;
    case 'photos':
      return <Photos />;
    case 'wrong':
      return <Wrong />;
    case 'sync':
      return <Sync />;
  }
}

/**
 * 미디어일본어(#/mj …)의 들머리. 이 과목의 화면과 강의 본문, 사진 주소는 이 묶음 하나로 따로 받는다. (최종계획서 19.2)
 * 축하 효과의 판(PartyLayer)은 여기에 하나만 둔다.
 * @param fx 개발용. 축하 효과의 그 위치(ms)를 그리고 멈춘다
 */
export function Mj({ view, fx }: { view: MjView; fx?: number }) {
  return (
    <>
      <Screen view={view} />
      <PartyLayer still={fx} />
    </>
  );
}
