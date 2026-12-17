# BE 계약 요청 · 팀 전달용 (2026-12-15)

## 대조 기준

- BE main [`8e07108`](https://github.com/JECT-Study/Morak-5th-Server/commit/8e0710851865dae0c27685faf58502f61bef5b6b): #124 팀원 현황, #125~#126 운영 일정 조정, #127 운영 종료·즉시 정산 포함. 코드와 운영 Swagger `https://3.24.54.73/v3/api-docs`를 12/15 확인했으며 HTTP 200. Swagger는 배포 스키마 증거이고 실제 운영 데이터·개별 동작 검증은 아님. TLS 인증서 검증을 생략해 조회했으므로 서버 신원은 독립 검증하지 못함.
- FE main [`1debf04`](https://github.com/JECT-Study/Morak-5th-Client/commit/1debf04d88be1ae31c90d1156434e81b9836e08f): #301·#309 머지 포함. 기존 `be-needs-1214/be-needs.md`, `figma-delta-new/delta.md`와 대조. 아래 우선순위는 전달을 위한 제안이며 필드명도 명시적으로 제안한 것만 미확정.
- 시안은 기존 최신 Figma 노드 지도 기준이다. 기존 리뷰 캡처는 격리된 375px Playwright 환경의 모의 데이터로, 운영 화면이나 Figma 원본이 아니다. 인증이 필요한 나머지 화면은 직접 접근·캡처하지 못해 링크만 제공한다.

## P1 · 홈 카드: 오늘 제출자 식별

[진행 카드 시안](https://www.figma.com/design/JPBJaIcnQtrlMqlf2LxXrr/?node-id=5518-39332) · [인증완료 홈](https://www.figma.com/design/JPBJaIcnQtrlMqlf2LxXrr/?node-id=5511-38063) · [승인대기 홈](https://www.figma.com/design/JPBJaIcnQtrlMqlf2LxXrr/?node-id=5511-38283)

현재 `GET /users/me/participations?status=HOME`의 `todayTeamCertifications`는 `certifiedCount`(당일 제출 인원), `targetCount`, `photos[{userId, thumbnailUrl, submittedAt}]`(승인 사진만)이다. `myTodayStatus`는 본인 것. FE는 닉네임을 위해 카드별 `GET /challenges/{id}`의 `participants`를 조합하지만, 다른 팀원이 **제출 후 검수 중**인지 식별하지 못한다. 요약은 이미 제출 수 `certifiedCount`를 사용한다.

- 추가 요청: `MyChallengeItem.TodayTeamCertifications.Photo` 레코드와 조회 select에 `certificationId`(long)를 포함해 기존 `GET /challenges/{challengeId}/certifications/{certificationId}` 또는 피드에서 누른 인증을 정확히 먼저 열 수 있도록 한다. FE는 ID가 제공되면 우선 사용하고 없으면 팀원 ID와 당일 피드 대조로 폴백한다.

요청: 기존 HOME 행에 팀원별 `members[{userId,nickname,profileImageUrl,submissionStatus,submittedAt,thumbnailUrl}]` 또는 동등한 일괄 필드 제공. 예시 상태 `NOT_SUBMITTED | PENDING_REVIEW | APPROVED | REJECTED`는 제안이며 재제출·거절 및 노출 정책은 BE와 확정한다. 당일 기준 시간대(KST), 대상 멤버·정렬, 비인증일 null, 비공개 사진 권한·서명 URL을 명세한다. `status=PENDING`의 승인대기 카드에 필요한 멤버 닉네임 제공 가능 여부와 비공개 노출 범위도 별도 합의한다.

완료 조건: 제출 2명(승인 1·검수 중 1)과 미제출자를 이름별로 구분하고 요약 2명이 일치한다. 카드별 상세 N+1 없이 조회하며, 검수 중 사진은 권한 정책을 지킨다. 승인대기 카드의 노출 허용 범위도 확인한다.

## P1 · 참여 신청 거절 사유

2026-12-17 재확인: BE main `8e0710851865dae0c27685faf58502f61bef5b6b`의 `ParticipationController.reject`는 본문과 사유를 받지 않는다. 오너가 지정한 BottomSheet `7084:28765`는 선택 사유와 직접 입력 50자를 포함하지만 저장·신청자 전달이 불가능하므로 FE는 입력을 표시하거나 버리지 않고 기존 방장 거절 확인과 처리를 유지한다. 사유 저장·신청자 전달 및 기존 본문 없는 요청과 자동 거절 호환 계약이 마련되면 시트를 연결한다.

장작은 같은 BE main의 `GET /woods/me/balance`, `GET /woods/me/transactions`가 제공되며 후자는 동일 시점의 잔액과 커서 내역을 반환한다. 현재 거래 유형은 `SETTLE`만 있어 시안의 꾸미기 구매 내역은 실제 거래가 생기기 전 표시하지 않는다. 시안의 빈 내역 원본은 확보되지 않았다.

[거절 시트](https://www.figma.com/design/JPBJaIcnQtrlMqlf2LxXrr/?node-id=7084-28765) · [선택](https://www.figma.com/design/JPBJaIcnQtrlMqlf2LxXrr/?node-id=7084-29030) · [직접 입력](https://www.figma.com/design/JPBJaIcnQtrlMqlf2LxXrr/?node-id=7084-29009)

현재 `POST /challenges/{challengeId}/applications/{participationId}/reject`에는 요청 본문이 없다. 인증 거절 사유와 별개다. 해당 엔드포인트에 선택 사유와 직접 입력을 표현하는 `reason` 또는 `reasonCode`+`reasonText`를 제안하고 길이·필수 여부·자동 정원 마감 거절의 사유를 합의해 달라. 신청자에게 `PARTICIPATION_REJECTED`의 본문이나 조회 필드로 전달해야 한다.

완료 조건: 선택·직접 입력이 저장되고 신청자에게 동일하게 표시되며, 권한 없는 사용자는 거절할 수 없다. 자동 거절과 기존 본문 없는 클라이언트의 호환 정책도 문서화한다.

## P1 · 결과와 정산 내역

[결과 1](https://www.figma.com/design/JPBJaIcnQtrlMqlf2LxXrr/?node-id=3533-17945) · [결과 2](https://www.figma.com/design/JPBJaIcnQtrlMqlf2LxXrr/?node-id=3022-20662) · [퇴장 결과](https://www.figma.com/design/JPBJaIcnQtrlMqlf2LxXrr/?node-id=2917-18798)

`GET /challenges/{challengeId}/results/me`는 인증 결과·완주/퇴장·연속 기록을 제공하고 미확정 시 409다. 서버에는 정산 계산·지급과 #127의 운영 즉시 정산이 존재하지만, 이 조회 응답에 반환·차감 포인트와 이번 메달은 아직 연결되지 않았다. 계산 자체를 새로 요구하는 것이 아니다.

요청: 결과 응답에 참여 원금, 반환 포인트, 추가 보상, 차감 포인트, 장작 지급량, 정산 유형(전액·비례·추가 보상·퇴장 등), 지급/확정 상태와 퇴장일, 누적 완주 전후 및 이번 획득 메달을 제공하거나 각 항목의 대체 조회 경로를 합의한다. 금액 단위·0과 null·중복 지급 방지·조기 종료·비포인트 챌린지 의미도 명세한다.

완료 조건: 일반 완료·비례 반환·추가 보상·퇴장·조기 종료를 실제 지급 내역과 일치하게 표시하며, 확정 전 409/재시도 정책과 기존 결과의 소급 가능 여부가 정해진다.

## P1 · 초대 코드 재조회

> 2026-12-18 오너 결정: MVP는 서버 `InviteCodePolicy`대로 **영문 대문자+숫자 6자리**를 쓴다. 숫자 키패드 시안(`7057:27652`)은 적용하지 않으므로 형식 전환 요청은 닫는다. 아래 재조회 요청만 남는다.

[입력 모달](https://www.figma.com/design/JPBJaIcnQtrlMqlf2LxXrr/?node-id=7057-27652) · [입력 중](https://www.figma.com/design/JPBJaIcnQtrlMqlf2LxXrr/?node-id=7057-27870) · [활성](https://www.figma.com/design/JPBJaIcnQtrlMqlf2LxXrr/?node-id=7057-28119)

서버 `InviteCodePolicy`는 6자리 영문 대문자+숫자이며 소문자는 허용하지 않는다. FE는 일반 키보드(`inputMode="text"`, `autoCapitalize="characters"`)로 받아 대문자로 바꾸고 영문·숫자 외 글자를 버린다. 발급 응답 `inviteCode` 외에 현재 재조회 경로는 확인되지 않았고 FE sessionStorage는 기기 변경·삭제를 견디지 못한다.

요청: 예를 들어 `GET /challenges/{challengeId}/invite-code`(신규 제안)에서 권한 있는 방장·부방장에게 `inviteCode`를 반환할지, 상세 응답에 넣을지 합의한다. 기존 `GET /challenges/by-code/{code}`는 코드를 이미 아는 사람의 조회이지 재발급/재조회가 아니다.

완료 조건: 재로그인·다른 기기에서 권한자가 기존 코드를 확인하고 무권한자는 볼 수 없다. 기존 영숫자 코드 호환, 입력 정규화, 오류·종료/만료 정책을 명세한다.

## P2 · 알림 필터와 유형

[전체](https://www.figma.com/design/JPBJaIcnQtrlMqlf2LxXrr/?node-id=3440-37409) · [확인 필요](https://www.figma.com/design/JPBJaIcnQtrlMqlf2LxXrr/?node-id=3860-41000) · [유형 아이콘](https://www.figma.com/design/JPBJaIcnQtrlMqlf2LxXrr/?node-id=5145-3696)

현재 `GET /notifications`는 `before`, `limit`만 지원한다. FE main은 **확인 필요를 미읽음으로 해석**하고 모든 페이지를 추가 조회해 클라이언트에서 필터링한다. 우선 `read=false` 서버 필터를 제안한다. 이 탭이 업무 처리 필요를 의미한다면 읽음과 다른 `actionRequired` 및 처리 완료 전이·개수 API를 별도로 합의해야 한다. `GET /notifications/unread-count`는 미읽음 개수이지 처리 대기 개수가 아니다.

기존 enum에 `CERTIFICATION_REJECTED`, `PARTICIPATION_REQUESTED`, `PARTICIPATION_APPROVED`, `EXPELLED`, `EARLY_ENDED` 등이 있다. 인증 승인·정상 종료·포인트 지급·인증 마감 임박은 기존 13종 enum에서 확인되지 않는다. 각 시안 아이콘과 기존 type의 대응, 누락 이벤트 발송 여부·대상·딥링크 `targetType/targetId`를 확정해 달라.

완료 조건: 선택한 의미에 맞는 탭과 숫자가 페이지 경계에서도 정확하고 읽음/실제 처리 후 갱신된다. 각 지원 이벤트는 목록과 이동 대상이 일관되며 미지원 유형은 정책으로 명시한다.

## P3 · 추가 확인

- [모집 필터](https://www.figma.com/design/JPBJaIcnQtrlMqlf2LxXrr/?node-id=3178-11653): 기존 `GET /challenges`의 카테고리·검색어·커서·크기 외 기간, 포인트 범위, 정렬, 필터 적용 전체 건수 지원과 경계값 요청. FE는 현재 여러 페이지를 모아 필터링한다. 완료: 다음 페이지와 전체 건수가 필터·정렬 기준에 일치.
- [상대 메달](https://www.figma.com/design/JPBJaIcnQtrlMqlf2LxXrr/?node-id=4213-22540): 레벨별 획득일이 필요할 때 별도 상세 조회와 공개 범위를 합의한다. 현재 상대 메달 응답에는 획득일이 없다.
- [팀원 인증 기록](https://www.figma.com/design/JPBJaIcnQtrlMqlf2LxXrr/?node-id=4213-22709): `GET /challenges/{challengeId}/members/{userId}/record`는 이미 최근 승인 사진 5개를 제공한다. 5개 초과 전체보기는 디자인 확정 후 페이징·공개 범위를 협의한다.

## 이미 제공: 중복 요청하지 않음

- 상대 메달 획득 여부·수: `GET /medals`의 종류별 카탈로그와 `GET /users/{userId}/medals`의 종류별 최고 레벨로 계산 가능하다. 서버 main `8e07108`의 `AwardMedalsService`와 `MedalAward`는 기준을 만족한 미보유 레벨을 모두 지급하고 카탈로그 기준은 레벨별로 증가하므로 최고 레벨 이하는 획득, 획득 수는 종류별 최고 레벨의 합이다. 레벨별 획득일은 별도 상세 조회가 필요하다.

- 팀원별 인증률: `GET /challenges/{challengeId}/members/records` (#124), 참여 확정자 권한.
- 광고 잔여 횟수: `GET /ads/remaining`의 `remainingToday`, `dailyLimit`.
- 내 인증 기록: `GET /challenges/{challengeId}/certifications/me`; 팀원 기록은 위 record 경로. 신청 승인대기 목록 `GET /users/me/participations?status=PENDING`도 제공.

## 근거 위치

BE `MyChallengeItem`, `ReadMyChallengesService`, `NotificationController`, `NotificationType`, `ChallengeResultController`, `SettleParticipationService`, `InviteCodePolicy` 및 운영 Swagger. FE `features/challenge/my-challenges.ts`, `features/challenge/components/challenge-card`, `features/notification/components/notification-list.tsx`, `app/api/notifications/route.ts`. Figma 링크와 이전 두 조사 문서는 위에 인용한 원본 기준이며 캡처는 `review-301-309/capture.cjs`의 모의 API 응답에서 생성되었다.

## 2026-12-16 추가 대조

FE main [`edcc8be`](https://github.com/JECT-Study/Morak-5th-Client/commit/edcc8be68f89251d521bf85abe7a36d91b559907) 및 최신 BE main `8e07108` 코드를 다시 대조했다. 이번 대조에서는 운영 환경·DB·실행 중 이미지와 실제 푸시 전달을 조회하지 않았다. 위 12/15 Swagger 조회 기록은 당시의 확인 범위이며 현재 운영 상태를 보증하지 않는다.

- 참여 신청 거절은 [컨트롤러](https://github.com/JECT-Study/Morak-5th-Server/blob/8e0710851865dae0c27685faf58502f61bef5b6b/src/main/java/com/morak/feature/participation/presentation/controller/ParticipationController.java)에서 본문을 받지 않는다. [Figma 7084:28765](https://www.figma.com/design/JPBJaIcnQtrlMqlf2LxXrr/?node-id=7084-28765)의 선택·직접 입력 사유를 저장하고 신청자에게 전달하는 계약과 기존 클라이언트 및 자동 거절 호환을 협의한다.
- [초대 코드 정책](https://github.com/JECT-Study/Morak-5th-Server/blob/8e0710851865dae0c27685faf58502f61bef5b6b/src/main/java/com/morak/feature/challenge/domain/policy/InviteCodePolicy.java)과 [테스트](https://github.com/JECT-Study/Morak-5th-Server/blob/8e0710851865dae0c27685faf58502f61bef5b6b/src/test/java/com/morak/feature/challenge/domain/policy/InviteCodePolicyTest.java)에서 영문 대문자·숫자 6자리와 소문자 거부를 직접 확인했다. 숫자 6자리 시안은 추가 확인 대기 중이며, 형식 결정 전 기존 영숫자 코드의 호환과 전환을 함께 합의한다.
- [알림 종류](https://github.com/JECT-Study/Morak-5th-Server/blob/8e0710851865dae0c27685faf58502f61bef5b6b/src/main/java/com/morak/feature/notification/domain/entity/NotificationType.java)와 [채팅 메시지 서비스](https://github.com/JECT-Study/Morak-5th-Server/blob/8e0710851865dae0c27685faf58502f61bef5b6b/src/main/java/com/morak/feature/chat/application/service/ChatMessageService.java) 및 관련 발송 경로를 확인한 범위에서 채팅 메시지·인증 승인·포인트 지급·인증 마감 임박 푸시 연결을 찾지 못했다. 수신자, 시점, 중복 방지, 알림함 포함 여부와 딥링크를 합의한다. 일반 [푸시 발송 서비스](https://github.com/JECT-Study/Morak-5th-Server/blob/8e0710851865dae0c27685faf58502f61bef5b6b/src/main/java/com/morak/feature/notification/application/service/PushDispatchService.java)는 존재한다.
- 팀원별 인증률은 [서버 서비스](https://github.com/JECT-Study/Morak-5th-Server/blob/8e0710851865dae0c27685faf58502f61bef5b6b/src/main/java/com/morak/feature/certification/application/service/ReadMemberRecordService.java)가 제공한다. 상대 메달 수는 [지급 로직](https://github.com/JECT-Study/Morak-5th-Server/blob/8e0710851865dae0c27685faf58502f61bef5b6b/src/main/java/com/morak/feature/medal/application/service/AwardMedalsService.java)의 순차 지급 규칙을 이용해 위와 같이 계산하므로 중복 요청하지 않는다.

## 이벤트·혜택 광고 알림 동의

[약관 동의 요청](https://github.com/JECT-Study/Morak-5th-Server/blob/8e0710851865dae0c27685faf58502f61bef5b6b/src/main/java/com/morak/feature/user/presentation/dto/request/TermsAgreementsRequest.java)과 [사용자 모델](https://github.com/JECT-Study/Morak-5th-Server/blob/8e0710851865dae0c27685faf58502f61bef5b6b/src/main/java/com/morak/feature/user/domain/entity/User.java)에는 `marketingAgreed` 하나만 있다. 광고 목적 개인정보 동의와 이벤트·혜택 광고 알림 수신 동의를 구분하는 별도 필드와 최초 선택·조회·변경·철회 API를 제안한다. 기존 사용자는 신규 수신 동의를 미동의로 두고 기존 값을 복사하지 않는다.

동의·철회 시각과 문서 버전·이력, 이전 클라이언트 호환, 광고 발송 직전 목적별 동의 확인 및 철회와 대기열의 경합을 합의한다. OS 알림 권한과 일반 서비스 알림은 별개다. 현재 광고 발송 종류·전용 발송 경로와 광고 동의 게이트는 확인되지 않았으며, 위 제안은 구현이나 확정 정책이 아니다.

## 탈퇴와 보관 기간

FE 약관 원문에서 개인정보·인증 사진 안내의 탈퇴 후 3개월 삭제와 개인정보 처리방침의 사진 보관 기간이 일치하지 않는다. 정책 담당자가 대상·기간, 법정 보존 및 공동 기록의 예외를 확정해야 한다. [탈퇴 서비스](https://github.com/JECT-Study/Morak-5th-Server/blob/8e0710851865dae0c27685faf58502f61bef5b6b/src/main/java/com/morak/feature/user/application/service/WithdrawUserService.java), 사용자 모델과 서버 스케줄러를 확인한 범위에서는 즉시 비식별화 및 직접 업로드한 프로필 사진 삭제 시도는 있으나 탈퇴 후 3개월 삭제 작업은 찾지 못했다. 프로필 사진 삭제 성공·재시도도 보장되지 않는다.

인증 사진·썸네일·채팅·기록·소셜 식별자 등 대상별 처리, 저장소와 DB 삭제, 실패 재시도·멱등성, 재가입 및 기존 데이터 이행·검증을 합의한다. 소셜 식별자 삭제와 재가입 중복 방지의 관계도 결정해야 한다. 3개월은 원문상 기간이며 구현 완료나 확정 정책을 뜻하지 않는다.

## 2026-12-17 추가 요청 (새 Figma 파일 방장 관리 시안)

BE main `8e07108`(변경 없음) 기준. 시안은 새 파일 `JPBJaIcnQtrlMqlf2LxXrr`. 전체 차이 목록은 [figma-gap.md](figma-gap.md).

### P1 · 인증 관리 "처리완료" 탭 (12/18 재확인: BE 없음, FE 보류)

[처리완료](https://www.figma.com/design/JPBJaIcnQtrlMqlf2LxXrr/?node-id=7084-28901) · [거절 완료 예시](https://www.figma.com/design/JPBJaIcnQtrlMqlf2LxXrr/?node-id=7255-36605)

`GET /challenges/{challengeId}/certifications/pending-judgments`는 판정 대기만 준다. 인증 피드(`GET .../certifications?date=`)는 다른 팀원의 APPROVED·AUTO_APPROVED만 주고 거절은 빠지며 날짜별이라 탭을 채울 수 없다.

12/18 재확인(BE main `abc492e`): 피드 쿼리(`JdbcCertificationFeedStore`)는 다른 팀원 인증을 `status IN ('APPROVED','AUTO_APPROVED')`로만 고르고, 상세(`ReadCertificationFeedService.readDetail`)도 다른 팀원 것은 승인만 연다. 운영진 검수 API(`CertificationReviewView`)는 ADMIN 전용이다. 그래서 FE 필터링으로는 "승인 완료"만 날짜별로 모을 수 있고 "거절 완료"는 받을 길이 없다. 거절이 빠진 탭은 방장에게 거절한 인증이 사라진 것처럼 보이므로 **FE는 탭을 보류**한다(오너·코디네이터 결정).

요청: 내가 판정할 수 있는 범위(방장은 본인 제외 전원, 부방장은 방장)에서 **승인·거절을 모두 포함한, 판정이 끝난 인증 목록**(예: `GET .../certifications/judged`, 신규 제안). 항목은 `PendingJudgment`와 같은 필드 + `status`(APPROVED·REJECTED·AUTO_APPROVED), `judgedAt`, 거절이면 `rejectReason`. 정렬·페이지(커서)·보관 기간(진행 중 챌린지 전체인지 최근 N일인지)과 탭 숫자(전체 건수)를 함께 정한다.

완료 조건: 승인·거절 직후 처리완료 탭에 같은 항목이 배지와 함께 보이고 숫자가 맞는다. 판정 권한 밖 인증은 보이지 않는다.

### P2 · 인증 글(캡션) (12/18 재확인: BE 없음)

[인증 카드](https://www.figma.com/design/JPBJaIcnQtrlMqlf2LxXrr/?node-id=7255-36950) · [상세 인증 탭(작업중)](https://www.figma.com/design/JPBJaIcnQtrlMqlf2LxXrr/?node-id=4127-29595)

시안 인증 카드에 사진 위 한 줄 글이 있다. 12/18 BE main `abc492e` 기준으로 DB에는 `certification.content`('인증 메시지') 컬럼이 있지만, 제출(`POST .../certifications` multipart `image`+`certDate`, #129의 JSON `SubmitUploadedCertificationRequest{certDate,imageKey}`) 어디에서도 받지 않고 응답에도 없다.

요청(오너 의견대로 피드 기준): `GET /challenges/{challengeId}/certifications`의 `CertificationFeed.Item`에 인증 글(예: `content`, nullable)을 추가하고, 같은 값을 제출 두 경로에서 받는다. 판정 대기(`PendingJudgment`)·상세(`CertificationDetail`)·위 처리완료 목록에도 같은 필드명으로 넣어 달라. 길이·필수 여부와 제출 화면 입력 칸은 디자이너 확인이 필요하다.

### P3 · 참여 신청 처리 시각 (12/18 재확인: BE 없음)

[처리 완료](https://www.figma.com/design/JPBJaIcnQtrlMqlf2LxXrr/?node-id=7084-29231)

`GET /challenges/{challengeId}/participation-requests?status=ACTIVE|REJECTED` 항목(`ApplicationView{participationId,status,message,appliedAt,applicant}`)에 승인·거절 시각(`decidedAt`)이 없어 처리 완료 탭을 처리 순으로 정렬하지 못하고 신청 시각으로 정렬한다. 거절 사유(P1 참여 신청 거절 사유)가 생기면 같은 항목에 `rejectReason`도 넣어 달라.

### 참고 · 포인트 거래 (12/18 재확인: BE 없음, 요청 유지)

시안 포인트 내역의 "출석 보상", "챌린지 인증 실패(-5,000P)" 거래 유형은 서버에 없다(`PointGrantReason`은 SIGNUP_GIFT·AD_REWARD, 인증 실패 차감 없음). 기획상 생길 예정인지 확인만 필요하다. `SETTLE`은 FE에서 "챌린지 포인트 환급"으로 표시하도록 고쳤다(#341).

## 2026-12-18 재확인 (BE main `abc492e`, 오너 의견 반영)

BE main [`abc492e`](https://github.com/JECT-Study/Morak-5th-Server/commit/abc492e) 코드를 다시 읽었다. 12/15 `8e07108` 이후 바뀐 것은 #129 사진 직접 업로드(`POST .../upload-url`, JSON 제출)뿐이라 아래 응답 계약은 그대로다. 운영 서버·DB는 조회하지 않았다.

| #   | 항목                                          | BE 코드 경로                                                                                                                                         | 결론                                                                                                                                                                       |
| --- | --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | 인증 관리 처리완료 탭 (`7084:28901`)          | `CertificationController.feed`·`detail`, `ReadCertificationFeedService`, `JdbcCertificationFeedStore`(승인만), `CertificationReviewView`(ADMIN 전용) | **없음.** 다른 팀원 거절 인증은 어떤 방장 API로도 안 온다. FE 부분 구현(승인만)은 오해 소지로 보류. 위 P1 처리완료 요청(승인·거절 모두) 유지                               |
| 2   | 인증 글                                       | `CertificationFeed.Item`, `SubmitUploadedCertificationRequest`, DB `certification.content`                                                           | **없음.** 컬럼만 있고 API 미노출. 위 P2를 `GET /challenges/{challengeId}/certifications` 기준으로 정리                                                                     |
| 3   | 참여 신청 거절 사유 (`7084:28765`, 50자)      | `ParticipationController.reject` — 본문 없음, Swagger 설명 "거절 사유는 제공하지 않습니다"                                                           | **없음.** 시트 미연결, 위 P1 참여 신청 거절 사유 유지                                                                                                                      |
| 4   | 참여 신청 처리 시각 (`7084:29231`)            | `ParticipationRequestController.list`, `ApplicationView`, `JdbcParticipationQuery`(신청 시각 순)                                                     | **없음.** `appliedAt`뿐. DB `joined_at`은 응답에 없다. 위 P3 유지                                                                                                          |
| 5   | 포인트 출석 보상·인증 실패                    | `PointTransactionType`(GRANT·DEPOSIT·REFUND·SETTLE), `PointGrantReason`(SIGNUP_GIFT·AD_REWARD)                                                       | **없음.** 요청 유지(확인만)                                                                                                                                                |
| 6   | 홈 카드 팀원 검수 중 (`5518:39332`)           | `MyChallengeItem.TodayTeamCertifications`(`certifiedCount`, `targetCount`, 승인 `photos[{userId,thumbnailUrl,submittedAt}]`)                         | **없음.** 변경 없음. 위 P1 홈 카드 유지                                                                                                                                    |
| 7   | 초대 코드 형식 (`7057:27652`)                 | `InviteCodePolicy`(대문자+숫자 6자리)                                                                                                                | **결정 완료.** 서버 형식 유지, 숫자 키패드 미적용. FE 입력은 대문자 변환·일반 키보드·붙여넣기 추출을 이미 한다(`invite-code.ts`, 테스트 11개). 재조회만 요청               |
| 8   | 알림 "확인 필요" (`3440:37409`, `3860:41000`) | `NotificationController.list`(`before`, `limit`만)                                                                                                   | **서버 필터 없음, FE 구현됨.** 오너 결정대로 확인 필요 = 안 읽은 알림. FE main이 이미 클라이언트에서 거른다(`notification-list.tsx`). `read=false` 필터는 성능용 선택 요청 |
| 9   | 결과 정산 세부값·메달 (`3533:17945`)          | `ChallengeResultController`, `ChallengeResultView.Mine`(TODO D-28), 포인트·장작 내역은 `challengeTitle`만 있고 `challengeId` 없음                    | **없음.** 내역을 제목으로 맞추는 건 동명 챌린지에서 틀릴 수 있어 쓰지 않는다. 위 P1 결과·정산 유지. 대안으로 내역 항목에 `challengeId` 추가도 가능                         |
