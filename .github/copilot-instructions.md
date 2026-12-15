# Open Shift Offer Queue: Copilot instructions

## Structure
- Rules logic lives in `src/rules/` as pure functions. Import nothing from Angular. Never mutate inputs.
- Components only call the rules function and render its result. No business logic in templates.
- Use the project's existing test runner. Do not add another one.
- Never edit `fixture.json`. Put new test data in the test files.

## Time handling
- Parse every wall-clock string with Luxon in the fixture's `timezone`. Never use `new Date()` or `Date.parse` on them.
- "Hours" means real elapsed hours (Luxon diff), never end minus start on wall-clock numbers. The DST night is 25 hours.
- Intervals are half-open [start, end). A shift ending at 06:00 does not overlap one starting at 06:00.
- The week is Monday 00:00 to next Monday 00:00 local, from the open shift's start. It is not always 168 hours. Clip every shift to the week before summing hours.
- Do not round hours inside the logic. Round only when displaying.

## Eligibility and ranking
- Check all five rules for every employee and collect every reason that applies. Do not stop at the first.
- Reason order is always: NOT_QUALIFIED, UNAVAILABLE, OVERLAP, INSUFFICIENT_REST, OVER_MAX_HOURS.
- INSUFFICIENT_REST is only checked against shifts that do NOT overlap the open shift. Exactly `minRestHours` is allowed.
- UNAVAILABLE means no single availability window covers the whole shift. Never merge windows.
- Sort eligible by: no overtime first, earlier seniorityDate, fewer weekly hours before, id ascending. Each key only breaks ties in the one above. Sort ineligible by id.

## Tests
- Write the failing test before the implementation.
- One test per rule, plus boundary tests: exactly on the boundary passes, one minute past fails.
- When making changes, run the existing app tests and check for outdated expectations. Update tests only to reflect intended behavior. <!-- added after Copilot left an outdated test to fail -->
- When the spec is ambiguous, do not guess silently. State the assumption in a code comment and tell me.

## AI log
- After generating or changing code, append one line to `AI_LOG.md`: time, what you produced, any assumption made. Append only. Never edit or delete existing entries. Never write a verdict (kept/edited/discarded) or claim a bug was found. I add those myself.

## Structure
- Source in `src/rules/` (types, time, eligibility, ranking, offer-queue). One test file per module in `src/rules/tests/`, named `<module>.spec.ts`.
- Full-fixture tests go in `tests/offer-queue.integration.spec.ts`. Expected values are hand-derived, never copied from the code's output.