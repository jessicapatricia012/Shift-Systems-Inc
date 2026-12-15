# Open Shift Offer Queue

An Angular app that calculates and displays an offer order for an open shift.

## Install and run

The Angular dependencies require Node.js `^22.22.3`, `^24.15.0`, or `>=26.0.0`
and npm. The app has been built with Node.js 26.15.0 and npm 11.21.3.
From the repository root:

```powershell
cd offer-queue
npm ci
npm start
```

Open the URL printed by the development server. To make a production build, run
`npm run build` from `offer-queue`.

## Tests

After installation, run the entire suite once from `offer-queue` with:

```powershell
npm test -- --watch=false
```

## Fixture output

The supplied fixture produces this result:

```json
{
  "shiftId": "S-100",
  "shiftHours": 9,
  "eligible": [
    { "rank": 1, "employeeId": "E5", "weeklyHoursAfter": 25, "overtime": false },
    { "rank": 2, "employeeId": "E2", "weeklyHoursAfter": 33, "overtime": false },
    { "rank": 3, "employeeId": "E7", "weeklyHoursAfter": 25, "overtime": false },
    { "rank": 4, "employeeId": "E1", "weeklyHoursAfter": 41, "overtime": true }
  ],
  "ineligible": [
    { "employeeId": "E3", "reasons": ["INSUFFICIENT_REST"] },
    { "employeeId": "E4", "reasons": ["NOT_QUALIFIED", "UNAVAILABLE"] },
    { "employeeId": "E6", "reasons": ["OVER_MAX_HOURS"] },
    { "employeeId": "E8", "reasons": ["OVERLAP"] }
  ]
}
```

## Decisions and assumptions

- Use Luxon to parse times in the fixture's timezone and calculate elapsed
  hours across daylight-saving changes.
- For an open shift that crosses into the next week, `shiftHours` reports its
  full elapsed length. `weeklyHoursAfter` and the maximum-hours check include
  only the portion inside the Monday-to-Monday week containing its start.
- A `null` result from clipping an interval to the week means it contributes
  zero hours.
