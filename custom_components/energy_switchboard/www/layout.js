/**
 * Automatic layout: works out where every element goes, from the topology alone.
 *
 * Rules, in plain language:
 *  - Power flows from left to right: sources, then segments, then switches, then more
 *    segments, and finally consumers.
 *  - A source sits directly left of its segment. A consumer sits directly right of its segment.
 *  - A switch sits between its input segments (left) and its output segment (right).
 *    With three or more ports, the port that appears in every connection is the output
 *    (for an ATS that is the protected side). Otherwise the deepest port is the output.
 *  - Inside a column, elements are ordered to keep lines from crossing.
 *  - A line that skips columns is routed through an empty slot in each column it passes,
 *    so it never runs through an element it does not connect.
 *  - Positions given by the user always win.
 */

import {
  CIRCLE_RADIUS_PIXELS,
  COLUMN_SPACING_PIXELS,
  DIAGRAM_MARGIN_PIXELS,
  NODE_KINDS,
  ROW_SPACING_PIXELS,
  SEGMENT_BAR_HEIGHT_PIXELS,
  SEGMENT_BAR_WIDTH_PIXELS,
  SWITCH_BOX_SIZE_PIXELS,
} from "./card-constants.js";

const ORDERING_PASSES = 4; // how many times the row order is improved

export function computeLayout(viewModel, manualPositions = {}) {
  const nodes = createNodes(viewModel);
  const connections = createConnections(viewModel);
  const nodeIds = Object.keys(nodes);
  if (nodeIds.length === 0) {
    const emptySizePixels = DIAGRAM_MARGIN_PIXELS * 2;
    return { nodes, edges: [], widthPixels: emptySizePixels, heightPixels: emptySizePixels };
  }

  const layerByNodeId = assignLayers(nodeIds, connections);
  moveSourcesNextToTheirSegment(viewModel, layerByNodeId);
  const columns = groupIntoColumns(nodeIds, layerByNodeId);
  const { routedConnections, waypointIdsByConnectionId, waypoints } = routeLongConnections(connections, columns);
  orderRowsWithinColumns(columns, routedConnections);

  const placeable = { ...nodes, ...waypoints };
  placeNodes(placeable, columns);
  applyManualPositions(nodes, manualPositions);

  const edges = connections.map((connection) =>
    createEdge(connection, waypointIdsByConnectionId.get(connection.id), placeable),
  );
  return { nodes, edges, ...measureDiagram(placeable) };
}

/**
 * Draws a smooth line through the given points, from left to right.
 * Every part leaves and arrives horizontally. `isReversed` makes the line run the other way.
 */
export function routeToPathData(points, isReversed = false) {
  const orderedPoints = isReversed ? [...points].reverse() : points;
  const [firstPoint, ...otherPoints] = orderedPoints;
  let pathData = `M ${firstPoint.x} ${firstPoint.y}`;
  let previousPoint = firstPoint;
  for (const point of otherPoints) {
    const middleX = (previousPoint.x + point.x) / 2;
    pathData += ` C ${middleX} ${previousPoint.y}, ${middleX} ${point.y}, ${point.x} ${point.y}`;
    previousPoint = point;
  }
  return pathData;
}

function createNodes(viewModel) {
  const nodes = {};
  const circleSize = CIRCLE_RADIUS_PIXELS * 2;
  const addNode = (element, kind, width, height) => {
    nodes[element.id] = { id: element.id, kind, name: element.name, width, height, x: 0, y: 0 };
  };
  viewModel.sources.forEach((source) => addNode(source, NODE_KINDS.SOURCE, circleSize, circleSize));
  viewModel.segments.forEach((segment) =>
    addNode(segment, NODE_KINDS.SEGMENT, SEGMENT_BAR_WIDTH_PIXELS, SEGMENT_BAR_HEIGHT_PIXELS),
  );
  viewModel.switches.forEach((switchModel) =>
    addNode(switchModel, NODE_KINDS.SWITCH, SWITCH_BOX_SIZE_PIXELS, SWITCH_BOX_SIZE_PIXELS),
  );
  viewModel.consumers.forEach((consumer) => addNode(consumer, NODE_KINDS.CONSUMER, circleSize, circleSize));
  return nodes;
}

/** The lines of the diagram, each with a left-to-right direction used only for layout. */
function createConnections(viewModel) {
  const segmentDepths = calculateSegmentDepths(viewModel);
  const connections = [];
  const addConnection = (fromId, toId) => connections.push({ id: `${fromId}>${toId}`, fromId, toId });

  viewModel.sources.forEach((source) => addConnection(source.id, source.segmentId));
  viewModel.consumers.forEach((consumer) => addConnection(consumer.segmentId, consumer.id));
  for (const switchModel of viewModel.switches) {
    const { inputSegmentIds, outputSegmentIds } = splitSwitchPorts(switchModel, segmentDepths);
    inputSegmentIds.forEach((segmentId) => addConnection(segmentId, switchModel.id));
    outputSegmentIds.forEach((segmentId) => addConnection(switchModel.id, segmentId));
  }
  return connections;
}

/** How many switches away from a source each segment is. Segments with a source have depth 0. */
function calculateSegmentDepths(viewModel) {
  const neighbourIdsBySegmentId = new Map(viewModel.segments.map((segment) => [segment.id, new Set()]));
  for (const switchModel of viewModel.switches) {
    for (const [firstPortId, secondPortId] of listSwitchPortPairs(switchModel)) {
      neighbourIdsBySegmentId.get(firstPortId)?.add(secondPortId);
      neighbourIdsBySegmentId.get(secondPortId)?.add(firstPortId);
    }
  }

  const segmentsWithSources = new Set(viewModel.sources.map((source) => source.segmentId));
  const startIds = segmentsWithSources.size > 0 ? [...segmentsWithSources] : [...neighbourIdsBySegmentId.keys()];
  const depthBySegmentId = new Map(startIds.map((segmentId) => [segmentId, 0]));
  const queue = [...startIds];
  while (queue.length > 0) {
    const segmentId = queue.shift();
    for (const neighbourId of neighbourIdsBySegmentId.get(segmentId) ?? []) {
      if (!depthBySegmentId.has(neighbourId)) {
        depthBySegmentId.set(neighbourId, depthBySegmentId.get(segmentId) + 1);
        queue.push(neighbourId);
      }
    }
  }
  return depthBySegmentId;
}

function listSwitchPortPairs(switchModel) {
  const declaredPairs = Object.values(switchModel.connectionsByState).flat();
  if (declaredPairs.length > 0) {
    return declaredPairs;
  }
  const { portSegmentIds } = switchModel;
  return portSegmentIds.flatMap((firstId, index) =>
    portSegmentIds.slice(index + 1).map((secondId) => [firstId, secondId]),
  );
}

function splitSwitchPorts(switchModel, segmentDepths) {
  const { portSegmentIds } = switchModel;
  if (portSegmentIds.length >= 3) {
    const pairs = listSwitchPortPairs(switchModel);
    const portsInEveryPair = portSegmentIds.filter((portId) => pairs.every((pair) => pair.includes(portId)));
    if (portsInEveryPair.length === 1) {
      return {
        inputSegmentIds: portSegmentIds.filter((portId) => portId !== portsInEveryPair[0]),
        outputSegmentIds: portsInEveryPair,
      };
    }
  }
  const portsByDepth = [...portSegmentIds].sort(
    (first, second) =>
      (segmentDepths.get(first) ?? 0) - (segmentDepths.get(second) ?? 0) || first.localeCompare(second),
  );
  return { inputSegmentIds: portsByDepth.slice(0, -1), outputSegmentIds: portsByDepth.slice(-1) };
}

/**
 * Column number for every node: one more than the furthest-left node that feeds it.
 * The number of passes is capped, so a loop in the topology cannot hang the card.
 */
function assignLayers(nodeIds, connections) {
  const layerByNodeId = Object.fromEntries(nodeIds.map((nodeId) => [nodeId, 0]));
  for (let pass = 0; pass < nodeIds.length; pass += 1) {
    let anyLayerChanged = false;
    for (const connection of connections) {
      const layerNeeded = layerByNodeId[connection.fromId] + 1;
      if (layerByNodeId[connection.toId] < layerNeeded) {
        layerByNodeId[connection.toId] = layerNeeded;
        anyLayerChanged = true;
      }
    }
    if (!anyLayerChanged) {
      break;
    }
  }
  return layerByNodeId;
}

function moveSourcesNextToTheirSegment(viewModel, layerByNodeId) {
  for (const source of viewModel.sources) {
    layerByNodeId[source.id] = Math.max(0, layerByNodeId[source.segmentId] - 1);
  }
}

/** Groups node ids per column and removes empty columns. Returns an array of arrays. */
function groupIntoColumns(nodeIds, layerByNodeId) {
  const usedLayers = [...new Set(nodeIds.map((nodeId) => layerByNodeId[nodeId]))].sort((a, b) => a - b);
  return usedLayers.map((layer) =>
    nodeIds.filter((nodeId) => layerByNodeId[nodeId] === layer).sort((first, second) => first.localeCompare(second)),
  );
}

/**
 * A line that skips one or more columns gets an invisible waypoint in each skipped column.
 * Waypoints take a row slot like any other element, so the ordering step keeps them clear of
 * real elements. Returns the connections to order, the waypoints per connection and the waypoints.
 */
function routeLongConnections(connections, columns) {
  const columnByNodeId = new Map();
  columns.forEach((column, columnNumber) => column.forEach((nodeId) => columnByNodeId.set(nodeId, columnNumber)));

  const routedConnections = [];
  const waypointIdsByConnectionId = new Map();
  const waypoints = {};

  for (const connection of connections) {
    const fromColumn = columnByNodeId.get(connection.fromId);
    const toColumn = columnByNodeId.get(connection.toId);
    const waypointIds = [];
    for (let columnNumber = fromColumn + 1; columnNumber < toColumn; columnNumber += 1) {
      const waypointId = `${connection.id}~${columnNumber}`;
      waypoints[waypointId] = { id: waypointId, kind: "waypoint", width: 0, height: 0, x: 0, y: 0 };
      columns[columnNumber].push(waypointId);
      waypointIds.push(waypointId);
    }
    waypointIdsByConnectionId.set(connection.id, waypointIds);

    const chainIds = [connection.fromId, ...waypointIds, connection.toId];
    for (let position = 0; position < chainIds.length - 1; position += 1) {
      routedConnections.push({
        id: `${chainIds[position]}>${chainIds[position + 1]}`,
        fromId: chainIds[position],
        toId: chainIds[position + 1],
      });
    }
  }
  return { routedConnections, waypointIdsByConnectionId, waypoints };
}

/** Reorders each column so that every node sits near the average row of its neighbours. */
function orderRowsWithinColumns(columns, connections) {
  const feederIdsByNodeId = groupConnectionEnds(connections, "toId", "fromId");
  const receiverIdsByNodeId = groupConnectionEnds(connections, "fromId", "toId");

  for (let pass = 0; pass < ORDERING_PASSES; pass += 1) {
    const rowByNodeId = buildRowIndex(columns);
    for (let columnNumber = 1; columnNumber < columns.length; columnNumber += 1) {
      sortByAverageNeighbourRow(columns[columnNumber], feederIdsByNodeId, rowByNodeId);
    }
    for (let columnNumber = columns.length - 2; columnNumber >= 0; columnNumber -= 1) {
      sortByAverageNeighbourRow(columns[columnNumber], receiverIdsByNodeId, buildRowIndex(columns));
    }
  }
}

function groupConnectionEnds(connections, keyField, valueField) {
  const idsByNodeId = new Map();
  for (const connection of connections) {
    const list = idsByNodeId.get(connection[keyField]) ?? [];
    list.push(connection[valueField]);
    idsByNodeId.set(connection[keyField], list);
  }
  return idsByNodeId;
}

function buildRowIndex(columns) {
  const rowByNodeId = new Map();
  columns.forEach((column) => column.forEach((nodeId, row) => rowByNodeId.set(nodeId, row)));
  return rowByNodeId;
}

function sortByAverageNeighbourRow(column, neighbourIdsByNodeId, rowByNodeId) {
  const averageRow = (nodeId) => {
    const neighbourIds = neighbourIdsByNodeId.get(nodeId) ?? [];
    if (neighbourIds.length === 0) {
      return rowByNodeId.get(nodeId);
    }
    const total = neighbourIds.reduce((sum, neighbourId) => sum + rowByNodeId.get(neighbourId), 0);
    return total / neighbourIds.length;
  };
  const currentRowByNodeId = new Map(column.map((nodeId, row) => [nodeId, row]));
  column.sort((first, second) => averageRow(first) - averageRow(second) || currentRowByNodeId.get(first) - currentRowByNodeId.get(second));
}

function placeNodes(nodes, columns) {
  const tallestColumnRows = Math.max(...columns.map((column) => column.length));
  columns.forEach((column, columnNumber) => {
    const centreX = DIAGRAM_MARGIN_PIXELS + SEGMENT_BAR_WIDTH_PIXELS / 2 + columnNumber * COLUMN_SPACING_PIXELS;
    const emptyRowsAbove = (tallestColumnRows - column.length) / 2;
    column.forEach((nodeId, row) => {
      nodes[nodeId].x = centreX;
      nodes[nodeId].y = DIAGRAM_MARGIN_PIXELS + (emptyRowsAbove + row + 0.5) * ROW_SPACING_PIXELS;
    });
  });
}

function applyManualPositions(nodes, manualPositions) {
  for (const [nodeId, position] of Object.entries(manualPositions ?? {})) {
    if (nodes[nodeId] && Number.isFinite(position.x) && Number.isFinite(position.y)) {
      nodes[nodeId].x = position.x;
      nodes[nodeId].y = position.y;
    }
  }
}

function createEdge(connection, waypointIds, placeable) {
  const fromNode = placeable[connection.fromId];
  const toNode = placeable[connection.toId];
  const waypointPoints = (waypointIds ?? []).map((waypointId) => ({
    x: placeable[waypointId].x,
    y: placeable[waypointId].y,
  }));
  return {
    ...connection,
    points: [
      { x: fromNode.x + fromNode.width / 2, y: fromNode.y },
      ...waypointPoints,
      { x: toNode.x - toNode.width / 2, y: toNode.y },
    ],
  };
}

function measureDiagram(placeable) {
  const everything = Object.values(placeable);
  const rightEdge = Math.max(...everything.map((item) => item.x + item.width / 2));
  const bottomEdge = Math.max(...everything.map((item) => item.y + item.height / 2));
  return {
    widthPixels: rightEdge + DIAGRAM_MARGIN_PIXELS,
    heightPixels: bottomEdge + DIAGRAM_MARGIN_PIXELS,
  };
}
