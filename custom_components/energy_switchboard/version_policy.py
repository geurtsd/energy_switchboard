"""The mandated minimum Home Assistant version, kept free of Home Assistant imports."""

from awesomeversion import AwesomeVersion

from .const import MINIMUM_HOME_ASSISTANT_VERSION


def is_home_assistant_version_supported(running_version: str) -> bool:
    """Return True when the running Home Assistant meets the mandated minimum version."""
    return AwesomeVersion(running_version) >= AwesomeVersion(MINIMUM_HOME_ASSISTANT_VERSION)
