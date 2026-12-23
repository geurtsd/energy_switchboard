"""Fail the build when hacs.json and const.py disagree about the minimum Home Assistant version."""

import json
import re
import sys
from pathlib import Path

REPOSITORY_ROOT = Path(__file__).resolve().parent.parent
HACS_FILE = REPOSITORY_ROOT / "hacs.json"
CONSTANTS_FILE = REPOSITORY_ROOT / "custom_components" / "energy_switchboard" / "const.py"
VERSION_PATTERN = re.compile(r'^MINIMUM_HOME_ASSISTANT_VERSION\s*=\s*"([^"]+)"', re.MULTILINE)


def read_version_from_hacs_file() -> str:
    """Return the minimum Home Assistant version declared in hacs.json."""
    return json.loads(HACS_FILE.read_text(encoding="utf-8"))["homeassistant"]


def read_version_from_constants_file() -> str:
    """Return the minimum Home Assistant version declared in const.py."""
    match = VERSION_PATTERN.search(CONSTANTS_FILE.read_text(encoding="utf-8"))
    if match is None:
        sys.exit("MINIMUM_HOME_ASSISTANT_VERSION not found in const.py")
    return match.group(1)


def main() -> None:
    """Compare both declarations and exit with an error when they differ."""
    version_in_hacs_file = read_version_from_hacs_file()
    version_in_constants_file = read_version_from_constants_file()
    if version_in_hacs_file != version_in_constants_file:
        sys.exit(
            f"Minimum version mismatch: hacs.json says {version_in_hacs_file}, "
            f"const.py says {version_in_constants_file}."
        )
    print(f"Minimum Home Assistant version is consistent: {version_in_hacs_file}")


if __name__ == "__main__":
    main()
