/**
 * Turns a view model and its layout into SVG text.
 * Pure function: no browser needed, so it can be tested with plain Node.
 */

import {
  CIRCLE_RADIUS_PIXELS,
  IDLE_LINE_PIXELS,
  NEUTRAL_COLOUR,
  NODE_KINDS,
  SOURCE_COLOUR_PALETTE,
} from "./card-constants.js";
import { dotStartOffsetsSeconds, dotTravelSeconds, findFlowForEdge, isFlowVisible, lineWidthPixels } from "./flow.js";
import { routeToPathData } from "./layout.js";
import { escapeMarkup, formatPower, shortenName } from "./text-format.js";
import { getClosedConnections } from "./view-model.js";

const DOT_RADIUS_PIXELS = 3.5;
const LABEL_GAP_PIXELS = 18; // distance between a circle and the name written under it
const SECOND_LINE_GAP_PIXELS = 16; // distance between two lines of text inside a node

const STYLE_SHEET = `
  .edge { fill: none; stroke-linecap: round; }
  .edge--idle { stroke: var(--divider-color, #8a8a8a); opacity: 0.55; }
  .edge--open { stroke: var(--divider-color, #8a8a8a); stroke-dasharray: 4 7; opacity: 0.45; }
  .edge--estimated { stroke-dasharray: 9 6; }
  .dot { stroke: none; }
  .node-circle { fill: var(--card-background-color, #ffffff); stroke-width: 3; }
  .node-name { fill: var(--secondary-text-color, #727272); font-size: 12px; text-anchor: middle; }
  .node-value { fill: var(--primary-text-color, #212121); font-size: 14px; font-weight: 600; text-anchor: middle; }
  .node-detail { fill: var(--secondary-text-color, #727272); font-size: 11px; text-anchor: middle; }
  .segment-bar { fill: var(--secondary-background-color, #f2f2f2); stroke: var(--primary-text-color, #212121); stroke-width: 1.5; }
  .segment-bar--off { opacity: 0.45; stroke-dasharray: 5 4; }
  .switch-box { fill: var(--card-background-color, #ffffff); stroke: var(--primary-text-color, #212121); stroke-width: 1.5; }
  .switch-glyph { stroke: var(--primary-text-color, #212121); stroke-width: 2.5; stroke-linecap: round; fill: none; }
  text { font-family: var(--paper-font-body1_-_font-family, Roboto, sans-serif); }
`;

export function renderDiagramSvg(viewModel, layout) {
  const colourBySourceId = assignSourceColours(viewModel.sources);
  const sourceById = new Map(viewModel.sources.map((source) => [source.id, source]));
  const switchById = new Map(viewModel.switches.map((switchModel) => [switchModel.id, switchModel]));
  const segmentById = new Map(viewModel.segments.map((segment) => [segment.id, segment]));
  const consumerById = new Map(viewModel.consumers.map((consumer) => [consumer.id, consumer]));

  const edgeMarkup = layout.edges.map((edge) => drawEdge(edge, viewModel, switchById, colourBySourceId));
  const nodeMarkup = Object.values(layout.nodes).map((node) => {
    switch (node.kind) {
      case NODE_KINDS.SOURCE:
        return drawSource(node, sourceById.get(node.id), colourBySourceId.get(node.id));
      case NODE_KINDS.SEGMENT:
        return drawSegment(node, segmentById.get(node.id));
      case NODE_KINDS.SWITCH:
        return drawSwitch(node, switchById.get(node.id));
      default:
        return drawConsumer(node, consumerById.get(node.id));
    }
  });

  return [
    `<svg viewBox="0 0 ${layout.widthPixels} ${layout.heightPixels}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Energy Switchboard diagram">`,
    `<style>${STYLE_SHEET}</style>`,
    ...edgeMarkup,
    ...nodeMarkup,
    "</svg>",
  ].join("\n");
}

/** A colour given for the source wins. Otherwise the palette is used in the order of the sources. */
function assignSourceColours(sources) {
  return new Map(
    sources.map((source, index) => [
      source.id,
      source.colour ?? SOURCE_COLOUR_PALETTE[index % SOURCE_COLOUR_PALETTE.length],
    ]),
  );
}

// ---- Lines ----

function drawEdge(edge, viewModel, switchById, colourBySourceId) {
  const flow = findFlowForEdge(edge, viewModel.flows);
  const isFlowing = flow !== null && isFlowVisible(flow.powerWatts);
  const isOpen = isEdgeOpen(edge, switchById);
  const forwardPath = routeToPathData(edge.points);

  const classNames = ["edge"];
  const attributes = [`data-edge-id="${escapeMarkup(edge.id)}"`];
  let style = "";

  if (isFlowing) {
    const colour = colourBySourceId.get(flow.originId) ?? NEUTRAL_COLOUR;
    style = `stroke:${escapeMarkup(colour)};stroke-width:${lineWidthPixels(flow.powerWatts).toFixed(1)}`;
    classNames.push("edge--flowing");
    if (flow.isEstimated) {
      classNames.push("edge--estimated");
    }
    attributes.push(`data-flow-direction="${flow.isReversed ? "reversed" : "forward"}"`);
  } else if (isOpen) {
    classNames.push("edge--open");
    style = `stroke-width:${IDLE_LINE_PIXELS}`;
  } else {
    classNames.push("edge--idle");
    style = `stroke-width:${IDLE_LINE_PIXELS}`;
  }

  const lineMarkup = `<path class="${classNames.join(" ")}" ${attributes.join(" ")} style="${style}" d="${forwardPath}"/>`;
  if (!isFlowing) {
    return lineMarkup;
  }
  const colour = colourBySourceId.get(flow.originId) ?? NEUTRAL_COLOUR;
  const dotPath = routeToPathData(edge.points, flow.isReversed);
  return `${lineMarkup}\n${drawDots(dotPath, flow.powerWatts, colour)}`;
}

function drawDots(pathData, powerWatts, colour) {
  const travelSeconds = dotTravelSeconds(powerWatts);
  return dotStartOffsetsSeconds(travelSeconds)
    .map(
      (startOffsetSeconds) =>
        `<circle class="dot" r="${DOT_RADIUS_PIXELS}" style="fill:${escapeMarkup(colour)}">` +
        `<animateMotion dur="${travelSeconds.toFixed(2)}s" begin="${startOffsetSeconds.toFixed(2)}s" repeatCount="indefinite" path="${pathData}"/></circle>`,
    )
    .join("\n");
}

/** A line to a switch is "open" when that port takes part in none of the switch's closed connections. */
function isEdgeOpen(edge, switchById) {
  const switchModel = switchById.get(edge.fromId) ?? switchById.get(edge.toId);
  if (!switchModel) {
    return false;
  }
  const segmentId = switchModel.id === edge.fromId ? edge.toId : edge.fromId;
  return !getClosedConnections(switchModel).some((pair) => pair.includes(segmentId));
}

// ---- Nodes ----

function drawSource(node, source, colour) {
  const detailLine =
    source.chargeLevelPercent === null
      ? ""
      : `<text class="node-detail" x="${node.x}" y="${node.y + SECOND_LINE_GAP_PIXELS + 2}">${Math.round(source.chargeLevelPercent)} %</text>`;
  const valueY = source.chargeLevelPercent === null ? node.y + 5 : node.y - 2;
  return [
    `<g data-node-id="${escapeMarkup(node.id)}" data-node-kind="source">`,
    `<circle class="node-circle" cx="${node.x}" cy="${node.y}" r="${CIRCLE_RADIUS_PIXELS}" style="stroke:${escapeMarkup(colour)}"/>`,
    `<text class="node-value" x="${node.x}" y="${valueY}">${formatPower(source.powerWatts)}</text>`,
    detailLine,
    nameLabel(node, source.name),
    "</g>",
  ].join("\n");
}

function drawConsumer(node, consumer) {
  return [
    `<g data-node-id="${escapeMarkup(node.id)}" data-node-kind="consumer">`,
    `<circle class="node-circle" cx="${node.x}" cy="${node.y}" r="${CIRCLE_RADIUS_PIXELS}" style="stroke:${NEUTRAL_COLOUR}"/>`,
    `<text class="node-value" x="${node.x}" y="${node.y + 5}">${formatPower(consumer.powerWatts)}</text>`,
    nameLabel(node, consumer.name),
    "</g>",
  ].join("\n");
}

function drawSegment(node, segment) {
  const barClasses = segment.isEnergised ? "segment-bar" : "segment-bar segment-bar--off";
  return [
    `<g data-node-id="${escapeMarkup(node.id)}" data-node-kind="segment">`,
    `<rect class="${barClasses}" x="${node.x - node.width / 2}" y="${node.y - node.height / 2}" width="${node.width}" height="${node.height}" rx="8"/>`,
    `<text class="node-value" x="${node.x}" y="${node.y + 5}">${escapeMarkup(shortenName(segment.name))}</text>`,
    "</g>",
  ].join("\n");
}

function drawSwitch(node, switchModel) {
  const isAnyConnectionClosed = getClosedConnections(switchModel).length > 0;
  const stateText = switchModel.state === null ? "unknown" : switchModel.state;
  const half = node.width / 2;
  const glyphMarkup = isAnyConnectionClosed
    ? `<path class="switch-glyph" d="M ${node.x - half + 8} ${node.y} L ${node.x + half - 8} ${node.y}"/>`
    : `<path class="switch-glyph" d="M ${node.x - half + 8} ${node.y} L ${node.x - 4} ${node.y} M ${node.x + 4} ${node.y - 6} L ${node.x + half - 8} ${node.y}"/>`;
  return [
    `<g data-node-id="${escapeMarkup(node.id)}" data-node-kind="switch" data-switch-state="${escapeMarkup(stateText)}">`,
    `<rect class="switch-box" x="${node.x - half}" y="${node.y - half}" width="${node.width}" height="${node.height}" rx="8"/>`,
    glyphMarkup,
    `<text class="node-name" x="${node.x}" y="${node.y + half + 14}">${escapeMarkup(shortenName(switchModel.name))}</text>`,
    `<text class="node-detail" x="${node.x}" y="${node.y + half + 28}">${escapeMarkup(stateText)}</text>`,
    "</g>",
  ].join("\n");
}

function nameLabel(node, name) {
  return `<text class="node-name" x="${node.x}" y="${node.y + CIRCLE_RADIUS_PIXELS + LABEL_GAP_PIXELS}">${escapeMarkup(shortenName(name))}</text>`;
}
