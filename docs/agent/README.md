# 에이전트 작업 안내 (먼저 읽기)

모락 FE에서 작업하는 에이전트가 처음 읽는 문서입니다. 여기서 필요한 문서로 이동하세요.

| 문서                                               | 내용                                                                      |
| -------------------------------------------------- | ------------------------------------------------------------------------- |
| [status.md](status.md)                             | 지금까지 만든 것, 남은 것, BE 대기 항목, 이번 주 계획                     |
| [figma.md](figma.md)                               | Figma 파일·페이지·섹션 노드 ID, 시안 확인 방법                            |
| [figma-gap.md](figma-gap.md)                       | 새 Figma 시안·BE 대비 남은 차이(화면별, 노드 ID·파일 경로)                |
| [frontend-wiki.md](frontend-wiki.md)               | BE가 정리한 화면·UX·정책 스펙(단일 기준). 화면 만들기 전 해당 절을 읽는다 |
| [backend-contracts.md](backend-contracts.md)       | 코드로 확인한 백엔드 계약(채팅, 초대 코드, 푸시, 이미지, 인증 규칙 등)    |
| [../webview-app-guide.md](../webview-app-guide.md) | Expo 앱(WebView 껍데기)과 브릿지 구조                                     |

## 프로젝트

- 서비스: 모락(JECT 5기 7팀). 같은 목표의 사람들이 챌린지를 만들고 매일 사진으로 인증한다.
- FE 저장소: `JECT-Study/Morak-5th-Client` (pnpm + Turborepo)
  - `apps/web`: Next.js 16 + BFF(`app/api/*`). 모든 화면이 여기 있다.
  - `apps/app`: Expo 앱. 웹을 WebView로 띄우고 푸시·햅틱·공유·뒤로가기만 네이티브로 한다.
  - `packages/bridge`: 웹 ↔ 앱 브릿지 메시지 타입.
- BE 저장소: `JECT-Study/Morak-5th-Server` (Spring Boot). 스웨거는 로컬 실행 시 `http://localhost:8080/swagger-ui/index.html`.
- 운영: 웹 https://morak-web.vercel.app, API `https://3.24.54.73` (EC2, 인증서 자동 갱신).

## 꼭 지킬 규칙

- **답변·문서·커밋 메시지는 한국어.** 코드 식별자·명령어는 그대로.
- **데이터 패칭**: 클라이언트 컴포넌트에서 TanStack Query → `shared/api/client.ts`의 `request` → BFF(`/api/*`) → 백엔드. 서버 컴포넌트에서 백엔드를 직접 부르지 않는다. 401 재발급은 `request` 한 곳에서 한다. 새 화면은 feature별 `*-api.ts` + `use-*.ts` 훅으로 만든다.
- **디자인 토큰**: `apps/web/src/app/globals.css`의 시맨틱 토큰(`fg-*`, `surface-*`, `line-*`, `icon-*`, `text-title-*`, `text-body-*` 등)을 쓴다. 하드코딩 색 금지. Figma 파운데이션과 1:1로 맞춰 두었다.
- **공통 컴포넌트**: `shared/ui`(Button, BottomSheet, TextField, Checkbox, Badge, Skeleton …), `shared/layout`(AppHeader, TabBar). 새로 만들기 전에 먼저 찾는다.
- **커밋·PR**: Conventional Commits(`type(scope): 제목`, commitlint가 PR 제목도 검사). 이슈를 만들고 `fix/<이슈번호>-slug`, `feat/…`, `chore/…` 브랜치에서 작업한다. PR 본문은 `.github` 템플릿(관련 이슈 / 작업 내용 / 확인 사항 / 리뷰어에게). **Claude 표시(Co-Authored-By, Generated with Claude Code)는 넣지 않는다.**
- **공유 DB를 건드리지 않는다.** 로컬 백엔드는 Testcontainers로 띄운다(아래). 백엔드 `.env`는 읽지 않는다.
- **운영 환경 변수(`PROD_ENV`)는 BE가 관리한다.** 빠진 값은 BE에 요청한다.

## 실행·검증

```bash
pnpm install --frozen-lockfile
pnpm --filter @morak/web dev      # http://localhost:3000
pnpm lint && pnpm typecheck && pnpm format:check
```

- 개발 서버를 직접 띄웠으면 끝날 때 남은 node 프로세스까지 끈다(Windows에서 3000번 포트가 남는 일이 있었다).
- 로컬 백엔드(빈 DB): Docker Desktop 실행 후 BE 폴더에서 `SPRING_PROFILES_ACTIVE=local ./gradlew bootTestRun`. 개발용 로그인으로 계정을 새로 만들고, 사진 업로드는 Supabase라 사진 없이 테스트한다.
- UI 확인용 화면: `/dev/ui`.

## 배포

- **웹**: main에 `apps/web`·`packages`·의존성 변경이 머지되면 `.github/workflows/deploy-web.yml`이 Vercel 운영에 배포한다(Vercel 프로젝트는 개인 Hobby 계정이라 Git 연동 대신 CLI). 수동 배포: Actions → Deploy web → Run workflow. 웹 변경은 앱에도 바로 반영된다(WebView).
- **앱(Expo/EAS, 계정 `morak`)**: 네이티브 설정·코드가 바뀔 때만 새 빌드.
  - iOS: `npx eas-cli build --platform ios --profile production --non-interactive --no-wait` → `npx eas-cli submit --platform ios --id <빌드ID> --profile production --non-interactive` (TestFlight)
  - Android: `--platform android`. Play Console 첫 업로드는 수동(개발자 계정 확인 진행 중).
  - `google-services.json`은 git에 없고 EAS 환경 변수 `GOOGLE_SERVICES_JSON`(file, secret)로 들어간다.
