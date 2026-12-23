# Testing

## Policy
The mandated minimum Home Assistant version is set in `const.py` and `hacs.json`.

Tests come in two kinds:

1. **Pure-logic tests (now).** The topology, power graph, queues, tariff plans, state machine and version policy contain no Home Assistant imports, so plain `pytest` tests them. They run on every push (`.github/workflows/tests.yml`). Home Assistant itself is not installed for them.
2. **Home Assistant integration tests (later).** Config flow, coordinator and entities need Home Assistant test fixtures. They are added once `pytest-homeassistant-custom-component` supports the mandated minimum version.

## Why the second kind is not here yet
When this was decided, the newest `pytest-homeassistant-custom-component` release (0.13.375) targeted Home Assistant 2026.10.4. Nothing existed for 2026.11 or 2026.12. Running Home Assistant tests on an older version than the mandated one would test the wrong thing, so they wait.

## Rules for new code
- Keep logic modules free of Home Assistant imports. Only `__init__.py` (inside functions), `config_flow.py`, `coordinator.py`, `entities/` and `actuation.py` may import Home Assistant.
- Test data comes from mock fixtures and `docs/examples/*.example.yaml`. Never use real entity IDs or personal data.

## Card tests
The diagram card is plain JavaScript without a build step. Its layout, flow and drawing logic are pure functions, tested with Node's built-in test runner (`tests/js/`). No packages are installed.

## Running locally
    pip install -r requirements_test.txt
    pytest
    npm test
