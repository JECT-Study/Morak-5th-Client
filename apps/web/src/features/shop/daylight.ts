/**
 * 서울의 해 뜨고 지는 시각으로 낮·밤을 정한다(NOAA 근사식). 1~2분 차이는 괜찮다.
 */
const LATITUDE = 37.5665;
const LONGITUDE = 126.978;
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const rad = (degrees: number) => (degrees * Math.PI) / 180;

/** 그 시각이 속한 KST 날짜의 해 뜸·해 짐(KST 0시부터 분). */
export function sunTimes(now: Date): { sunrise: number; sunset: number } {
  const kst = new Date(now.getTime() + KST_OFFSET_MS);
  const dayOfYear = Math.floor((kst.getTime() - Date.UTC(kst.getUTCFullYear(), 0, 1)) / DAY_MS) + 1;
  const g = ((2 * Math.PI) / 365) * (dayOfYear - 1);
  const equation =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(g) -
      0.032077 * Math.sin(g) -
      0.014615 * Math.cos(2 * g) -
      0.040849 * Math.sin(2 * g));
  const declination =
    0.006918 -
    0.399912 * Math.cos(g) +
    0.070257 * Math.sin(g) -
    0.006758 * Math.cos(2 * g) +
    0.000907 * Math.sin(2 * g) -
    0.002697 * Math.cos(3 * g) +
    0.00148 * Math.sin(3 * g);
  const hourAngle =
    (Math.acos(
      Math.cos(rad(90.833)) / (Math.cos(rad(LATITUDE)) * Math.cos(declination)) -
        Math.tan(rad(LATITUDE)) * Math.tan(declination),
    ) *
      180) /
    Math.PI;
  const noon = 720 - 4 * LONGITUDE - equation + 9 * 60;
  return { sunrise: noon - 4 * hourAngle, sunset: noon + 4 * hourAngle };
}

export function isDaytime(now: Date): boolean {
  const kst = new Date(now.getTime() + KST_OFFSET_MS);
  const minutes = kst.getUTCHours() * 60 + kst.getUTCMinutes();
  const { sunrise, sunset } = sunTimes(now);
  return minutes >= sunrise && minutes < sunset;
}
