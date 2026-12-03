# log-timestamp-stamper-ts

Provides monotonic, collision-free timestamps for log entries across concurrent async operations.

```js
import { createStamper } from "./src/index.js";

const stamper = createStamper();

// Two async operations logging in the same millisecond still get
// distinct, ordered stamps.
const a = stamper.stamp();
const b = stamper.stamp();
console.log(a < b); // true
```

## Why this exists

Log lines emitted from concurrent async work frequently land on the same
millisecond. Sorting by that timestamp is then ambiguous, and a clock that
jumps backwards (NTP correction, VM migration) can make later log entries
appear earlier than earlier ones. This library hands out stamps that are
always strictly greater than the previous stamp, regardless of what the
underlying clock does. The trade-off is that when the clock is frozen or
moves backwards, the returned stamps drift forward by one millisecond per
call, so they are ordered but no longer wall-clock accurate. For log
ordering that is the useful property; for human-readable wall time it is
not, so use a separate field if you need the latter.

## API

- `new TimestampStamper(now)` — `now` is a function returning the current
time in milliseconds. It is called on every `stamp()`, which keeps the
class deterministic in tests.
- `stamper.stamp()` — returns a finite integer stamp strictly greater than
every stamp previously returned. Throws `TypeError` if the clock returns a
non-finite number.
- `stamper.peek()` — returns the most recent stamp, or `null` if none has
been issued. Does not advance the sequence.
- `createStamper()` — convenience factory returning a `TimestampStamper`
backed by `Date.now()`.

## The awkward edge

If your clock jumps backwards by more than the number of stamps you have
issued, the stamper will keep returning values one greater than the last,
not values that follow the new clock. That is deliberate: the guarantee is
monotonic ordering, not wall-clock fidelity. If you need both, record the
raw clock alongside the stamp.

## Design notes

The window stores values eagerly rather than keeping running aggregates. Running
sums drift with floating point over long streams, and recomputing from a small
buffer is cheap enough that the drift is not worth the speed.

