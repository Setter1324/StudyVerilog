import { stagesOf, TYPE_NAMES, zoneOpen, ZONES } from '../state/content';
import { useProgress } from '../state/progress';
import { Card, Chip, ProgressBar, ZonePin } from '../ui';
import s from './Stages.module.css';
import { TopBar } from './TopBar';

/**
 * 스테이지 목록: 구역별 표. 잠그지 않고 순서는 추천만 한다. (최종계획서 2장 결정 6, 4장)
 * 맨 위에서 구역을 고르면 그 구역만 보인다(#/stages/7). 없거나 열 수 없는 구역이면 전체를 보여 준다
 */
export function Stages({ zone }: { zone?: number }) {
  const done = useProgress((p) => p.done);
  const peeked = useProgress((p) => p.peeked);
  const picked = ZONES.find((z) => z.id === zone && zoneOpen(z));
  return (
    <div className={s.page}>
      <TopBar current="stages" />
      <main className={s.main}>
        <h1 className={s.title}>스테이지</h1>
        <p className={s.lede}>수업 순서대로 이어져 있고, 어디서든 시작할 수 있어요.</p>
        <nav className={s.picker} aria-label="구역 고르기">
          <a href="#/stages" className={s.pick} aria-current={picked ? undefined : 'page'}>
            전체
          </a>
          {/* 준비 중인 구역은 고를 것이 없어 줄에 넣지 않는다. 아래 전체 목록에는 보인다 */}
          {ZONES.filter(zoneOpen).map((z) => (
            <a key={z.id} href={`#/stages/${z.id}`} className={s.pick} aria-current={picked === z ? 'page' : undefined}>
              <ZonePin zone={z.id} size="sm" />
              {z.name}
            </a>
          ))}
        </nav>
        {(picked ? [picked] : ZONES).map((z) => {
          const list = stagesOf(z.id);
          const n = list.filter((st) => done[st.id]).length;
          const open = zoneOpen(z);
          return (
            <section key={z.id} className={s.zone} aria-labelledby={`zone-${z.id}`}>
              <div className={s.zoneHead}>
                <ZonePin zone={z.id} dimmed={!open} />
                <h2 id={`zone-${z.id}`} className={s.zoneName}>
                  {z.name}
                </h2>
                <span className={s.weeks}>{z.weeks}</span>
                {!open && <Chip variant="status">준비 중</Chip>}
              </div>
              {open ? (
                <Card className={s.card}>
                  <ProgressBar value={n} max={list.length} label={`${z.name} 진행`} />
                  <ol className={s.list}>
                    {list.map((st) => (
                      <li key={st.id}>
                        <a className={s.row} href={`#/play/${st.id}`}>
                          <span className={s.no}>{st.no}</span>
                          <span className={s.stageTitle}>{st.title}</span>
                          <span className={s.types}>
                            {st.types.map((t) => (
                              <Chip key={t}>{TYPE_NAMES[t] ?? t}</Chip>
                            ))}
                          </span>
                          <span className={s.state}>
                            {[done[st.id] ? '✓ 통과' : '', peeked[st.id] ? '정답 봄' : ''].filter(Boolean).join(' · ')}
                          </span>
                        </a>
                      </li>
                    ))}
                  </ol>
                </Card>
              ) : (
                <p className={s.topics}>{z.topics}</p>
              )}
            </section>
          );
        })}
      </main>
    </div>
  );
}
