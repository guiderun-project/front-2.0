# 마이페이지 러닝 잔디 API 개발 요청

2026-12-29 · BE 연동 전 · [프론트엔드 UI PR #219](https://github.com/guiderun-project/front-2.0/pull/219)

사용자가 최근 52주의 참여 빈도를 확인하고 특정 주에 출석한 모임을 다시 찾아볼 수 있도록 기존 API 두 개를 확장한다. 실제 출석을 참여 기준으로 확정했다. 아래 필드와 필터는 BE에 요청하는 계약안이다.

## 1. 공통 집계 기준

마이페이지 누적 횟수, 주별 잔디, 주별 모임 목록 모두 로그인한 사용자의 출석 기록을 기준으로 한다.

- 훈련과 대회 모두 출석이 확인된 시점부터 반영한다. 주최자도 본인의 출석 기록이 있어야 한다.
- 신청만 했거나 출석 미확인, 결석, 신청 취소, 모임 취소인 경우 제외한다.
- 같은 사용자가 같은 모임에 중복 기록돼도 한 번만 센다. 같은 날 다른 모임에 출석하면 각각 센다.
- 출석 처리일과 관계없이 모임 개최일을 기준으로 집계한다. 출석을 정정하면 해당 모임이 열린 주와 누적 횟수, 목록에 함께 반영한다.
- 날짜는 한국 시간(Asia/Seoul) 기준이다. 한 주는 월요일부터 일요일까지다.

## 2. 마이페이지 조회

`GET /user/mypage` 응답의 `participation`에 `weeklyActivities`를 추가한다. 기존 누적 필드도 1장의 기준으로 집계한다.

| 필드 | 타입 | 의미 |
| --- | --- | --- |
| `totalCount` | integer | 전체 기간 출석 횟수. 대회와 훈련 횟수의 합 |
| `competitionCount` | integer | 전체 기간 대회 출석 횟수 |
| `trainingCount` | integer | 전체 기간 훈련 출석 횟수 |
| `weeklyActivities` | array | 이번 주 포함 52개 항목. 오래된 주부터 오름차순 |
| `weeklyActivities[].weekStartDate` | string | 해당 주 월요일 날짜 YYYY-MM-DD |
| `weeklyActivities[].count` | integer 또는 null | 가입 전은 null, 가입한 주부터는 0 이상의 실제 출석 횟수 |

### 응답 예시

2026년 12월 29일 조회한 응답에서 다른 필드와 앞의 47주를 생략했다.

```json
{
  "participation": {
    "totalCount": 6,
    "competitionCount": 1,
    "trainingCount": 5,
    "weeklyActivities": [
      { "weekStartDate": "2026-11-30", "count": null },
      { "weekStartDate": "2026-12-07", "count": 0 },
      { "weekStartDate": "2026-12-14", "count": 2 },
      { "weekStartDate": "2026-12-21", "count": 3 },
      { "weekStartDate": "2026-12-28", "count": 1 }
    ]
  }
}
```

### 화면 처리

- 누적 출석이 0회면 첫 참여 안내와 모임 둘러보기 버튼을 표시한다. 오늘 가입한 사용자도 응답은 52개이며 앞 51개는 null, 이번 주는 0이다.
- 가입한 주부터 이번 주까지 총 13주라면 앞 39개는 null이고 나머지 13개는 정수다.
- 누적 출석이 있지만 최근 52주 출석이 없으면 잔디를 그대로 표시한다. 누적 값은 52주 합계보다 클 수 있다.
- FE가 13열 4행으로 배치한다. null은 선택할 수 없는 점, 0회는 빈 칸으로 표시한다. 1회, 2회, 3회 이상은 색상으로 구분한다. BE는 3회 이상도 실제 횟수를 반환한다.
- 0회인 주는 추가 요청 없이 미참여 안내를 표시한다. 1회 이상인 주는 아래 API로 조회한다.

## 3. 주별 모임 목록 조회

`GET /user/activity/events`에 선택 파라미터 세 개를 추가한다. 기존 `type`, `relation`, `page`와 응답 구조, 정렬, 페이지네이션은 유지한다.

| 파라미터 | 타입 | 동작 |
| --- | --- | --- |
| `startDate` | string | 개최일 하한 YYYY-MM-DD, 해당 날짜 포함 |
| `endDate` | string | 개최일 상한 YYYY-MM-DD, 해당 날짜 포함 |
| `attendedOnly` | boolean | 기본값 false. true이면 본인이 출석한 모임만 조회 |

날짜를 하나만 전달하면 해당 경계만 적용한다. 시작일이 종료일보다 늦으면 400 Bad Request를 반환한다. 새 파라미터를 생략하면 기존 활동 이력 조회 동작을 유지한다.

잔디에서는 선택한 월요일부터 일요일까지 조회한다. 출석한 주최자도 포함하도록 `relation`과 `type`을 생략한다. 페이지 번호는 0부터 시작한다.

```http
GET /user/activity/events?startDate=2026-12-14&endDate=2026-12-20&attendedOnly=true&page=0
```

```json
{
  "items": [
    {
      "id": 102,
      "name": "남산 주말 정기 훈련",
      "type": "TRAINING",
      "date": "2026-12-19",
      "dateText": "2026.12.19 Sat 09:00-11:00"
    },
    {
      "id": 101,
      "name": "여의도 평일 야간 훈련",
      "type": "TRAINING",
      "date": "2026-12-16",
      "dateText": "2026.12.16 Wed 19:30-21:00"
    }
  ],
  "pagination": {
    "page": 0,
    "size": 10,
    "totalCount": 2,
    "totalPages": 1,
    "hasNext": false
  }
}
```

## 4. 연동 검증 항목

- [ ] 같은 시점에 같은 주를 조회하면 정수인 `weeklyActivities[].count`와 출석 목록의 `pagination.totalCount`가 일치한다. 10건 초과 시에도 전체 건수로 비교한다.
- [ ] 일요일에 열린 모임의 출석을 다음 월요일에 처리해도 이전 주에 집계된다. 연도가 바뀌어도 주차가 끊기지 않는다.
- [ ] 가입 전, 가입 당일, 가입 후 첫 출석, 최근 52주간 출석이 없는 기존 사용자를 구분한다.
- [ ] 주최와 참여가 중복된 모임, 같은 날 열린 서로 다른 모임, 결석으로 정정된 모임에 공통 집계 기준을 적용한다.
- [ ] 기존 활동 이력 조회에 새 필터를 전달하지 않으면 기존 결과를 유지한다.
