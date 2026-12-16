/**
 * 한 번 불러온 이미지 주소를 경로 기준으로 기억한다.
 * 인증·대표 사진은 Supabase 서명 URL이라 조회할 때마다 `?token=`이 바뀌어 브라우저 캐시를 못 쓴다.
 * 같은 경로의 사진을 다시 열면 앞서 불러온 주소를 먼저 써서, 문서가 이미 가진 이미지로 바로 보여 준다.
 * (토큰이 만료돼 실패하면 새 주소로 다시 시도한다.)
 */
const MAX_ENTRIES = 300;
const loaded = new Map<string, string>();

/** 쿼리(서명 토큰)를 뺀 주소. 같은 파일이면 같은 값이다. */
export function imageCacheKey(url: string) {
  const query = url.search(/[?#]/);
  return query === -1 ? url : url.slice(0, query);
}

/** 같은 파일을 앞서 불러온 주소가 있으면 그 주소, 없으면 받은 주소 */
export function cachedImageUrl(url: string) {
  return loaded.get(imageCacheKey(url)) ?? url;
}

export function rememberImage(url: string) {
  const key = imageCacheKey(url);
  loaded.delete(key);
  loaded.set(key, url);
  if (loaded.size > MAX_ENTRIES) loaded.delete(loaded.keys().next().value!);
}

export function forgetImage(url: string) {
  const key = imageCacheKey(url);
  if (loaded.get(key) === url) loaded.delete(key);
}
