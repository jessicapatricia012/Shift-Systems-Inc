# Part 2: Offer acceptance audit

## 1. An employee can accept someone else's offer

> `$offer = Offer::where('id', $offerId)->firstOrFail();`
>
> `$employee = Auth::employee();`

The offer is selected by ID, but the employee is never checked against its
recipient. For example, employee A submits employee B's offer ID and the
controller assigns B's offered shift to A.

**Fix:** Check ownership before changing the shift or offer:

```php
abort_unless(
    $employee && (string) $offer->employee_id === (string) $employee->id,
    403
);
```

**Catch it:** Add an authorization test where A submits B's offer ID. Assert
the request is rejected and neither the shift nor the offer changes.

## 2. Two employees can claim the same shift

Assumption: an offer can be sent to more than one employee at the same time

> `if ($shift->assigned_employee_id !== null) {`
>
> `$shift->assigned_employee_id = $employee->id;`

Employee A and employee B can accept separate offers for the same shift at
nearly the same time. Both transactions can read an unassigned shift before
either writes. Both may then mark their offers accepted, while the last
assignment wins. A transaction alone does not lock the row on this read.

**Fix:** Inside the transaction, lock and reload the offer and shift before
checking or changing their state:

```php
$offer = Offer::whereKey($offerId)->lockForUpdate()->firstOrFail();
$shift = Shift::whereKey($offer->shift_id)->lockForUpdate()->firstOrFail();

if ($shift->assigned_employee_id !== null) {
    return response()->json(['error' => 'Shift already filled'], 409);
}
```

If the shift was deleted and the offer still references it, `Shift::find(...)` returns `null` and the original code fails with a 500; `firstOrFail()` returns a 404 instead.

Keep the locks until both the assignment and offer update commit. Other paths
that assign shifts must use the same locking protocol, in a consistent order.

**Catch it:** Run two concurrent accept requests for different offers on the
same shift using separate connections to the production database engine.
Assert that only one succeeds, exactly one offer is accepted, and the shift is
assigned to that offer's employee.

## 3. Request data can change unrelated shift fields

> `$shift->update($request->all());`

Accepting an offer does not require the employee to edit the shift. If the
model allows a field such as `start` to be mass assigned, employee A can send
that field in the request and alter the shift while accepting it. Whether a
particular field can be changed depends on the model's mass-assignment settings,
which are not shown.

**Fix:** Do not apply request fields to the shift:

```php
$shift->assigned_employee_id = $employee->id;
$shift->save();
```

**Catch it:** Submit an accept request with a modified shift start time and
assert that acceptance does not change it. Include sensitive fields in an API
review checklist.

## 4. An offer can be accepted in the wrong state

> `$offer->update(['status' => 'accepted']);`

There is no check of the offer's current status. For example, if an offer was
cancelled while its shift remained unassigned, its recipient could still accept
it. This scenario depends on the assumed offer lifecycle.

**Fix:** After locking the offer and before changing either record, require an
acceptable state:

```php
if ($offer->status !== 'pending') {
    return response()->json(['error' => 'Offer is not pending'], 409);
}
```

**Catch it:** Test a cancelled offer for an unassigned shift. Assert a conflict
response and verify that neither record changes.

## 5. A filled shift is reported as a successful HTTP response

> `return response()->json(['error' => 'Shift already filled'], 200);`

If employee A tries to accept a filled shift, a client that treats a 2xx
response as success can tell A the acceptance succeeded even though it failed.

**Fix:** Return a conflict status:

```php
return response()->json(['error' => 'Shift already filled'], 409);
```

**Catch it:** Test acceptance of an already assigned shift and assert HTTP 409,
the error response, and unchanged shift and offer records.

## Updated Code

```php
public function accept(Request $request, int $offerId)
{
    $employee = Auth::employee();

    return DB::transaction(function () use ($offerId, $employee) {
        $offer = Offer::whereKey($offerId)->lockForUpdate()->firstOrFail();

        abort_unless(
            $employee && (string) $offer->employee_id === (string) $employee->id,
            403
        );

        if ($offer->status !== 'pending') {
            return response()->json(['error' => 'Offer is not pending'], 409);
        }

        $shift = Shift::whereKey($offer->shift_id)->lockForUpdate()->firstOrFail();
        if ($shift->assigned_employee_id !== null) {
            return response()->json(['error' => 'Shift already filled'], 409);
        }

        $shift->assigned_employee_id = $employee->id;
        $shift->save();
        $offer->status = 'accepted';
        $offer->save();

        return response()->json(['shift' => $shift], 200);
    });
}
```
