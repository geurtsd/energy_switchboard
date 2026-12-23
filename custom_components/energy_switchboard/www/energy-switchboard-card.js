/**
 * Energy Switchboard card: draws the topology and the live flow of power.
 *
 * Add to a dashboard with:
 *   type: custom:energy-switchboard-card
 *   demo: true                      # preview with demo data (no integration needed yet)
 *   demo_scenario: grid_connected_sunny   # or island_evening
 *   title: Energy Switchboard       # optional
 *   positions:                      # optional: move elements by hand (centre point, pixels)
 *     ats1: { x: 900, y: 300 }
 *
 * This file only connects the browser to the pure functions in the other files.
 */

import { LIVE_STATE_COMMAND } from "./card-constants.js";
import { createDemoPayload, DEMO_SCENARIO_NAMES } from "./demo-state.js";
import { computeLayout } from "./layout.js";
import { renderDiagramSvg } from "./render-svg.js";
import { escapeMarkup, humaniseCode } from "./text-format.js";
import { normaliseViewModel } from "./view-model.js";

const CARD_TAG_NAME = "energy-switchboard-card";
const DEFAULT_TITLE = "Energy Switchboard";
const DEFAULT_DEMO_SCENARIO = DEMO_SCENARIO_NAMES[0];
const DEFAULT_CARD_HEIGHT_IN_ROWS = 6; // Home Assistant uses this to reserve space on the dashboard

const CARD_STYLE_SHEET = `
  .status { padding: 0 16px 8px; color: var(--secondary-text-color); font-size: 14px; }
  .status strong { color: var(--primary-text-color); }
  .diagram { padding: 0 8px 12px; overflow-x: auto; }
  .diagram svg { width: 100%; height: auto; min-width: 560px; display: block; }
  .message { padding: 16px; color: var(--secondary-text-color); }
  .message--error { color: var(--error-color, #db4437); }
`;

class EnergySwitchboardCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = null;
    this._viewModel = null;
    this._problemMessage = null;
    this._stopListening = null;
    this._hass = null;
  }

  static getStubConfig() {
    return { demo: true, demo_scenario: DEFAULT_DEMO_SCENARIO };
  }

  setConfig(config) {
    this._config = {
      title: DEFAULT_TITLE,
      demo: false,
      demo_scenario: DEFAULT_DEMO_SCENARIO,
      positions: {},
      ...config,
    };
    this._stopLiveUpdates();
    if (this._config.demo) {
      this._showPayload(() => createDemoPayload(this._config.demo_scenario));
    } else {
      this._viewModel = null;
      this._problemMessage = null;
      this._render();
      this._startLiveUpdates();
    }
  }

  set hass(hass) {
    this._hass = hass;
    this._startLiveUpdates();
  }

  getCardSize() {
    return DEFAULT_CARD_HEIGHT_IN_ROWS;
  }

  disconnectedCallback() {
    this._stopLiveUpdates();
  }

  connectedCallback() {
    this._startLiveUpdates();
  }

  // ---- Live data ----

  _startLiveUpdates() {
    const canStart = this._config && !this._config.demo && this._hass && !this._stopListening;
    if (!canStart) {
      return;
    }
    this._stopListening = () => {}; // marks "starting", so we never subscribe twice
    this._hass.connection
      .subscribeMessage((payload) => this._showPayload(() => payload), { type: LIVE_STATE_COMMAND })
      .then((unsubscribe) => {
        this._stopListening = unsubscribe;
      })
      .catch((error) => {
        this._stopListening = null;
        this._problemMessage = `Energy Switchboard is not providing live data yet (${error?.message ?? error}).`;
        this._render();
      });
  }

  _stopLiveUpdates() {
    const stop = this._stopListening;
    this._stopListening = null;
    if (typeof stop === "function") {
      stop();
    }
  }

  _showPayload(getPayload) {
    try {
      this._viewModel = normaliseViewModel(getPayload());
      this._problemMessage = null;
    } catch (error) {
      this._viewModel = null;
      this._problemMessage = error.message;
    }
    this._render();
  }

  // ---- Drawing ----

  _render() {
    if (!this._config) {
      return;
    }
    this.shadowRoot.innerHTML = `
      <style>${CARD_STYLE_SHEET}</style>
      <ha-card header="${escapeMarkup(this._config.title)}">
        ${this._renderBody()}
      </ha-card>`;
  }

  _renderBody() {
    if (this._problemMessage) {
      return `<div class="message message--error">${escapeMarkup(this._problemMessage)}</div>`;
    }
    if (!this._viewModel) {
      return `<div class="message">Waiting for data from Energy Switchboard…</div>`;
    }
    const layout = computeLayout(this._viewModel, this._config.positions);
    const reasonText = this._viewModel.reasonCode ? ` · ${escapeMarkup(humaniseCode(this._viewModel.reasonCode))}` : "";
    return `
      <div class="status"><strong>${escapeMarkup(humaniseCode(this._viewModel.modeName))}</strong>${reasonText}</div>
      <div class="diagram">${renderDiagramSvg(this._viewModel, layout)}</div>`;
  }
}

if (!customElements.get(CARD_TAG_NAME)) {
  customElements.define(CARD_TAG_NAME, EnergySwitchboardCard);
}
window.customCards = window.customCards || [];
window.customCards.push({
  type: CARD_TAG_NAME,
  name: DEFAULT_TITLE,
  description: "Segments, sources, switches and consumers with live power flow.",
  preview: true,
});
