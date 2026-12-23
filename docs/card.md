# Diagram card

`custom:energy-switchboard-card` draws your installation: segments as bus bars, sources and consumers as circles, switches as small boxes. Lines carry animated dots whose speed and thickness follow the power.

Status: the card runs on **demo data**. Live data needs a websocket command in the integration that does not exist yet.

## Try it now (demo)
1. Copy `custom_components/energy_switchboard/www/` to `/config/www/energy-switchboard-card/`.
2. In Home Assistant: Settings > Dashboards > three dots > Resources > Add resource.
   URL `/local/energy-switchboard-card/energy-switchboard-card.js`, type **JavaScript module**.
3. Add a card in YAML:

       type: custom:energy-switchboard-card
       demo: true
       demo_scenario: grid_connected_sunny   # or island_evening

## Card options
| Option | Meaning |
|---|---|
| `title` | Card title. Default "Energy Switchboard" |
| `demo` | `true` shows demo data. `false` waits for live data |
| `demo_scenario` | `grid_connected_sunny` or `island_evening` |
| `positions` | Optional. Moves elements by hand: `ats1: { x: 900, y: 300 }` (centre point, pixels) |

## What is drawn
- A segment without power is dimmed and dashed.
- A switch shows open or closed, its state text, and which of its lines are in use.
- A line to a switch port that takes part in no closed connection is dashed and faint.
- A flowing line is coloured by the source it comes from and gets thicker and faster with more power.
- A dashed flowing line means the flow is estimated, not measured.
- Charging runs against the drawn line direction, discharging along it.
- Header: current mode and reason code.

## Layout
Automatic, from the topology alone (`www/layout.js`). Power runs left to right: sources, segments, switches, more segments, consumers. A switch with three or more ports puts the port that appears in every connection on its output side. Lines that skip columns are routed through free slots so they do not cross other elements. `positions` overrides any element.

## Data the card expects (view model, snake_case)
    mode, reason_code
    segments:  [{id, name, kind, energised}]
    sources:   [{id, name, segment, power_watts, charge_level_percent?, colour?}]
    switches:  [{id, name, ports: [segment ids], state, connections: {state: [[segment, segment]]}}]
    consumers: [{id, name, segment, power_watts}]
    flows:     [{from_id, to_id, power_watts, estimated?, origin_id?}]

- All ids are unique across segments, sources, switches and consumers.
- A flow runs between two elements that share a line: source and segment, segment and switch, segment and consumer.
- `origin_id` is the source whose colour the flow gets. `colour` on a source is any CSS colour. Without it the palette is used in source order.
- Mistakes in the data give a readable message on the card, not a blank card.

## Colours
Theme variables are used with fallbacks: `--primary-text-color`, `--secondary-text-color`, `--card-background-color`, `--divider-color` and the Home Assistant energy colours.

## Not done yet
- Live data (websocket command `energy_switchboard/subscribe_state`) and serving the card from the integration.
- Controls (manual override, toggles).
- A visual configuration editor.
