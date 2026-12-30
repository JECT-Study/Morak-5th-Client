# 백엔드 계약 (코드로 확인한 것)

백엔드 문서보다 코드가 앞서 있는 경우가 많다. 중요한 판단 전에는 BE 저장소 main 코드로 다시 확인한다. 위키와 다르면 실제 코드가 기준이다.

## 공통

- 온보딩(약관 동의 포함)을 마치지 않은 계정은 `/users/me` 계열 외 모든 API가 **403 `AUTH_005`**.
- BFF: `apps/web/src/app/api/*`에서 `backendFetch` / `toRouteResponse`로 백엔드를 부른다. 토큰은 httpOnly 쿠키, refresh 쿠키 path는 `/api/auth`.
- 카카오 로그인 콜백은 실패 시 `/login?error=login_failed&reason=<코드>`(`AUTH_001` 만료·`AUTH_002`·`AUTH_003`).

## 채팅 팀원 프로필 메달 계약

- 2026-12-15 서버 코드·배포 스웨거 추출 기준 `GET /users/{userId}/medals`는 종류별 최고 레벨 한 개만 반환하고, `GET /medals`는 전체 카탈로그를 반환한다. 타인 응답에는 레벨별 `earned`, `earnedAt`과 전체 `earnedCount`가 없다.
- 서버 main `8e07108`의 `AwardMedalsService`·`MedalAward`는 기준을 충족한 미보유 레벨을 모두 지급하며 카탈로그 기준은 레벨에 따라 증가한다. FE는 종류별 최고 레벨 이하를 획득으로 표시하고 최고 레벨의 합을 획득 수로 계산한다. 타인의 레벨별 획득일은 응답에 없어 별도 상세 조회가 필요할 때 협의한다.
- 챌린지별 `GET /challenges/{challengeId}/members/{userId}/record`에는 모락이 단계가 없다. 현재 그림은 단계 판정 없이 공통 일러스트로 표시한다.

## 챌린지·초대 코드

- 공개 여부: `PUBLIC` / `PRIVATE`(개설 후 변경 불가). 탐색 목록은 모집 중 공개 챌린지만.
- `GET /challenges/{id}`: 비공개는 **방장 또는 이미 신청·참여한 사람만**. 그 외 403 `PRIVATE_CHALLENGE_FORBIDDEN`.
- `GET /challenges/by-code/{code}`: 코드를 아는 로그인 사용자는 비공개도 상세를 볼 수 있다(합류하지 않음). 무차별 대입 방지로 연속 실패 시 429, 종료·폐기 챌린지는 410, 없는 코드는 404.
- 참여 신청: 비공개는 신청 본문에 맞는 `inviteCode`가 있어야 한다(틀리면 403 `INVALID_INVITE_CODE`).
- 코드 형식(`InviteCodePolicy`): **영문 대문자+숫자 6자리**. 소문자는 받지 않으므로 화면에서 대문자로 바꿔 보낸다.
- 코드는 개설 응답 `CreatedChallenge { challengeId, inviteCode }`에만 온다. 상세·목록에는 없다(재조회 방식은 BE와 의논 중).
- FE: `features/challenge/invite-code.ts`가 코드를 `sessionStorage`(`morak:invite-codes`)에 기억하고, `fetchChallenge`가 403이면 기억한 코드로 by-code 재조회, 신청 시 코드를 함께 보낸다. 초대 링크는 코드 입력과 같은 흐름이라 **링크 자체가 권한이 아니라 링크 안의 코드가 권한**이다.

## 채팅 (STOMP)

- 티켓: `POST /chat/ws-ticket` → `{ ticket, expiresIn: 30 }`(30초 1회용). `/ws`에 직접 연결하고 STOMP CONNECT 헤더 `ticket`으로 인증.
- 구독 `/topic/challenges/{id}/chat`, `/user/queue/errors`. 전송 `/app/challenges/{id}/chat`. 조회 `GET /challenges/{id}/chat/messages?before|after&limit`.
- 채팅방 = 챌린지 id. 읽기 접근은 ACTIVE, EXPEL_NOTICED, COMPLETED, EXPELLED, EARLY_ENDED이며 퇴장자는 퇴장 시각까지 열람한다. 종료일이 지나면 전송 `CHAT_002`.
- `GET /chat/rooms?status=ONGOING|ENDED&q=`는 탭별 전체 목록과 검색 무관 탭 개수, 최근 메시지·읽지 않은 수를 제공하며 페이지 커서와 카테고리는 없다. `PUT /challenges/{id}/chat/read`의 `lastReadMessageId`는 선택 사항이고 읽음 위치는 앞으로만 이동한다.
- 에러: `CHAT_001` 참가자 아님, `CHAT_002` 종료, `CHAT_008`/`CHAT_009` 티켓(재연결로 해결).

## 인증·판정

- 판정자: 비공개·포인트 없는 공개 = 방장·부방장(`myRole` HOST/DEPUTY), 포인트 공개 = 운영진(`/admin`).
- 판정 목록 `GET /challenges/{id}/certifications/pending-judgments`, 승인·거절 `.../{certificationId}/approve|reject`, 좋아요 `.../like`.
- 인증 사진은 Supabase 서명 URL(약 5분). `next/image`는 `unoptimized`로 쓴다.

## 이미지 저장소

- 인증 사진·프로필·대표 사진 모두 Supabase Storage. 대표 사진은 `CHALLENGE_COVER_STORAGE_ENABLED`가 꺼져 있으면 개설 503 `COVER_STORAGE_UNAVAILABLE`, 조회 시 `coverImageUrl` null.

## 푸시

- 앱이 `getExpoPushTokenAsync`로 받은 `ExponentPushToken[...]`을 브릿지(`REQUEST_PUSH_TOKEN`)로 웹에 넘기고 웹이 BE에 등록한다.
- 발송은 `morak.push.expo.enabled=${PUSH_EXPO_ENABLED:false}`가 **true일 때만** 관련 빈(`PushDispatchListener`, `PushDispatchService`, `ExpoPushClient`, `PushReceiptChecker`)이 생긴다. 꺼져 있으면 알림함에는 저장되지만 푸시는 나가지 않고 로그도 없다.
- `EXPO_ACCESS_TOKEN`은 Expo Enhanced push security를 켰을 때만 필요(현재 꺼짐).

## 마이페이지

- `/users/me/participations?status=HOME|ARCHIVE|PENDING`(진행 중 / 종료 / 승인 대기). PENDING 행에는 방장이 답해야 하는 날 `replyDeadline`(YYYY-MM-DD, KST)이 있다.
- `GET /users/me/home-banner`(BE main `e4eb466`): 홈 알림 칸에 보일 하나만 준다. 우선순위는 `HomeBanner.Type` 선언 순서이고 해당하는 것이 없으면 `BROWSE`다. 소식(퇴장·반려·참여 실패·종료)은 `notificationId`로 읽음 처리해야 다음부터 안 온다(7일이 지나도 안 온다). `daysLeft`는 시작일이 오늘 이후인 챌린지만 골라 항상 1 이상이고, `deadline`은 당일 23:59:59 KST라 자정이 지나야 다음 내용으로 바뀐다.
- 프로필 `medals[]`는 받은 메달만 `{ code, name, iconUrl }`. 메달 지급 로직은 아직 없음.

## 운영 서버

- EC2(Ubuntu) `~/morak`에서 docker compose. 컨테이너 `morak-app`(Spring), `morak-redis`.
- 환경 변수는 BE 저장소 GitHub Secret `PROD_ENV`를 CD가 `~/morak/.env`로 덮어쓴다. 서버에서 `.env`를 고쳐도 다음 배포 때 사라지므로 `PROD_ENV`에 넣어야 한다.

## Google 로그인 조사 (BE main 54ffd11ef74c7d8e4d5041b81e00cf573bba7587)

- `AuthController`의 `POST /auth/login/google`은 `{ "code": "인가 코드" }`를 받는다. `GoogleOAuthClient`는 인가 코드를 Google 토큰 엔드포인트에서 교환하고 access token으로 userinfo를 조회한다. ID 토큰 입력 계약은 없다. 검증된 이메일만 저장한다. 카카오와 동일한 `CompleteSocialLoginService`가 서비스 토큰을 발급하며 BFF가 httpOnly 쿠키를 설정한다.
- BE `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` 설정이 필요하다. 기본 redirect URI는 `http://localhost:3000/api/auth/callback/google`이다. FE에도 같은 클라이언트 ID와 redirect URI를 설정하고 Google Cloud 승인 URI와 정확히 일치시켜야 한다. 운영 설정과 자격 증명 준비 여부는 확인되지 않았다.
- [Google OAuth 정책](https://developers.google.com/identity/protocols/oauth2/policies)은 앱이 제어하는 내장 WebView 인증을 금지한다. 앱 로그인에는 외부 브라우저 또는 네이티브 인증과 앱 세션 전달 설계가 필요하다. 네이티브 변경 시 새 EAS 빌드가 필요하다.
