"""Setup flow for Energy Switchboard. Placeholder: topology steps come later."""

from __future__ import annotations

from typing import Any

from homeassistant.config_entries import ConfigFlow, ConfigFlowResult

from .const import DOMAIN, INTEGRATION_NAME


class EnergySwitchboardConfigFlow(ConfigFlow, domain=DOMAIN):
    """Create the single Energy Switchboard entry."""

    VERSION = 1

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Show a confirmation form, then create the entry."""
        if user_input is not None:
            return self.async_create_entry(title=INTEGRATION_NAME, data={})
        return self.async_show_form(step_id="user")
