import { PHOTO_NOTE, PHOTOS } from '../../state/mjContent';
import { TopBar } from '../TopBar';
import s from './Photos.module.css';

/**
 * 사진 출처(#/mj/photos): 실린 사진 모두와 찍은 곳, 라이선스, 원본 주소. (최종계획서 15.1, 19.5)
 * 목록은 content/mj/photos.json이다.
 */
export function Photos() {
  return (
    <div className={s.page}>
      <TopBar current="mjPhotos" />
      <main className={s.main}>
        <a className={s.back} href="#/mj">
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M12 4 6 10l6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          강의 목록
        </a>
        <h1 className={s.title}>사진 출처</h1>
        <p className={s.lede}>
          사진은 모두 Wikimedia Commons에서 퍼블릭 도메인이나 CC0로 표시된 것만 골라 크기를 줄여 실었어요. 사진을 누르면 원본 쪽이 열려요. 움직이는 그림은 이 사이트에서 직접
          그렸어요.
        </p>
        {PHOTOS.length === 0 ? (
          <p className={s.lede}>아직 실린 사진이 없어요.</p>
        ) : (
          <ul className={s.grid}>
            {PHOTOS.map((p) => (
              <li key={p.id}>
                <a href={p.source} target="_blank" rel="noreferrer" aria-label={`${p.caption} 원본 쪽 열기`}>
                  <img src={p.url} width={p.w} height={p.h} alt={p.alt} loading="lazy" decoding="async" />
                </a>
                <p className={s.caption}>{p.caption}</p>
                <p className={s.credit}>
                  {p.credit} · {p.license}
                </p>
              </li>
            ))}
          </ul>
        )}
        <p className={s.note}>{PHOTO_NOTE}</p>
      </main>
    </div>
  );
}
