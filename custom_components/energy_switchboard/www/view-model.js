/**
 * The "view model" is everything the card needs to draw: the topology plus the live state.
 * The integration sends it in snake_case. This file checks it and converts it to the names
 * used inside the card. Mistakes produce readable messages instead of a blank card.
 */

export class ViewModelError extends Error {}

export function normaliseViewModel(rawViewModel) {
  if (rawViewModel === null || typeof rawViewModel !== "object") {
    throw new ViewModelError("The state received from Energy Switchboard is empty.");
  }
  const viewModel = {
    modeName: rawViewModel.mode ?? "unknown",
    reasonCode: rawViewModel.reason_code ?? null,
    segments: (rawViewModel.segments ?? []).map(normaliseSegment),
    sources: (rawViewModel.sources ?? []).map(normaliseSource),
    switches: (rawViewModel.switches ?? []).map(normaliseSwitch),
    consumers: (rawViewModel.consumers ?? []).map(normaliseConsumer),
    flows: (rawViewModel.flows ?? []).map(normaliseFlow),
  };
  checkIdsAreUnique(viewModel);
  checkReferencesExist(viewModel);
  return viewModel;
}

/** The ids of everything that is drawn as a node. */
export function listAllNodeIds(viewModel) {
  return [
    ...viewModel.segments,
    ...viewModel.sources,
    ...viewModel.switches,
    ...viewModel.consumers,
  ].map((element) => element.id);
}

/** The pairs of segments a switch connects right now. An unknown state connects nothing. */
export function getClosedConnections(switchModel) {
  return switchModel.connectionsByState[switchModel.state] ?? [];
}

function normaliseSegment(raw) {
  return {
    id: requireText(raw, "id", "segment"),
    name: raw.name ?? raw.id,
    kind: raw.kind ?? "ac",
    // When the integration does not say, the segment is assumed to be live.
    isEnergised: raw.energised !== false,
  };
}

function normaliseSource(raw) {
  return {
    id: requireText(raw, "id", "source"),
    name: raw.name ?? raw.id,
    segmentId: requireText(raw, "segment", `source "${raw.id}"`),
    powerWatts: numberOrZero(raw.power_watts),
    chargeLevelPercent: raw.charge_level_percent ?? null,
    colour: raw.colour ?? null, // optional: any CSS colour
  };
}

function normaliseSwitch(raw) {
  const portSegmentIds = raw.ports ?? [];
  if (portSegmentIds.length < 2) {
    throw new ViewModelError(`Switch "${raw.id}" needs at least two ports.`);
  }
  return {
    id: requireText(raw, "id", "switch"),
    name: raw.name ?? raw.id,
    portSegmentIds,
    state: raw.state ?? null,
    connectionsByState: raw.connections ?? {},
  };
}

function normaliseConsumer(raw) {
  return {
    id: requireText(raw, "id", "consumer"),
    name: raw.name ?? raw.id,
    segmentId: requireText(raw, "segment", `consumer "${raw.id}"`),
    powerWatts: numberOrZero(raw.power_watts),
  };
}

function normaliseFlow(raw) {
  return {
    fromId: requireText(raw, "from_id", "flow"),
    toId: requireText(raw, "to_id", "flow"),
    powerWatts: numberOrZero(raw.power_watts),
    isEstimated: Boolean(raw.estimated),
    originId: raw.origin_id ?? null,
  };
}

function requireText(rawElement, fieldName, description) {
  const value = rawElement[fieldName];
  if (typeof value !== "string" || value === "") {
    throw new ViewModelError(`A ${description} is missing its "${fieldName}".`);
  }
  return value;
}

function numberOrZero(value) {
  return Number.isFinite(value) ? value : 0;
}

function checkIdsAreUnique(viewModel) {
  const seenIds = new Set();
  for (const id of listAllNodeIds(viewModel)) {
    if (seenIds.has(id)) {
      throw new ViewModelError(
        `The id "${id}" is used more than once. Ids must be unique across segments, sources, switches and consumers.`,
      );
    }
    seenIds.add(id);
  }
}

function checkReferencesExist(viewModel) {
  const segmentIds = new Set(viewModel.segments.map((segment) => segment.id));
  const nodeIds = new Set(listAllNodeIds(viewModel));

  for (const source of viewModel.sources) {
    requireKnown(segmentIds, source.segmentId, `source "${source.id}"`, "segment");
  }
  for (const consumer of viewModel.consumers) {
    requireKnown(segmentIds, consumer.segmentId, `consumer "${consumer.id}"`, "segment");
  }
  for (const switchModel of viewModel.switches) {
    for (const portSegmentId of switchModel.portSegmentIds) {
      requireKnown(segmentIds, portSegmentId, `switch "${switchModel.id}"`, "segment");
    }
  }
  for (const flow of viewModel.flows) {
    requireKnown(nodeIds, flow.fromId, "a flow", "element");
    requireKnown(nodeIds, flow.toId, "a flow", "element");
  }
}

function requireKnown(knownIds, id, whoUsesIt, whatItShouldBe) {
  if (!knownIds.has(id)) {
    throw new ViewModelError(`${whoUsesIt} refers to ${whatItShouldBe} "${id}", which does not exist.`);
  }
}
