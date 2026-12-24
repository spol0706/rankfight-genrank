# 배터리 1%의 배신 — 오늘 기온으로 계산하는 겨울 외출 방전 시계
겨울 외출 전에 잔량과 귀가 시간을 입력합니다.
Open-Meteo의 시간별 기온으로 저온과 상온의 방전을 비교합니다.
출처 GenRank.com의 최신 완료 측정 주차에서 실제 추천 후보를 찾습니다.
기기 조합 저장, 캘린더 알림과 세로 이미지 공유를 지원합니다.

## 실행
Node 22.23 이상에서 npm ci 후 .env.example을 .env.local로 복사해 GENRANK_API_KEY를 설정합니다. NEXT_PUBLIC_SITE_URL에 공개 주소를 설정하고 npm run dev로 시작합니다. npm test, npm run typecheck, npm run build 후 npm start로 실행합니다.

| API v2 또는 날씨 경로 | 용도 |
|---|---|
| /runs | 최신 완료 주차 |
| /categories?limit=1000 | 분야 탐색 |
| /categories/{key}/rankings?week={week}&limit=12 | 순위 |
| /entities/{id}/overview | 질문별 시행과 언급, 출처 |
| https://api.open-meteo.com/v1/forecast | 한국 시간 현재 기온 및 시간별 예보, 15분 캐시 |

## 가정
−25, −20, −10, −5, 0, 10, 20°C에서 각각 38, 45, 64, 74, 83, 94, 100%를 선형 보간합니다. 실내 20도와 야외 예보를 노출 비율로 평균합니다. 분당 소모량은 사용 배율 × 100 / (상온 분 × 건강도 비율 × 온도 계수)입니다. 자정 이후 마지막 온도를 유지합니다. API 장애 시 −2도 예시를 표시합니다. 기기별 실측치가 아니며 추천 순위는 배터리 성능을 뜻하지 않습니다. 전기차는 40km/h, 보조배터리는 충전당 7.5시간을 가정합니다.

## 제출 설명
겨울 외출 전 내 기기가 귀가까지 버틸지 계산합니다. GenRank.com API v2 추천 후보와 Open-Meteo 실시간 기온 API를 연결해 리튬이온 저온 방전 시뮬레이션을 실행합니다. 상온 대비 줄어든 시간과 예상 방전 시각을 확인하고 .ics 알림과 Canvas 공유 카드를 저장하세요. 출처: GenRank.com · 측정 주차는 화면에 표시되며 결과는 일반 보정식에 따른 추정치입니다.