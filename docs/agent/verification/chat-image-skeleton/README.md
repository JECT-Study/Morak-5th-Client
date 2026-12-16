# 채팅 이미지 스켈레톤·캐시 검증

375px(배율 2), Playwright 1.49 WebKit·Chromium. API·STOMP는 모의 응답, 이미지는 로컬 HTTP 서버가 응답을 붙잡아 두는 방식으로 느린 네트워크를 만들었다. 이미지 응답 헤더는 Supabase 기본값과 같은 `cache-control: max-age=3600`이다(BE 업로드가 cacheControl을 따로 주지 않음).

| 파일                                  | 상태                                                                                   |
| ------------------------------------- | -------------------------------------------------------------------------------------- |
| `webkit-1-chat-loading.png`           | 채팅방 아바타 로딩 중: 같은 36px 둥근 사각형 스켈레톤. 사진 없는 팀원은 바로 모락이    |
| `webkit-2-chat-loaded-and-failed.png` | 로드 완료는 사진, 404 실패는 모락이 기본 이미지("?" 없음)                              |
| `webkit-3-story-loading.png`          | 인증 스토리 사진 로딩 중: 사진 칸 전체 스켈레톤(대체 문구·깨진 아이콘 없음)            |
| `webkit-4-story-loaded.png`           | 사진 로드 완료(칸 크기 그대로, object-contain)                                         |
| `webkit-5-story-failed.png`           | 사진 404: 기존 실패 안내와 다시 시도, 프로필은 모락이                                  |
| `webkit-6-story-reopen-cached.png`    | 스토리를 닫고 다시 열기(서명 토큰 t1→t2, 이미지 서버는 막아 둔 상태): 사진이 바로 보임 |
| `chromium-*.png`                      | 같은 장면 Chromium(1·2·3·5)                                                            |

Chromium의 다시 열기 장면은 Playwright가 `page.route`(API 모의)를 쓰면 HTTP 캐시를 꺼서 재현할 수 없다. 대신 라우팅 없이 Chromium 캐시만 확인했다.

```
첫 로드 token=1: loaded
네트워크 막고 같은 주소 token=1: loaded   ← 요청 없이 캐시에서 바로
네트워크 막고 새 토큰 token=2: pending    ← 토큰이 바뀌면 다시 받아야 함
server hits: [ '/a.png?token=1', '/a.png?token=2' ]
```

그래서 앞서 불러온 주소를 경로 기준으로 기억했다가 다시 쓰면(`shared/lib/image-cache.ts`) 두 엔진 모두 캐시에서 바로 보인다. 기억한 주소가 만료돼 실패하면 새 주소로 한 번 더 받는다.
