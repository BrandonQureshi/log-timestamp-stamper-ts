"use strict";

/**
 * A monotonic, collision-free timestamp stamper for log entries.
 *
 * Why this exists: two async operations that log at the same millisecond
 * produce identical timestamps, which makes log ordering ambiguous. This
 * stamper guarantees that every stamp it returns is strictly greater than
 * the previous one, even if the underlying clock has not advanced (or has
 * gone backwards).
 *
 * Design decision: `now` is injected as a function rather than read from
 * `Date.now()` directly. That keeps the class deterministic under test and
 * lets callers plug in a monotonic clock if their runtime offers one.
 */
export class TimestampStamper {
  /**
   * @param {() => number} now - Returns the current time in milliseconds.
   *   Must be a finite number. Called on every stamp.
   */
  constructor(now) {
    if (typeof now !== "function") {
      throw new TypeError("now must be a function returning a number");
    }
    this._now = now;
    this._last = -Infinity;
  }

  /**
   * Return a stamp strictly greater than every stamp previously returned.
   *
   * The stamp is `max(clock, last + 1)`. Using `last + 1` rather than
   * `last` matters: if the clock has not moved since the previous call, a
   * naive implementation would return the same value twice and break the
   * collision-free guarantee.
   *
   * @returns {number} A finite integer stamp in milliseconds.
   */
  stamp() {
    const clock = this._now();
    if (typeof clock !== "number" || !Number.isFinite(clock)) {
      throw new TypeError("clock returned a non-finite number");
    }
    const candidate = Math.max(Math.floor(clock), this._last + 1);
    this._last = candidate;
    return candidate;
  }

  /**
   * The most recent stamp, or `null` if none has been issued yet. Useful
   * for diagnostics without disturbing the monotonic sequence.
   *
   * @returns {number | null}
   */
  peek() {
    return this._last === -Infinity ? null : this._last;
  }
}

/**
 * Convenience factory for the common case: a stamper backed by the real
 * wall clock. Kept separate from the class so tests can construct a
 * deterministic stamper without touching `Date.now`.
 *
 * @returns {TimestampStamper}
 */
export function createStamper() {
  return new TimestampStamper(() => Date.now());
}
