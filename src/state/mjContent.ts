// 미디어일본어의 강의 본문과 사진을 읽는 곳. 화면 코드는 여기서만 콘텐츠를 가져온다. (최종계획서 19.2)
// 이 파일은 그 과목의 화면과 함께 따로 받는다(첫 화면의 번들에 넣지 않는다).
import photosJson from '../../content/mj/photos.json';
import type { MjLecture, MjPhoto, MjPhotos } from '../mj/types';

const files = import.meta.glob<MjLecture>('../../content/mj/lectures/*.json', { eager: true, import: 'default' });

/** 강의 본문. 번호 순서 */
export const LECTURES: MjLecture[] = Object.values(files).sort((a, b) => a.no - b.no);

export const lectureById = (id: string): MjLecture | undefined => LECTURES.find((l) => l.id === id);

// 사진 파일의 주소. 빌드가 이름에 해시를 붙여 dist/assets/에 놓는다
const urls = import.meta.glob<string>('../../content/mj/photos/*.{jpg,webp,png}', { eager: true, query: '?url', import: 'default' });
const urlOf = new Map(Object.entries(urls).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1), url]));

export interface Photo extends MjPhoto {
  url: string;
}

/** 실린 사진 모두(출처 화면이 쓴다). 파일이 없는 것은 뺀다 */
export const PHOTOS: Photo[] = (photosJson as MjPhotos).photos.flatMap((p) => {
  const url = urlOf.get(p.file);
  return url ? [{ ...p, url }] : [];
});

export const PHOTO_NOTE = (photosJson as MjPhotos).note;

const byId = new Map(PHOTOS.map((p) => [p.id, p]));

export const photoById = (id: string | undefined): Photo | undefined => (id ? byId.get(id) : undefined);
