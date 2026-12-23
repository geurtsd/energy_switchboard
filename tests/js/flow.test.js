import assert from "node:assert/strict";
import { test } from "node:test";

import {
  DOTS_PER_FLOW,
  FASTEST_DOT_SECONDS,
  MINIMUM_VISIBLE_POWER_WATTS,
  SLOWEST_DOT_SECONDS,
  THICKEST_LINE_PIXELS,
  THINNEST_LINE_PIXELS,
} from "../../custom_components/energy_switchboard/www/card-constants.js";
import {
  dotStartOffsetsSeconds,
  dotTravelSeconds,
  findFlowForEdge,
  isFlowVisible,
  lineWidthPixels,
} from "../../custom_components/energy_switchboard/www/flow.js";

const EDGE = { fromId: "pv1", toId: "main_house" };

test("tiny power is not visible, power at the threshold is", () => {
  assert.equal(isFlowVisible(MINIMUM_VISIBLE_POWER_WATTS - 1), false);
  assert.equal(isFlowVisible(MINIMUM_VISIBLE_POWER_WATTS), true);
});

function assertAlmostEqual(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`);
}

test("dots get faster as power rises, and stay within the limits", () => {
  assertAlmostEqual(dotTravelSeconds(MINIMUM_VISIBLE_POWER_WATTS), SLOWEST_DOT_SECONDS);
  assertAlmostEqual(dotTravelSeconds(1_000_000), FASTEST_DOT_SECONDS);
  assert.ok(dotTravelSeconds(500) > dotTravelSeconds(2000));
});

test("lines get thicker as power rises, and stay within the limits", () => {
  assertAlmostEqual(lineWidthPixels(MINIMUM_VISIBLE_POWER_WATTS), THINNEST_LINE_PIXELS);
  assertAlmostEqual(lineWidthPixels(1_000_000), THICKEST_LINE_PIXELS);
  assert.ok(lineWidthPixels(500) < lineWidthPixels(2000));
});

test("dots on one line start evenly spread out", () => {
  const offsets = dotStartOffsetsSeconds(6);
  assert.equal(offsets.length, DOTS_PER_FLOW);
  assert.equal(offsets[0], 0);
  assert.ok(offsets.every((offset, index) => index === 0 || offset < offsets[index - 1]));
});

test("a line without any reported flow has no flow", () => {
  assert.equal(findFlowForEdge(EDGE, [{ fromId: "a", toId: "b", powerWatts: 100 }]), null);
});

test("a flow in the drawn direction is forward", () => {
  const flow = findFlowForEdge(EDGE, [{ fromId: "pv1", toId: "main_house", powerWatts: 1500, originId: "pv1" }]);
  assert.deepEqual(flow, { powerWatts: 1500, isReversed: false, isEstimated: false, originId: "pv1" });
});

test("a flow against the drawn direction is reversed", () => {
  const flow = findFlowForEdge(EDGE, [{ fromId: "main_house", toId: "pv1", powerWatts: 800 }]);
  assert.equal(flow.isReversed, true);
  assert.equal(flow.powerWatts, 800);
});

test("opposite flows on one line are added up", () => {
  const flow = findFlowForEdge(EDGE, [
    { fromId: "pv1", toId: "main_house", powerWatts: 1000 },
    { fromId: "main_house", toId: "pv1", powerWatts: 400, isEstimated: true },
  ]);
  assert.equal(flow.powerWatts, 600);
  assert.equal(flow.isReversed, false);
  assert.equal(flow.isEstimated, true);
});
