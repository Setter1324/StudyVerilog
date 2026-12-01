import { placeScene, viewBoxOf } from '../../ds/layout';
import { CARD_SCENE } from '../../ds/sample';
import { describeScene } from '../../ds/text';
import { Figure } from './Figure';

// 한 번만 계산한다
const TREE = placeScene(CARD_SCENE);
const TREE_VIEW = viewBoxOf([TREE]);

/**
 * 과목 고르기의 데이터 구조 카드에 넣는 작은 그림(노드 넷짜리 트리).
 * 그림 코드가 Verilog 첫 화면의 번들에 들어가지 않게 따로 불러온다(최종계획서 17.2).
 */
export default function CardArt({ className }: { className?: string }) {
  return <Figure placed={TREE} view={TREE_VIEW} still title={describeScene(CARD_SCENE)} className={className} />;
}
