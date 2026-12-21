# MopiMopi

**한국어** | [English](./README.en.md)

<img alt="image" src="https://github.com/user-attachments/assets/ed545e52-baf8-4f54-8e8b-d6e92f4cd976" />

파이널판타지 14용 ACT OverlayPlugin 미터기 스킨입니다.
DPS · HPS 표를 원하는 대로 꾸며 쓸 수 있게, 거의 모든 것을 설정으로 바꿀 수 있어요.

> 🚀 더 많은 기능이 필요하다면, 해루의 **[HaeruBoard](https://github.com/HAERUHAERU/HaeruBoard)** 오버레이 스킨을 사용해보세요.

## 기능

- **데이터**: 보여 줄 열 · 순서, 역할별 거르기, 숫자 형식(정수 · 소수 · 단위), 이름 표시, MaxHit 기술명 줄임말
- **디자인**: 글꼴, 색, 불투명도, 크기, 열마다 정렬 · 여백 · 너비, 모서리, 막대 모양 · 움직임
- **레이드 모드**: 인원이 많으면 24인 표로 바꿔 보여 줘요
- **전투 기록 · 캡처 · 전투 종료** 버튼
- **오버레이**: 해상도, 대기 모드(자동 숨김), 공지사항 숨기기, 배경 이미지
- **관리 도구**: 백업 · 복원 · 초기화, 설정을 글로 복사해 다른 사람과 공유
- 8개 언어: 한국어 · 日本語 · English · Deutsch · Français · 简体中文 · 繁體中文 · Español
- 설정은 브라우저(`localStorage`)에 저장돼요

## 설치 방법

ACT에 [OverlayPlugin](https://github.com/OverlayPlugin/OverlayPlugin)이 설치되어 있어야 합니다. OverlayPlugin에 MopiMopi 프리셋이 들어 있어서 주소를 따로 넣지 않아도 됩니다.

1. ACT → **Plugins** 탭 → **OverlayPlugin.dll** 탭 → **추가**
2. **이름**에 `MopiMopi` 입력
3. **프리셋**에서 **MopiMopi** 선택
4. **확인**

영문 OverlayPlugin에서는 **New** → **Name** → **Preset**: MopiMopi → **OK** 입니다. 영어 안내는 [English](./README.en.md)를 보세요.

프리셋 대신 직접 추가하려면 프리셋은 **커스텀**(Custom), 유형은 **MiniParse**로 고르고 **URL**에 아래 주소를 넣으세요.

```
https://haeruhaeru.github.io/mopimopi/
```

## 웹소켓으로 사용하는 방법

### OverlayPlugin에서 쓸 때: 주소 뒤에 `?HOST_PORT=ws://127.0.0.1/fake/`가 붙는 경우

OverlayPlugin 오버레이 설정의 **오버레이를 ACTWebSocket으로 연결하기**가 켜져 있으면(MopiMopi 프리셋은 처음부터 켜져 있습니다) OverlayPlugin이 주소 뒤에 이 값을 자동으로 붙입니다. OverlayPlugin이 데이터를 넘겨주는 통로라 정상입니다.

- 아무것도 하지 않아도 됩니다. 붙은 값은 그대로 두세요.
- 아래 "OverlayPlugin 밖에서 쓸 때"의 주소로 바꾸지 마세요. 그건 ACT 밖에서 쓰는 사람을 위한 것입니다.

### OverlayPlugin 밖에서 쓸 때: 웹소켓 주소 직접 붙이기

ACT의 OverlayPlugin 오버레이가 아닌 곳(Browsingway · OBS · 일반 브라우저 등)에서 열 때만 해당합니다. 데이터를 보내 주는 프로그램의 웹소켓 주소를 스킨 주소 뒤에 붙이세요.

| 데이터를 보내는 프로그램 | 주소 뒤에 붙일 것 |
| --- | --- |
| ACT OverlayPlugin의 **WSServer** | WSServer 탭에서 서버를 시작하면 나오는 주소를 그대로 복사 (예: `?HOST_PORT=ws://127.0.0.1:10501/`) |
| IINACT | `?HOST_PORT=ws://127.0.0.1:10501` |

```
https://haeruhaeru.github.io/mopimopi/?HOST_PORT=ws://127.0.0.1:10501
```

- 주소는 두 가지 모양이 모두 됩니다. `?HOST_PORT=ws://…`(예전 ACTWebSocket 방식)와 `?OVERLAY_WS=ws://…/ws`(OverlayPlugin 방식) 중 이미 쓰고 있는 것을 그대로 쓰면 됩니다.
- 포트(`10501`)는 서버 설정에 맞춰 바꾸세요. WSServer에서 SSL을 켰다면 `ws://` 대신 `wss://`입니다.
- 데이터는 내 컴퓨터(`127.0.0.1`) 안에서만 오갑니다.

## 업데이트 후 화면이 이상하면

업데이트 직후 화면이 비거나 깨져 보이면 OverlayPlugin 오버레이 설정의 **새로고침** 버튼을 누르거나 ACT를 다시 켜 주세요. 저장한 설정은 그대로 남아 있습니다.

## 유지보수

- 직업 · 색 · 아이콘 · 계산 코드 · 글꼴(`shared/`)은 HaeruBoard에서 만들어 복사합니다. 여기서 직접 고치지 말고 HaeruBoard에서 `pnpm skins:sync`를 실행하세요.
- 배포할 때는 `index.html`에 있는 `?v=` 날짜(`YYYY-MM-DD`)를 모두 그날로 바꿉니다. 화면의 버전 표시도 이 값에서 나오고, 옛 파일이 캐시에 남아 새 파일과 섞이는 것을 막아 줍니다.
- 빌드 없이 그대로 배포하는 순수 HTML · JavaScript입니다 (jQuery 없음). OverlayPlugin 내장 브라우저(Chromium 95)에서 도는 문법만 씁니다.

## 라이선스

[MIT](LICENSE). 자유롭게 쓰고 고치고 배포할 수 있습니다. 저작권 표시와 라이선스 문구만 남겨 주세요.

다음 파일은 MIT가 아니라 각자의 라이선스를 따릅니다.

| 파일 | 라이선스 |
| --- | --- |
| `js/jscolor.js` | [jscolor](https://jscolor.com) — GPL-3.0 (또는 jscolor 상용 라이선스) |
| `font/DS-DIGIB.*` | DS-Digital 글꼴 (Dusit Supasawat) — 만든 사람의 라이선스 |
| `shared/fonts/material-icons.*` | Apache-2.0 (`shared/fonts/LICENSE-material-icons.txt`) |
| `shared/fonts/roboto-condensed*` | SIL Open Font License 1.1 (`shared/fonts/LICENSE-roboto-condensed.txt`) |

FINAL FANTASY XIV의 이름 · 직업 아이콘 등 게임 관련 자료의 권리는 SQUARE ENIX에 있으며 MIT 라이선스 대상이 아닙니다.
