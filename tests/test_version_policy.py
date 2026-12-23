"""Tests for the mandated minimum Home Assistant version."""

import pytest

from custom_components.energy_switchboard.const import MINIMUM_HOME_ASSISTANT_VERSION
from custom_components.energy_switchboard.version_policy import (
    is_home_assistant_version_supported,
)


def test_the_minimum_version_itself_is_supported():
    assert is_home_assistant_version_supported(MINIMUM_HOME_ASSISTANT_VERSION)


@pytest.mark.parametrize(
    "running_version",
    ["2026.11.4", "2026.12.0", "2026.12.1", "2026.12.2b1", "2025.1.0"],
)
def test_older_versions_are_refused(running_version):
    assert not is_home_assistant_version_supported(running_version)


@pytest.mark.parametrize("running_version", ["2026.12.3", "2027.1.0", "2027.6.2"])
def test_newer_versions_are_accepted(running_version):
    assert is_home_assistant_version_supported(running_version)
