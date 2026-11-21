"use strict";

/**
 * Public entry point for log-timestamp-stamper-ts.
 *
 * The library exposes two things: a `TimestampStamper` class that hands out
 * monotonic, collision-free stamps, and a `createStamper` factory that wires
 * up the common case with a real clock.
 */

export { TimestampStamper, createStamper } from "./core.js";
