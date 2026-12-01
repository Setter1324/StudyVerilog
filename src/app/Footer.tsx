import { storageAvailable } from '../state/progress';
import s from './Footer.module.css';

/** 바닥글: 과목 고르기, Verilog 첫 화면, 데이터 구조 강의 목록이 함께 쓴다. (최종계획서 5.1) */
export function Footer() {
  return (
    <footer className={s.footer}>
      <span>COM&apos;s 부원 프로젝트</span>
      <span>{storageAvailable ? '진행도는 이 브라우저에만 저장돼요' : '이 브라우저에서는 진행도가 저장되지 않아요'}</span>
      <a href="https://coms.kw.ac.kr" target="_blank" rel="noreferrer">
        COM&apos;s Apps
      </a>
      <a href="https://github.com/Setter1324/StudyVerilog" target="_blank" rel="noreferrer">
        GitHub
      </a>
    </footer>
  );
}
