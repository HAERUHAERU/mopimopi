# MopiMopi

파이널판타지 14용 ACT OverlayPlugin 미터기 스킨입니다.
DPS · HPS 표를 원하는 대로 꾸며 쓸 수 있게, 거의 모든 것을 설정으로 바꿀 수 있어요.

> 🚀 더 많은 기능이 필요하다면, 해루의 **[HaeruBoard](https://haeruhaeru.github.io/HaeruBoard/)** 오버레이 스킨을 사용해보세요.

## 설치 방법

ACT에 [OverlayPlugin](https://github.com/OverlayPlugin/OverlayPlugin)이 설치되어 있어야 합니다. OverlayPlugin에 MopiMopi 프리셋이 들어 있어서 주소를 따로 넣지 않아도 됩니다.

1. ACT → **Plugins** 탭 → **OverlayPlugin.dll** 탭 → **추가**
2. **이름**에 `MopiMopi` 입력
3. **프리셋**에서 **MopiMopi** 선택
4. **확인**

영문 OverlayPlugin에서는 **New** → **Name** → **Preset**: MopiMopi → **OK** 입니다.

프리셋 대신 직접 추가하려면 프리셋은 **커스텀**(Custom), 유형은 **MiniParse**로 고르고 **URL**에 아래 주소를 넣으세요.

```
https://haeruhaeru.github.io/mopimopi/
```

## 업데이트 후 화면이 이상하면

업데이트 직후 화면이 비거나 깨져 보이면 OverlayPlugin 오버레이 설정의 **새로고침** 버튼을 누르거나 ACT를 다시 켜 주세요. 저장한 설정은 그대로 남아 있습니다.

## 기능

- **데이터**: 보여 줄 열 · 순서, 역할별 거르기, 숫자 형식(정수 · 소수 · 단위), 이름 표시, MaxHit 기술명 줄임말
- **디자인**: 글꼴, 색, 불투명도, 크기, 열마다 정렬 · 여백 · 너비, 모서리, 막대 모양 · 움직임
- **레이드 모드**: 인원이 많으면 24인 표로 바꿔 보여 줘요
- **전투 기록 · 캡처 · 전투 종료** 버튼
- **오버레이**: 해상도, 대기 모드(자동 숨김), 배경 이미지
- **관리 도구**: 백업 · 복원 · 초기화, 설정을 글로 복사해 다른 사람과 공유
- 8개 언어: 한국어 · 日本語 · English · Deutsch · Français · 简体中文 · 繁體中文 · Español
- 설정은 브라우저(`localStorage`)에 저장돼요

## 유지보수

- 직업 · 색 · 아이콘 · 계산 코드 · 글꼴(`shared/`)은 HaeruBoard에서 만들어 복사합니다. 여기서 직접 고치지 말고 HaeruBoard에서 `pnpm skins:sync`를 실행하세요.
- 배포할 때는 `index.html`에 있는 `?v=` 날짜(`YYYY-MM-DD`)를 모두 그날로 바꿉니다. 화면의 버전 표시도 이 값에서 나오고, 옛 파일이 캐시에 남아 새 파일과 섞이는 것을 막아 줍니다.
- 빌드 없이 그대로 배포하는 순수 HTML · JavaScript입니다 (jQuery 없음). OverlayPlugin 내장 브라우저(Chromium 95)에서 도는 문법만 씁니다.

| 파일 | 하는 일 |
| --- | --- |
| `js/ui.js` | 앱 뼈대: 설정 저장 · 불러오기, 메뉴, 화면 전환, 창 크기 |
| `js/process.js` | 전투 표 · 24인 표 · 전투 기록 그리기 |
| `js/theme.js` | 설정한 색 · 크기를 스타일시트 한 장으로 |
| `js/settings.js` | 설정 화면 (목록 · 탭 · 드롭다운 · 미리보기 · 공유) |
| `js/dom.js` | 작은 화면 도우미 (선택 · 나타나기/사라지기) |
| `js/init.js` | 설정 기본값 |
| `js/lang.js` · `js/dic.js` | 메뉴 정의와 문구 (8개 언어) |
| `js/core.js` | 공용 코어와 연결, 미리보기 데이터 |
| `css/mopimopi.css` | 모양 |
| `shared/` | HaeruBoard에서 복사한 직업 데이터 · 아이콘 · 공용 코어 · 글꼴 |

## 라이선스 · License

[MIT](LICENSE). 자유롭게 쓰고 고치고 배포할 수 있습니다. 저작권 표시와 라이선스 문구만 남겨 주세요.
You may use, modify and redistribute it freely under the [MIT License](LICENSE); please keep the copyright and license notice.

다음 파일은 MIT가 아니라 각자의 라이선스를 따릅니다 · These bundled files keep their own licenses:

| 파일 · File | 라이선스 · License |
| --- | --- |
| `js/jscolor.js` | [jscolor](https://jscolor.com) — GPL-3.0 (or jscolor's commercial license) |
| `font/DS-DIGIB.*` | DS-Digital font by Dusit Supasawat — its author's license |
| `shared/fonts/material-icons.*` | Apache-2.0 (`shared/fonts/LICENSE-material-icons.txt`) |
| `shared/fonts/roboto-condensed*` | SIL Open Font License 1.1 (`shared/fonts/LICENSE-roboto-condensed.txt`) |

FINAL FANTASY XIV의 이름 · 직업 아이콘 등 게임 관련 자료의 권리는 SQUARE ENIX에 있으며 MIT 라이선스 대상이 아닙니다.
FINAL FANTASY XIV names, job icons and other game assets are © SQUARE ENIX CO., LTD. and are not covered by the MIT License.
