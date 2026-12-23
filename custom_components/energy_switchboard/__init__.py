"""Energy Switchboard: topology-driven energy management for Home Assistant.

Home Assistant imports are kept inside functions or behind TYPE_CHECKING, so the pure-logic
modules of this package can be tested with plain pytest, without Home Assistant installed.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

from .const import INTEGRATION_NAME, MINIMUM_HOME_ASSISTANT_VERSION
from .version_policy import is_home_assistant_version_supported

if TYPE_CHECKING:
    from homeassistant.config_entries import ConfigEntry
    from homeassistant.core import HomeAssistant


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Start Energy Switchboard, but only on a supported Home Assistant version."""
    from homeassistant.const import __version__ as running_home_assistant_version
    from homeassistant.exceptions import ConfigEntryError

    if not is_home_assistant_version_supported(running_home_assistant_version):
        raise ConfigEntryError(
            f"{INTEGRATION_NAME} needs Home Assistant {MINIMUM_HOME_ASSISTANT_VERSION} "
            f"or newer, but this system runs {running_home_assistant_version}."
        )
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Stop Energy Switchboard. Nothing to clean up yet."""
    return True
