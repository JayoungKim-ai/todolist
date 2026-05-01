# TodayFlow

오늘 할 일을 한곳에 모으고, 차근차근 실행하도록 도와주는 **미니멀 브라우저 Todo 앱**입니다. 빌드 도구 없이 **HTML, CSS, 순수 JavaScript**만으로 동작합니다.

## 주요 기능

- 할 일 **추가** / **목록 표시** / **완료 체크** / **삭제**
- **수정**: 모달에서 제목, 마감기한, 카테고리, 중요도 변경(마감·카테고리·중요도는 비울 수 있음)
- **카테고리**: 업무, 공부, 콘텐츠, 건강, 개인
- **중요도**: 높음, 보통, 낮음
- **마감기한**: 선택 입력, 미완료·기한 경과 시 목록에서 강조
- **오늘 할 일** 여부 체크 후 필터·요약에 반영
- **탭 필터**: 오늘 할 일 / 전체 할 일 / 완료한 일
- **요약**: 오늘 할 일 기준 개수·완료 수·완료율 및 진행률 바
- **`localStorage`** 자동 저장 (`todayflow_todos`), 새로고침 후에도 유지
- 입력창에서 **Enter**로 추가 가능

## 기술 스택

| 구분 | 사용 |
|------|------|
| 마크업 | HTML5 |
| 스타일 | CSS3 (CSS 변수, 플렉스/그리드, 반응형) |
| 동작 | ES6+ Vanilla JavaScript (모듈·프레임워크 없음) |
| 저장소 | Web Storage API (`localStorage`) |
| 폰트 | Pretendard Variable (jsDelivr CDN) |

디자인은 **종이 크림 톤 배경 + 할 일마다 카드 + 머스타드 계열 액센트**입니다. 강조는 [`style.css`](style.css)의 `--color-accent`, `--color-accent-tint`(알파 조절) 로 조정할 수 있습니다.

## 프로젝트 구조

```
todolist/
├── index.html    # 페이지 구조 및 수정 모달 마크업
├── style.css     # 레이아웃·테마·반응형 스타일
├── script.js     # 상태, CRUD, 필터, localStorage 연동
└── README.md
```

## 할 일 데이터 형식

각 항목은 아래 형태로 저장됩니다.

| 필드 | 타입 | 설명 |
|------|------|------|
| `id` | `number` | 고유 식별자 |
| `title` | `string` | 제목(비울 수 없음) |
| `category` | `string` | 카테고리(빈 문자열 허용) |
| `priority` | `string` | 중요도(빈 문자열 허용) |
| `isToday` | `boolean` | 오늘 할 일 여부 |
| `completed` | `boolean` | 완료 여부 |
| `createdAt` | `string` | 생성 시각 ISO 문자열 |
| `completedAt` | `string \| null` | 완료 시각 또는 `null` |
| `dueDate` | `string \| null` | `YYYY-MM-DD` 또는 미설정 `null` |

## 실행 방법

1. 저장소(또는 이 폴더)를 내려받습니다.
2. 브라우저에서 **`index.html`을 연다**(파일을 더블클릭하거나 경로를 주소창에 입력).

필요하다면 정적 파일 서버로 열어도 됩니다(예: VS Code Live Server, `npx serve` 등).

## 제작자

- **Jayoung Kim** · [chopin9596@naver.com](mailto:chopin9596@naver.com)

## 라이선스

별도 명시가 없으면 사용자가 프로젝트에 맞게 지정하면 됩니다.
