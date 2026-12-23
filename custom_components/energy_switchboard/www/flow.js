/** Functions that decide how a flow of power looks: visible or not, how thick, how fast. */

import {
  DOTS_PER_FLOW,
  FASTEST_DOT_SECONDS,
  MINIMUM_VISIBLE_POWER_WATTS,
  POWER_FOR_FASTEST_DOTS_WATTS,
  POWER_FOR_THICKEST_LINE_WATTS,
  SLOWEST_DOT_SECONDS,
  THICKEST_LINE_PIXELS,
  THINNEST_LINE_PIXELS,
} from "./card-constants.js";

export function isFlowVisible(powerWatts) {
  return Math.abs(powerWatts) >= MINIMUM_VISIBLE_POWER_WATTS;
}

/**
 * Seconds one dot needs to cross a line. More power means faster dots.
 * The speed depends only on the power of this line, not on other lines,
 * so 100 W always looks the same.
 */
export function dotTravelSeconds(powerWatts) {
  const share = shareOfRange(Math.abs(powerWatts), MINIMUM_VISIBLE_POWER_WATTS, POWER_FOR_FASTEST_DOTS_WATTS);
  return SLOWEST_DOT_SECONDS - share * (SLOWEST_DOT_SECONDS - FASTEST_DOT_SECONDS);
}

/** Line width in pixels. More power means a thicker line. */
export function lineWidthPixels(powerWatts) {
  const share = shareOfRange(Math.abs(powerWatts), MINIMUM_VISIBLE_POWER_WATTS, POWER_FOR_THICKEST_LINE_WATTS);
  return THINNEST_LINE_PIXELS + share * (THICKEST_LINE_PIXELS - THINNEST_LINE_PIXELS);
}

/** Moments (in seconds, zero or negative) at which the dots of one line start, evenly spread. */
export function dotStartOffsetsSeconds(travelSeconds) {
  // Subtracting from 0 (instead of negating) avoids a "negative zero" for the first dot.
  return Array.from({ length: DOTS_PER_FLOW }, (_, dotNumber) => 0 - (dotNumber * travelSeconds) / DOTS_PER_FLOW);
}

/**
 * The flow on one drawn line. Flows are reported per direction, so they are added up:
 * 1000 W forward and 400 W backward is 600 W forward.
 * Returns null when nothing is reported for this line.
 */
export function findFlowForEdge(edge, flows) {
  let forwardPowerWatts = 0;
  let backwardPowerWatts = 0;
  let hasAnyFlow = false;
  let isEstimated = false;
  let originId = null;

  for (const flow of flows) {
    const isForward = flow.fromId === edge.fromId && flow.toId === edge.toId;
    const isBackward = flow.fromId === edge.toId && flow.toId === edge.fromId;
    if (!isForward && !isBackward) {
      continue;
    }
    hasAnyFlow = true;
    isEstimated = isEstimated || Boolean(flow.isEstimated);
    originId = originId ?? flow.originId;
    if (isForward) {
      forwardPowerWatts += flow.powerWatts;
    } else {
      backwardPowerWatts += flow.powerWatts;
    }
  }

  if (!hasAnyFlow) {
    return null;
  }
  const netPowerWatts = forwardPowerWatts - backwardPowerWatts;
  return {
    powerWatts: Math.abs(netPowerWatts),
    isReversed: netPowerWatts < 0,
    isEstimated,
    originId,
  };
}

function shareOfRange(value, rangeStart, rangeEnd) {
  const share = (value - rangeStart) / (rangeEnd - rangeStart);
  return Math.min(1, Math.max(0, share));
}
