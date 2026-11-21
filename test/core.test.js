"use strict";

import test from "node:test";
import assert from "node:assert/strict";
import { TimestampStamper, createStamper } from "../src/index.js";

/**
 * A fake clock whose value the test controls explicitly. Deterministic by
 * construction: no wall-clock reads, no sleeps.
 */
function fakeClock(start) {
  let t = start;
  return {
    now: () => t,
    set: (v) => {
      t = v;
    },
    advance: (d) => {
      t += d;
    },
  };
}

test("rejects a non-function clock", () => {
  assert.throws(() => new TimestampStamper(null), TypeError);
  assert.throws(() => new TimestampStamper(123), TypeError);
});

test("returns the clock value when the clock has advanced", () => {
  const clock = fakeClock(1000);
  const stamper = new TimestampStamper(clock.now);
  assert.equal(stamper.stamp(), 1000);
  clock.advance(5);
  assert.equal(stamper.stamp(), 1005);
});

test("strictly increases when the clock is frozen", () => {
  const clock = fakeClock(42);
  const stamper = new TimestampStamper(clock.now);
  const a = stamper.stamp();
  const b = stamper.stamp();
  const c = stamper.stamp();
  assert.equal(a, 42);
  assert.equal(b, 43);
  assert.equal(c, 44);
  assert.ok(b > a);
  assert.ok(c > b);
});

test("does not go backwards when the clock does", () => {
  const clock = fakeClock(1000);
  const stamper = new TimestampStamper(clock.now);
  assert.equal(stamper.stamp(), 1000);
  clock.set(500);
  assert.equal(stamper.stamp(), 1001);
  clock.set(0);
  assert.equal(stamper.stamp(), 1002);
});

test("floors fractional clock readings", () => {
  const clock = fakeClock(10.9);
  const stamper = new TimestampStamper(clock.now);
  assert.equal(stamper.stamp(), 10);
  clock.set(11.1);
  assert.equal(stamper.stamp(), 11);
});

test("peek is null before any stamp and mirrors the last stamp after", () => {
  const clock = fakeClock(7);
  const stamper = new TimestampStamper(clock.now);
  assert.equal(stamper.peek(), null);
  const s = stamper.stamp();
  assert.equal(stamper.peek(), s);
  clock.advance(3);
  const t = stamper.stamp();
  assert.equal(stamper.peek(), t);
  assert.ok(t > s);
});

test("throws when the clock returns a non-finite number", () => {
  const stamper = new TimestampStamper(() => NaN);
  assert.throws(() => stamper.stamp(), TypeError);
  const inf = new TimestampStamper(() => Infinity);
  assert.throws(() => inf.stamp(), TypeError);
});

test("createStamper returns a working stamper backed by the real clock", () => {
  const stamper = createStamper();
  assert.ok(stamper instanceof TimestampStamper);
  const a = stamper.stamp();
  const b = stamper.stamp();
  assert.equal(typeof a, "number");
  assert.equal(typeof b, "number");
  assert.ok(Number.isFinite(a));
  assert.ok(Number.isFinite(b));
  assert.ok(b > a);
});

test("independent stampers do not share state", () => {
  const clock = fakeClock(100);
  const a = new TimestampStamper(clock.now);
  const b = new TimestampStamper(clock.now);
  assert.equal(a.stamp(), 100);
  assert.equal(b.stamp(), 100);
  assert.equal(a.stamp(), 101);
  assert.equal(b.stamp(), 101);
});
