<a href="https://setter1324.github.io/StudyVerilog/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/readme/banner-dark.svg">
    <img alt="KW STUDY SITE: 수업에서 배운 것을 눈으로 보며 다시 풀어요. Verilog 블록 월드와 데이터 구조 단계 그림" src="docs/readme/banner.svg" width="100%">
  </picture>
</a>

<p align="center">
  수업을 눈으로 보며 복습하는 정적 웹 사이트다. 설치도 로그인도 없이 링크로 연다.
</p>

<p align="center">
  <a href="https://setter1324.github.io/StudyVerilog/"><b>사이트 열기</b></a>
  &nbsp;·&nbsp;
  <a href="https://setter1324.github.io/StudyVerilog/#/verilog">Verilog</a>
  &nbsp;·&nbsp;
  <a href="https://setter1324.github.io/StudyVerilog/#/ds">데이터 구조</a>
  &nbsp;·&nbsp;
  <a href="https://setter1324.github.io/StudyVerilog/#/mj">미디어일본어</a>
  &nbsp;·&nbsp;
  <a href="https://setter1324.github.io/StudyVerilog/#/free">자유 Verilog</a>
</p>

<p align="center">
  <a href="https://github.com/Setter1324/StudyVerilog/actions/workflows/ci.yml"><img alt="ci" src="https://github.com/Setter1324/StudyVerilog/actions/workflows/ci.yml/badge.svg"></a>
  <a href="https://github.com/Setter1324/StudyVerilog/actions/workflows/deploy.yml"><img alt="deploy" src="https://github.com/Setter1324/StudyVerilog/actions/workflows/deploy.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-0071e3"></a>
  <img alt="React" src="https://img.shields.io/badge/React-1d1d1f?logo=react&logoColor=61dafb">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-1d1d1f?logo=typescript&logoColor=3178c6">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-1d1d1f?logo=vite&logoColor=bd34fe">
  <img alt="Icarus Verilog (WebAssembly)" src="https://img.shields.io/badge/Icarus_Verilog-WebAssembly-654ff0?logo=webassembly&logoColor=white">
</p>

| 과목 | 무엇을 하나 | 바로 가기 |
| --- | --- | --- |
| **Verilog** | 블록 월드에서 알파카가 신호 값을 싣고 걷는다. 브라우저 안의 Icarus Verilog로 실제 실행해서 채점한다 | [첫 화면](https://setter1324.github.io/StudyVerilog/#/verilog) · [스테이지 목록](https://setter1324.github.io/StudyVerilog/#/stages) · [1-1부터](https://setter1324.github.io/StudyVerilog/#/play/v1-01) |
| **데이터 구조** | 노드, 간선, 배열 칸으로 그린 평면 도식을 한 단계씩 넘기며 개념을 보고 퀴즈로 확인한다 | [강의 목록](https://setter1324.github.io/StudyVerilog/#/ds) · [9강 첫 단원](https://setter1324.github.io/StudyVerilog/#/ds/d09-01) |
| **운동과 건강** | 강의 내용을 주제별 퀴즈(고르기, O/X, 순서, 숫자, 단답형, 괄호 넣기)로 확인한다. 글로 적는 문제에는 힌트가 있고, 글로 적는 문제만 따로 볼 수 있다 | [퀴즈](https://setter1324.github.io/StudyVerilog/#/health) |
| **미디어일본어** | 전후 일본의 사회와 문화를 사진과 연표로 훑고, 한 문제씩 푸는 퀴즈와 낱말 카드, 짝 맞추기로 굳힌다. 맞히면 폭죽이 터지고 종이 꽃가루가 내린다. 별과 진행도를 저장하고, 아이패드와 휴대폰에 맞췄다 | [강의 목록](https://setter1324.github.io/StudyVerilog/#/mj) · [13강 첫 파트](https://setter1324.github.io/StudyVerilog/#/mj/quiz/m13-1) · [낱말 카드](https://setter1324.github.io/StudyVerilog/#/mj/cards) |

> [!NOTE]
> 콘텐츠는 모두 **초안**이다. 스테이지와 단원의 문구, 정답은 강의자료와 맞춰 보는 중이다. 강의자료(PDF)는 저장소와 사이트에 싣지 않는다.

## 목차

[무엇인가](#무엇인가) · [Verilog](#verilog-블록-월드) · [데이터 구조](#데이터-구조-단계-그림) · [미디어일본어](#미디어일본어-사진-퀴즈-폭죽) · [지금 상태](#지금-상태) · [할 일](#할-일) · [시작하기](#시작하기) · [폴더 구조](#폴더-구조) · [콘텐츠 더하기](#콘텐츠-더하기) · [테스트와 CI](#테스트와-ci) · [설계 원칙](#설계-원칙) · [라이선스](#라이선스)

## 무엇인가

같은 수업을 듣는 학생과 COM's 부원이 쓰는 복습 도구다. 수업 직후 10분 복습과 시험 전 범위 복습, 두 상황을 기준으로 만든다.

- **설치와 로그인이 없다.** GitHub Pages에 올린 정적 사이트이고 서버가 없다.
- **진행도는 이 브라우저에만 저장한다**(`localStorage`). 다른 기기와 맞춰지지 않는다.
- **잠그지 않는다.** 순서는 추천만 하고, 시험 범위로 바로 갈 수 있다.
- 첫 화면(`#/`)에서 과목을 고른다. 과목 카드마다 진행도와 "이어서 하기"가 있다.

<p align="center">
  <img src="docs/readme/subjects.png" alt="과목 고르기 화면. Verilog, 데이터 구조, 운동과 건강, 미디어일본어 과목 카드 넷" width="720">
</p>

## Verilog: 블록 월드

아이소메트릭 블록 섬에서 신호를 알파카로 보여 준다. 값 1은 상자를 실은 알파카, 0은 빈손, x는 안개, z는 끊긴 길이다. 코드는 브라우저 안의 Icarus Verilog(WebAssembly)로 실제로 컴파일하고 실행하며, 채점은 결과(신호 값과 로그)로 한다. 같은 동작을 하는 다른 코드도 정답이다.

<table>
  <tr>
    <td width="50%"><img src="docs/readme/verilog-home.png" alt="Verilog 첫 화면. 블록 섬 지도와 이어서 하기 카드" width="420"><br>첫 화면: 섬 지도, 이어서 하기, 값 읽는 법</td>
    <td width="50%"><img src="docs/readme/verilog-play.png" alt="플레이 화면 1-4. 왼쪽 월드의 네온 길과 꼬리표, 오른쪽 에디터의 빈칸과 예측 문제" width="420"><br>플레이 1-4: 네온 길, <code>#3</code> 꼬리표, 자막, 빈칸과 예측 문제</td>
  </tr>
</table>

- **문제 유형 6가지:** 예측, 빈칸, 버그 수정, 변환, 설계, 타이밍. 문제 칸은 신호 값 고르기, 숫자, 파형에 적히는가, 불 함수 식의 네 가지다.
- **순차 재생:** 바뀐 신호만 원인 순서대로 한 번씩 걷고, 걷는 동안 시각은 멈춘다. 바뀐 길과 건물에 분홍 네온, 게이트 지연은 `#3` 꼬리표, 자막 한 줄이 따라온다. 시간 슬라이더로 월드, 파형, 콘솔이 같은 시각으로 움직인다.
- **도움 칸:** 힌트 1 → 2 → 3 → 정답과 해설. 봐도 감점이 없고 "정답 봄" 표시만 남는다.
- **자유 Verilog**(`#/free`): 채점 없는 연습장. 에디터 두 탭(`design.sv`, `testbench.sv`), 파형, 콘솔, 예제 3개.
- **실제 엔진:** Icarus Verilog를 Emscripten으로 직접 빌드한 [`engine-v0.1.0`](https://github.com/Setter1324/StudyVerilog/releases/tag/engine-v0.1.0)을 Web Worker에서 돌린다. 골든 프로그램 7개에서 네이티브 Icarus Verilog와 로그, VCD 신호 변화가 같다(알려진 버전 차이는 [`engine/README.md`](engine/README.md)).
- Ctrl+Enter로 실행하고 Tab으로 빈칸 사이를 옮긴다.

## 데이터 구조: 단계 그림

블록 월드와 동물 비유 없이, 노드 상자와 화살표, 배열 칸으로 그린 평면 도식이다. 단원 하나가 개념 하나이고 개념 글 → 그림 → 퀴즈로 이어진다. 단계 그림은 자료구조를 실제로 돌려 미리 만든 것이고, 화면은 그리기만 한다.

<p align="center">
  <img src="docs/readme/ds-lectures.png" alt="데이터 구조 강의 목록. 강의 17개와 단원 목록, 이어서 하기 카드" width="720">
</p>

<table>
  <tr>
    <td width="66%"><img src="docs/readme/ds-figure.png" alt="12강 Dijkstra와 음수 간선 단원의 그림. 그래프, dist 표, 재생 바, 메모리 칸" width="520"><br>12강 Dijkstra와 음수 간선: 그래프, dist 표, 재생 바, 메모리 칸</td>
    <td rowspan="2" align="center"><img src="docs/readme/ds-mobile.png" alt="휴대폰 폭(390px)의 단원 그림과 메모리 칸" width="260"><br>휴대폰 폭 390px</td>
  </tr>
  <tr>
    <td><img src="docs/readme/ds-quiz.png" alt="순서 퀴즈. 그림의 노드를 순서대로 눌러 맞힌 모습" width="520"><br>순서 퀴즈: 그림의 노드를 차례로 누른다</td>
  </tr>
</table>

- **재생 바:** 처음, 이전, 재생, 다음, 끝과 "3 / 18 단계". 같은 노드는 단계 사이에서 자리를 옮겨 가고 자막 한 줄이 따라간다. 움직임 줄이기 설정이면 바로 바뀐다.
- **표시 여섯 가지:** 지금 보는 것(▶), 끝난 것(✓), 방금 생긴 것(＋), 없어진 것(×), 규칙이 깨진 곳(!), 상관없는 것(흐리게). 색, 테두리 모양, 딱지를 함께 쓰고 범례가 글자로도 적는다.
- **메모리 칸:** 구조가 쓰는 칸과 연산 중에 더 쓰는 칸을 단계마다 숫자로 보여 주고, 칸 세는 법과 공간 복잡도를 적는다.
- **퀴즈 세 가지:** 객관식(O/X 포함), 숫자(음수 포함), 순서(글 조각이나 그림의 노드를 차례로 누른다). 틀려도 벌점 없이 다시 풀고, 모두 맞히면 단원 완료로 저장한다.
- **키보드와 휴대폰:** 키보드만으로 끝까지 풀 수 있고, 폭 390px에서 가로 스크롤 없이 그림이 폭에 맞춰 줄어든다.

## 미디어일본어: 사진, 퀴즈, 폭죽

기말 범위(13~23강)의 강의 10개를 여섯 주제로 묶었다: 고도경제성장과 1970년대, 류큐에서 오키나와로, 탄광과 <훌라 걸스>, 1980년대와 버블경기, 재일 코리안과 영화 『GO』, 헤이세이 시대. 강의마다 정리와 사진, 연표, 낱말, 서술형 연습이 있고, 파트마다 퀴즈가 있다.

<table>
  <tr>
    <td width="33%"><img src="docs/readme/mj-home.png" alt="미디어일본어 첫 화면. 다루마, 진행 막대, 점수와 칭호, 내 기록 네 가지, 이어서 풀기" width="260"><br>첫 화면: 진행도, 점수와 칭호, 이어서 풀기</td>
    <td width="33%"><img src="docs/readme/mj-learn.png" alt="배우며 풀기의 읽기 카드. 오키나와 전쟁 파트의 사진과 정리 몇 줄, 읽었어요 문제 풀기 단추" width="260"><br>배우며 풀기: 정리 몇 줄을 읽고 바로 푼다</td>
    <td width="33%"><img src="docs/readme/mj-correct.png" alt="맞혔을 때. 폭죽과 종이 꽃가루, 손 흔드는 고양이, 더한 점수와 해설" width="260"><br>맞히면 폭죽과 점수</td>
  </tr>
</table>

- **한 문제씩 푼다.** 고르기, O/X, 숫자, 단답형·괄호 넣기, 순서 맞추기. 답하면 바로 맞았는지와 해설이 나온다. 힌트와 "모르겠어요"가 있고 목숨, 시간제한, 감점은 없다.
- **맞히면 폭죽.** 왼쪽 아래와 오른쪽 아래 구석, 아래 가운데에서 터지고 위에서 종이 꽃가루와 꽃잎이 내린다. 세 문제를 이어 맞힐 때마다 불꽃이 더 터지고, 끝내면 크게 터진다. 답할 때마다 손 흔드는 고양이나 다루마 같은 움직이는 그림이 나온다. 기기의 "움직임 줄이기"를 켜면 그리지 않는다. 소리는 기본이 꺼짐이다.
- **푸는 방법 일곱 가지와 놀이 둘:** 배우며 풀기, 파트 퀴즈(별 3개까지), 강의 전체, 무작위 10문제, 난이도 골라 10문제, 모의고사 20문제, 오답 노트. 낱말 카드(뒤집고 밀기), 짝 맞추기(일본어와 뜻 여섯 쌍, 시간 기록).
- **배우며 풀기와 목차:** 강의마다, 파트마다 "배우며 풀기"가 있다. 정리 몇 줄(그 문제의 답이 적힌 줄까지)을 읽고 바로 그 문제를 풀어서 읽기와 퀴즈가 번갈아 나온다. 강의 화면 위에는 파트 목차가 있다.
- **난이도와 점수:** 문제마다 쉬움·보통·어려움이 점으로 보이고, 난이도를 골라 10문제를 풀 수 있다. 맞히면 난이도만큼 점수(10·20·30점)를 받고 칭호가 오른다.
- **오답 노트와 기록 옮기기:** 틀린 문제는 강의별로 모여 정답과 해설을 함께 본다(`#/mj/wrong`). 휴대폰과 아이패드 사이에서는 진행도와 오답 노트를 짧은 코드로 복사해 붙여 넣는다(`#/mj/sync`, 서버 없음).
- **진행도:** 맞힌 문제, 파트별 별, 아는 낱말, 이어서 공부한 날, 최고 연속 정답을 이 브라우저에 저장한다. 다루마는 하나라도 맞히면 한쪽 눈, 모두 맞히면 두 눈을 얻는다.
- **일본어:** 한자 위에 읽는 법(후리가나)을 달았다. 띄어 쓰지 않는 일본어 문장도 휴대폰 폭에서 넘치지 않게 글자 사이에서 줄을 바꾼다.
- **사진과 그림:** 사진은 Wikimedia Commons의 퍼블릭 도메인·CC0만 싣고 출처를 적는다([사진 출처](https://setter1324.github.io/StudyVerilog/#/mj/photos)). 움직이는 그림 10개는 코드로 직접 그렸다.

## 지금 상태

| 과목 | 들어간 것 | 준비 중 |
| --- | --- | --- |
| Verilog | 구역 1 "게이트 마을"(1-2주차) 스테이지 15개와 구역 7~11(9~15주차, 기말 범위) 스테이지 49개 **초안**과 해설. 스테이지 목록에서 구역을 고른다 | 구역 2~6(3~8주차). 1-12는 강의자료의 회로도가 있어야 원래 문제가 되어 지금은 같은 형식의 대신 문제다 |
| 데이터 구조 | 1~17강의 1부 **133단원 초안**, 퀴즈 658개(객관식 388, 숫자 201, 순서 69). 2부 **63단원 초안**(C++ 코드, 빈칸 209개, 브라우저 안의 Clang으로 실행해 채점) | 주찬의 강의자료 확인 |
| 운동과 건강 | 주제 7개, 퀴즈 106개와 서술형 연습 6개 **초안**(단답형과 괄호 넣기 41개, 시험 공지 유형의 통합형 14개 포함. 욕구 위계와 자기결정성, 몰입과 심리적 자본, 자아불일치, 사회적 자본, 웰빙, 지속가능성) | 주찬의 확인. 진행 저장 |
| 미디어일본어 | 기말 범위 13~23강의 강의 10개 **초안**: 퀴즈 492개(고르기·O/X 253, 단답형·괄호 넣기 125, 숫자 80, 순서 34), 낱말 278개, 서술형 연습 30개, 사진 38장 | 주찬의 확인([계획서 19.6](docs/KW-STUDY-SITE-최종계획서.md#196-주찬이-확인할-곳)). 중간 범위(1~12강) |

초안은 강의자료로 문구와 정답을 확인하기 전이라는 뜻이다. 스테이지는 JSON의 `draft`가 표시이고, 데이터 구조에서 강의자료와 계산이 달랐던 곳은 [계획서 17.6](docs/KW-STUDY-SITE-최종계획서.md#176-주찬이-확인할-곳-기말-범위-1부-초안)에 적었다. 로드맵으로는 1단계(세로 한 줄)가 끝났고 2단계(구역 1 완성)가 진행 중이다.

## 할 일

자세한 표는 [계획서](docs/KW-STUDY-SITE-최종계획서.md)의 0장, 13장, 14.2, 17.4에 있다.

**Verilog**

- [x] 엔진 검증: 골든 7개가 네이티브와 같다, 직접 빌드한 엔진 Release `engine-v0.1.0`
- [x] 문제 유형 6가지 화면, 채점, 결과 판, 진행도 저장
- [x] 구역 1 스테이지 15개와 해설 15개 초안
- [x] 구역 7~11(9~15주차) 스테이지 49개 초안, 구역 고르기
- [x] 문 규칙, 순차 재생, 네온·꼬리표·자막, 도움 칸
- [x] 자유 Verilog 1차(에디터, 파형, 콘솔, 예제)
- [ ] 초안 15개를 강의자료로 확인하고 1-12를 원래 회로도 문제로 다시 만든다
- [ ] 15개를 키보드만으로 통과하는지 확인, `v0.1.0` 출시, COM's Apps 등록
- [ ] 설정 판(소리, 테마, 진행도 내보내기·가져오기·지우기), 코드 신호 ↔ 월드 길 양방향 강조
- [ ] 3단계 깊이 더하기: 건물 확대(계층), 도감(`#/guide`는 지금 자리표시)
- [ ] 구역 2~6(3~8주차)
- [ ] (선택) 자유 Verilog 2차(게이트 코드에서 장면 만들기), 앱 설치(PWA)와 오프라인

**데이터 구조**

- [x] 과목 고르기, 강의 목록, 단원 화면(그림, 재생 바, 메모리 칸, 퀴즈)
- [x] 9~17강 1부 75단원 초안, e2e가 모든 단원을 열어 퀴즈를 푼다
- [x] 1~8강 1부 58단원 초안
- [x] 2부: C++ 코드와 빈칸 63단원 초안. 브라우저 안의 Clang(wasm)으로 실제로 컴파일해 채점하고, CI가 g++와 견준다
- [ ] 1부·2부 초안을 강의자료로 확인(계획서 17.6, 17.7)

**미디어일본어**

- [x] 과목 화면: 첫 화면, 강의, 퀴즈 일곱 방식, 낱말 카드, 짝 맞추기, 사진 출처
- [x] 13~23강 강의 10개 초안, 축하 효과(폭죽과 종이 꽃가루), 진행 저장
- [x] e2e가 휴대폰과 아이패드 크기에서 풀고, 모든 문제를 폭 390px에서 한 번씩 맞힌다
- [x] 배우며 풀기, 목차, 난이도와 점수, 오답 노트, 기록 옮기기(코드)
- [ ] 초안을 강의자료로 확인(계획서 19.6), 아이패드와 휴대폰의 사파리에서 확인
- [ ] 그 밖의 남은 일: [docs/mj-남은-일.md](docs/mj-남은-일.md)

**공통**

- [ ] Playwright를 `package.json`에 넣고 `tests/e2e/`를 정식 테스트로, `npm audit` 확인

## 시작하기

Node 22 이상이 필요하다([`.nvmrc`](.nvmrc)).

```bash
nvm use                       # Node 22
npm ci                        # 버전은 package-lock.json으로 고정한다
npm run dev                   # 개발 서버

npm run typecheck && npm run lint && npm test
npm run build                 # dist/ (하위 경로는 VITE_BASE로 바꾼다. 기본 /StudyVerilog/)
```

Verilog 코드를 로컬에서 실행하려면 엔진 wasm을 먼저 받는다. Release에서 받아 `engine/engine.lock.json`의 해시와 맞춘다. `public/engine/`은 `.gitignore`에 있다.

```bash
node engine/fetch-engine.mjs public/engine
```

데이터 구조 2부(C++ 코드)를 로컬에서 실행하려면 C++ 컴파일러(Clang/LLD를 wasm으로 빌드한 `@yowasp/clang`, `npm ci`로 설치된다)를 사이트 폴더에 놓는다. 큰 파일은 gzip으로 줄여 둔다(받는 양 27MB). `public/cxx/`는 `.gitignore`에 있다.

```bash
node engine/cxx/prepare.mjs public/cxx
```

개발용 주소:

| 주소 | 보여 주는 것 |
| --- | --- |
| `#/play/v1-04?ms=5400` | 실행한 뒤 대본의 그 위치(ms)에서 멈춘 장면 |
| `#/ds/d09-06?step=12` | 단원 그림의 그 단계(1부터 센다) |
| `#/mj/quiz/m13-1?fx=900` | 미디어일본어의 축하 효과가 그 위치(ms)에서 멈춘 장면 |
| `#/ui` | 컴포넌트 13개, 넓은 건물 견본, 데이터 구조 그림 견본. 메뉴에는 없다 |

## 폴더 구조

```text
src/
├─ app/        화면: 과목 고르기, Verilog 첫 화면·스테이지·플레이·자유 Verilog, ds/(강의 목록, 단원, 그림, 퀴즈), mj/(미디어일본어)
├─ ui/         컴포넌트 13개와 tokens.css(색, 간격, 반지름)
├─ world/      블록 월드: 아이소메트릭 렌더러, 섬, 장면과 문 규칙, 대본 시계(beat.ts), 걷기, 네온, 자막
├─ runner/     엔진 경계(Runner): ivlpp → ivl → vvp 호출, Web Worker
├─ sim/        타임라인, VCD 읽기, 채점, 순차 재생 대본, 불 함수 계산
├─ ds/         데이터 구조 형식(types.ts), 검사기, 자리 계산, 재생 시계(clock.ts), 퀴즈, 메모리
├─ cxx/        2부 C++ 실행기: 컴파일 워커(Clang wasm), 실행 워커, 작은 WASI, 채점
├─ mj/         미디어일본어 형식(types.ts), 후리가나와 일본어 줄바꿈, 검사기, 별과 진행 계산, 한 번 풀기 만들기
├─ fx/         축하 효과: 조각 계산(party.ts)과 그리는 판(PartyLayer.tsx)
├─ state/      콘텐츠 읽기, 진행도 저장
└─ audio/      Web Audio 효과음
content/
├─ verilog/    zones.json, stages.json, stages/<id>.json, examples.json(자유 Verilog 예제)
├─ ds/         lectures.json, units/<id>.json(1부), code/<id>.json(2부)
├─ health/     quiz.json(운동과 건강)
└─ mj/         index.json, lectures/m<번호>.json, photos.json, photos/(퍼블릭 도메인·CC0 사진)
engine/        Icarus Verilog wasm 빌드 스크립트와 패치(GPL), 엔진 고정(lock), 골든 테스트, cxx/(C++ 컴파일러 놓기, C++ 골든, 2부 단원 검증)
tests/         Vitest 단위 테스트, e2e/(Playwright 스크립트, 임시)
docs/          기준 문서(최종 계획서), readme/(이 문서의 그림)
public/fonts/  Pretendard, JetBrains Mono, D2Coding
```

## 콘텐츠 더하기

스테이지와 단원은 JSON으로만 더한다. 화면 코드에 스테이지별, 자료구조별 분기를 쓰지 않는다.

| | Verilog 스테이지 | 데이터 구조 단원 |
| --- | --- | --- |
| 파일 | `content/verilog/stages/<id>.json`, 목록은 `stages.json` | `content/ds/units/<id>.json`(1부), `content/ds/code/<id>.json`(2부), 목록은 `lectures.json` |
| 형식 | 계획서 9.4(장면 `SceneSpec`, 문제 칸, 검사) | [`src/ds/types.ts`](src/ds/types.ts) |
| 꼭 둘 것 | `solution`(정답 예시). CI가 정답 예시는 통과, 시작 코드는 실패하는지 엔진으로 본다 | 1부: 단계(`frame`)는 미리 만든 그림 한 장. 그림은 노드, 간선, 띠, 이름표만 쓴다. 2부: `solution`과 `expect`(정답 예시의 출력). CI가 정답 예시는 통과, 빈칸을 비운 코드는 실패하는지 Clang으로 본다 |
| 검사 | `engine/golden/stages.mjs`, `tests/doors.test.ts`(입력 길은 문 칸에서 끝난다) | `src/ds/check.ts`, `tests/ds-content.test.ts`, `engine/cxx/units.mjs` |

- 미디어일본어 강의는 `content/mj/lectures/m<번호>.json`으로 더한다. 형식은 [`src/mj/types.ts`](src/mj/types.ts), 검사는 `src/mj/check.ts`와 `tests/mj-content.test.ts`다. 고친 뒤에는 `node content/mj/make-index.mjs`로 목록을 다시 만든다. 사진은 Wikimedia Commons의 퍼블릭 도메인·CC0만 `content/mj/photos.json`에 출처와 함께 적는다.
- 데이터 구조 콘텐츠는 강의자료가 있는 PC 세션이 쓴다. 형식을 바꾸고 싶으면 `types.ts`를 바로 고치지 않고 PR 설명에 적는다(계획서 17.3).
- 스테이지 문구와 정답, 잠금 정책, 범위 변경은 저장소 주인이 정한다. 작업 규칙은 [`CLAUDE.md`](CLAUDE.md)에 있다.

## 테스트와 CI

모든 변경은 PR로 하고 CI가 통과한 뒤 합친다. `main`에 합치면 곧바로 배포된다.

| 워크플로 | 작업 | 하는 일 |
| --- | --- | --- |
| [`ci.yml`](.github/workflows/ci.yml) | `check` | `npm ci` → typecheck → lint → test → 엔진 받기 → build |
| | `golden` | 네이티브 iverilog(apt)와 브라우저 엔진(wasm)으로 골든 프로그램을 돌려 로그와 VCD 신호 변화를 비교한다. 스테이지마다 정답 예시는 통과, 시작 코드는 실패하는지 본다 |
| | `cxx` | 데이터 구조 2부: 골든 C++ 프로그램을 브라우저와 같은 Clang(wasm)과 네이티브 g++로 돌려 비교한다. 2부 단원마다 정답 예시는 통과, 빈칸을 비운 코드는 실패, g++와 같은 출력인지 본다 |
| [`shots.yml`](.github/workflows/shots.yml) | `shots` | 빌드를 미리보기로 띄워 스크린샷을 찍고(로그에도 남긴다), Playwright로 스테이지 몇 개를 실제로 푼다. 키보드만으로 도움 칸과 퀴즈, 폭 390px의 가로 스크롤, 그리고 데이터 구조 **모든 단원**을 열어 그림을 끝까지 넘기고 퀴즈를 모두 푼다. 미디어일본어는 휴대폰과 아이패드 크기에서 풀어 폭죽과 별, 오답 노트를 보고 **모든 문제**를 폭 390px에서 한 번씩 맞힌다 |
| [`deploy.yml`](.github/workflows/deploy.yml) | `build`, `deploy` | main에 push 하면 엔진을 받고 C++ 컴파일러를 놓아 빌드하고 GitHub Pages에 올린다 |
| [`engine.yml`](.github/workflows/engine.yml) | `build`, `release` | Icarus Verilog를 WebAssembly로 빌드하고 골든 비교. 태그를 주면 Release로 올린다 |

## 설계 원칙

<details>
<summary>펼쳐 보기 (계획서 3장, 14.3)</summary>

- **한 화면에 주 행동 하나.** 첫 화면은 "이어서 하기", 플레이 화면은 "실행"이다.
- **틀은 조용하게, 월드는 생생하게.** 색과 글꼴은 COM's 사이트의 토큰(`#0071E3`, Pretendard)을 따르고, 색과 움직임은 월드와 그림에 몰아 준다.
- **틀려도 벌점이 없다.** 목숨, 타이머, 감점이 없다. 정답을 봐도 감점하지 않는다.
- **색만으로 말하지 않는다.** 1·0·x·z와 데이터 구조의 표시는 색, 모양, 글자를 함께 쓴다.
- **수업 화면과 같은 말을 쓴다.** 파일 이름은 `design.sv`와 `testbench.sv`, 로그는 Icarus Verilog가 내는 그대로다.
- **묻지 않고 시작한다.** 로그인, 설치, 튜토리얼 팝업이 없다.
- **키보드만으로 끝까지 간다.**
- **채점은 결과로 한다.** 신호 값과 로그를 비교하므로 같은 동작을 하는 다른 코드도 정답이다.
- **움직임은 시계 하나에서 계산한다.** 월드는 대본 시계(`src/world/beat.ts`), 데이터 구조 그림은 재생 시계(`src/ds/clock.ts`). 컴포넌트마다 타이머를 두지 않는다.
- **화면은 엔진을 모른다.** 화면 코드는 `Runner`와 `Timeline` 형식만 알아서 엔진을 바꿔도 화면이 그대로다.

</details>

## 라이선스

- 앱 코드: [MIT](LICENSE), Copyright (c) 2026 김주찬
- 데이터 구조 2부의 C++ 컴파일러 `@yowasp/clang`: 패키지 ISC, LLVM·Clang·LLD·libc++는 Apache-2.0 WITH LLVM-exception. 브라우저 워커에서 별도로 돈다.
- 실행 엔진 Icarus Verilog: GPL-2.0-or-later. 고정 커밋, 패치, 빌드 스크립트와 GPL 전문은 [`engine/`](engine/)에 있다([`engine/COPYING`](engine/COPYING)). 엔진은 워커에서 별도 프로그램으로 돌고 화면 코드는 불러 쓰기만 한다.
- 글꼴(Pretendard, JetBrains Mono, D2Coding, OFL-1.1)과 의존성: [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md)
- 미디어일본어의 사진: Wikimedia Commons에서 퍼블릭 도메인이나 CC0로 표시된 것만 크기를 줄여 실었다. 사진마다의 출처는 [`content/mj/photos.json`](content/mj/photos.json)과 사이트의 [사진 출처](https://setter1324.github.io/StudyVerilog/#/mj/photos)에 있다.
- 강의자료 PDF와 캡처는 저장소와 사이트에 싣지 않는다(`lecture/`는 `.gitignore`에 있다). 그림은 코드로 직접 그리고, 다른 게임의 그림과 소리를 쓰지 않는다.

## 고마운 곳

- [Icarus Verilog](https://github.com/steveicarus/iverilog): 브라우저에서 돌리는 실행 엔진
- [VeriSim](https://github.com/senolgulgonul/verisim): Icarus Verilog의 WebAssembly 빌드 스크립트와 패치를 참고했고, 0단계 검증에 그 wasm을 썼다
- [COM's](https://coms.kw.ac.kr) ([kw-coms/coms-website](https://github.com/kw-coms/coms-website)): 색과 글꼴의 기준. 이 사이트는 COM's 부원 프로젝트이고 학교나 동아리의 공식 사이트가 아니다

---

기준 문서: [KW STUDY SITE 최종 계획 보고서](docs/KW-STUDY-SITE-최종계획서.md) · 작업 규칙: [CLAUDE.md](CLAUDE.md)
