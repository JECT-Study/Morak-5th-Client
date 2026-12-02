# 작업 현황 (2026-12-02 기준)

main `e37b096` 기준. 화면 스펙은 [frontend-wiki.md](frontend-wiki.md), 시안은 [figma.md](figma.md).

## 만든 것

| 영역          | 상태 | 내용                                                                                                                                                                                     |
| ------------- | ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 로그인·온보딩 | 완료 | 카카오 로그인(실패 원인 `reason` 표시), 약관 동의 시트(새 시안, 필수 4개 체크 시 활성, 마케팅은 선택), 온보딩 3단계                                                                      |
| 홈·탐색       | 완료 | 내 챌린지 카드(오늘 인증 현황, "판정할 인증 N건 · 판정하기"), 탐색·검색·필터, 비로그인 안내                                                                                              |
| 챌린지        | 완료 | 상세(소개·팀원·인증 탭), 지원서·신청, 개설(데일리·프로젝트), 신청 관리(방장), 결과 화면, 시작 보류 안내                                                                                  |
| 초대          | 일부 | 코드 입력 `/invite`, 초대 링크 `/invite/{code}`, 비공개 상세 403 → 코드 재조회, 공유하기에 OneLink 초대 링크·코드(이 기기에 기억한 코드만). **코드를 서버에서 다시 읽는 방법은 BE 대기** |
| 인증          | 완료 | 오늘 인증 제출(앨범·촬영·다시 고르기, 압축), 날짜별 팀 인증 피드, 좋아요, 방장·부방장 판정(승인/사유 거절)                                                                               |
| 채팅          | 완료 | STOMP 실시간, 메시지 조회, iOS 뒤로가기 멈춤 수정                                                                                                                                        |
| 알림          | 완료 | 알림함, 알림 탭 이동(참여 신청 → 신청 관리 등), 앱 푸시 권한 요청·토큰 등록                                                                                                              |
| 마이페이지    | 일부 | 내 기록, 정보 수정, 프로필 사진 변경·삭제, 종료된 챌린지 전체 보기, 설정·탈퇴. **메달 상세·승인 대기 목록은 BE 대기**                                                                    |
| 상점·광고     | 일부 | 상점 탭 자리, AdMob 보상형 광고 브릿지(팀원). 광고 보상 화면은 시안 대기                                                                                                                 |
| 운영진        | 완료 | 포인트 공개 챌린지 인증 검수(`/admin`)                                                                                                                                                   |
| 디자인 시스템 | 완료 | Figma 파운데이션 토큰(색·글자·행간), 버튼·입력창, 헤더·탭바 재정의, 탭 전환·햅틱                                                                                                         |
| 앱(Expo)      | 완료 | WebView 껍데기, 푸시, 햅틱, 공유, 안드로이드 뒤로가기, 오프라인 화면, 백그라운드 복귀 시 WebView 재생성                                                                                  |
| 배포          | 완료 | 웹 main 머지 시 자동 배포, iOS TestFlight 빌드 4, Android 빌드(versionCode 2)                                                                                                            |

## Figma 파운데이션 반영 (#186)

- 시맨틱 색·타이포그래피와 공통 버튼, 헤더, 탭바, 시트 손잡이, 팀원 아바타 및 로그인 화면을 반영했다. 로그인 부제는 오너 결정에 따라 위키와 다른 시안 문구를 사용한다.
- Figma 바인딩 확인 후 약한 선택 면은 `#FFF4F0`으로 유지하고 솔리드 칩과 체크박스 상태를 보완했다. 프로필의 외부 라이브러리 변수는 적용하지 않았다.
- 앱 아이콘을 Figma 원본으로 교체해 EAS 새 빌드가 필요하다. Android adaptive 분리 시안은 없고 스플래시 로고도 미확정이라 기존 스플래시를 유지한다.
- BE 확인: 채팅 목록의 마지막 메시지·시각·읽지 않은 수·참여 인원, 채팅 새 메시지 유무 및 읽지 않은 알림 유무 API가 필요하다.

## 아직 안 한 것

- **NEW_UI 시안 반영** ([figma.md](figma.md)): 챌린지 다이어리 홈, 초대 코드 입력 바텀시트(6칸), 개설 완료 팝업(코드·링크·공유), 온보딩 시안 2, 채팅 인증 스토리 등.
- **인증 스토리 보기**: 인증 사진을 눌렀을 때 스토리 형식. 스토리 답글 → 채팅 연결, 좋아요와 채팅 연결 여부는 기획 확인 필요.
- **딥링크 마무리**: AppsFlyer OneLink 코드는 들어갔다(`apps/app/deeplink.ts`). 대시보드에서 OneLink 템플릿을 만들고 환경변수(`APPSFLYER_ONELINK_*`, `EXPO_PUBLIC_APPSFLYER_*`, 웹 `NEXT_PUBLIC_ONELINK_URL`)를 넣은 뒤 개발 빌드로 직접·지연 딥링크를 실기기에서 확인해야 한다. 자세한 건 아래 참고.
- 광고 보상 화면(시안 필요), 메달 상세, 승인 대기 목록(BE 대기).

## BE 대기·확인 필요

| 항목                       | 상태                                                                                                                                                                                          | FE 후속                                               |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| 운영 푸시 발송 꺼짐        | 운영 서버에 `PUSH_EXPO_ENABLED`가 없어 기본값 false. 이 값이 true여야 푸시 빈이 생긴다. `PROD_ENV`에 추가 요청(EAS iOS 푸시 키는 정상, Enhanced security 꺼짐이라 `EXPO_ACCESS_TOKEN` 불필요) | 반영 후 TestFlight에서 푸시 수신 확인                 |
| 운영 대표 사진 저장소 꺼짐 | 사진 넣고 개설하면 503 `COVER_STORAGE_UNAVAILABLE`, 조회 시 `coverImageUrl` null. `CHALLENGE_COVER_STORAGE_ENABLED`·`SUPABASE_CHALLENGE_COVER_BUCKET` 추가 요청                               | 없음(FE 정상)                                         |
| 초대 코드 재조회           | 코드는 개설 응답(`CreatedChallenge`)에만 온다. 상세(방장 한정)/내 챌린지 목록/별도 API 중 어디서 줄지 **의논 중**                                                                             | 공유하기 → `/invite/{code}` 링크, 방장 화면 코드 표시 |
| 승인 대기 목록             | 내 PENDING 신청 목록 API 없음(`/users/me/participations`는 HOME·ARCHIVE만)                                                                                                                    | 마이페이지 하단(`my-summary.tsx` TODO)                |
| 메달                       | 코드 정의·7종 데이터·완주 시 지급 로직·전체 목록 API 없음(지금은 아무도 메달을 못 받음). 이미지는 FE `public/`에 두고 `code`로 매칭하는 방향                                                  | `MedalSection`에 메달 상세. 디자이너 7종 이미지 필요  |

## 진행 중·다음

- NEW_UI 반영: 로그인·공통 UI #187, 약관 #200, 모집 카드·검색·관심 분야·0건 안내 #189·#191·#193·#211, 채팅 입력·헤더·읽기 전용·목록 #196·#198·#213·#207, 역할 배지·실패 안내·답글 인용 #205·#217·#202, 인증 스토리 열람 #209가 머지됐다. 격리 실제 데이터와 제한 사항은 [#203](https://github.com/JECT-Study/Morak-5th-Client/issues/203)에 기록했다.
- #219 검색 배경은 동일 페이지 계정 전환 후 이전 계정 목록이 남는 검증 실패로 draft 유지. 기간·포인트 필터는 목록 API 지원이 필요하다.
- #215 채팅 인용 원본 열기·스토리 답장은 draft 유지. Android WebView 뒤로가기와 전송 중 이탈의 안전한 처리 및 기기 검증이 필요하다.
- 채팅 목록의 EXPEL_NOTICED 진입, 실제 퇴장자 기록 조회, 최근 메시지·시각·읽지 않은 수는 BE 지원이 필요하다. 종료 목록 다음 페이지 요청 실패·재시도와 읽기 전용 상태에서 기존 실패 메시지 재전송 차단은 추가 검증이 남는다.
- iOS 푸시: 위 BE 설정 반영 후 TestFlight에서 확인.
- Android: Play 개발자 계정 본인 확인(신원·기기) 진행 중 → 끝나면 앱 생성, 내부 테스트에 `.aab` 수동 업로드. 개인 계정은 정식 출시 전 비공개 테스트 12명·14일 필요.
- Android 내부 테스트 빌드(versionCode 1)가 실행 직후 종료된다. logcat 확인 결과 `androidx.startup`의 WorkManager 초기화에서 `Failed to create an instance of androidx.work.impl.WorkDatabase`(R8 난독화 스택). WorkManager는 AdMob(`play-services-ads`)이 끌어오는 것으로 추정한다. `expo-build-properties`로 릴리스 최소화를 끈 설정(`android.enableMinifyInReleaseBuilds=false`)을 추가했고, 새 EAS Android 빌드로 해결 여부를 확인해야 한다. 안 되면 `extraProguardRules`로 Room keep 규칙 추가.
- 딥링크(AppsFlyer OneLink, BE 위키 D-50 — 자체 도메인 유니버설 링크는 쓰지 않는다):
  1. 코드는 구현됨: 앱 `deeplink.ts`(초기화·링크 수신 → `openPath`), `app.config.js`(OneLink 도메인 → associatedDomains·intentFilters), 웹 `share-link.ts`(공유 링크), 로그인 전 초대 코드 유지(`PendingInviteRedirect`).
  2. AppsFlyer 대시보드: iOS(팀 ID `B3936ZG2Q4`, 번들 `kr.ject.morak`, App Store ID)·Android(패키지 `kr.ject.morak`, 서명 인증서 SHA-256 — EAS 키스토어와 Play 앱 서명 키) 앱 등록, OneLink 템플릿 생성, 테스트 기기 등록.
  3. EAS 환경변수: `EXPO_PUBLIC_APPSFLYER_DEV_KEY`, `EXPO_PUBLIC_APPSFLYER_IOS_APP_ID`, `APPSFLYER_ONELINK_HOST`, `APPSFLYER_ONELINK_PATH`. 웹(Vercel)에는 `NEXT_PUBLIC_ONELINK_URL`.
  4. 네이티브 설정 변경이라 iOS·Android 새 개발 빌드가 필요하다. 직접(cold·warm)·지연(미설치 → 설치) 링크, 로그인 전 링크를 실기기로 확인한다.
  - 시안의 초대 링크 경로는 `/join/{code}`, 현재 FE는 `/invite/{code}`. OneLink는 앱이 `/invite/{code}`로 바꿔 열므로 공유 링크에는 영향이 없다(웹 주소를 직접 열 때만 해당).
- NEW_UI "해야할 부분 1"(챌린지 다이어리 홈, 초대 코드 바텀시트)과 개설 완료 팝업.
