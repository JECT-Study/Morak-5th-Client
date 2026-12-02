/**
 * react-native-appsflyer 7.0.x는 패키지의 타입스크립트 원본(index.ts)을 그대로 배포하고,
 * 그 안에서 Jest 실행 여부를 `typeof jest === "undefined"`로 확인한다. 이 앱에는 Jest 타입이 없어서
 * `tsc --noEmit`이 "Cannot find name 'jest'"로 실패하므로, 타입만 선언해 둔다(런타임 값은 만들지 않는다).
 * 패키지가 이 참조를 없애면 이 파일도 지운다.
 */
declare const jest: unknown;
