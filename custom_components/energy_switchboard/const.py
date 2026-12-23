"""Constants for Energy Switchboard.

Every default lives in this file, each with a plain-English comment.
"""

DOMAIN = "energy_switchboard"
INTEGRATION_NAME = "Energy Switchboard"

# Oldest Home Assistant release this integration supports.
# 2026.12.2 is the first 2026.12 release that contains the critical security fixes.
# Raise it deliberately and note the change in CHANGELOG.md.
# hacs.json must carry the same value (checked by scripts/check_minimum_version_matches.py).
MINIMUM_HOME_ASSISTANT_VERSION = "2026.12.2"
