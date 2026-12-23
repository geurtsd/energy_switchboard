"""Tests that keep the repository files consistent with each other."""

import json
import subprocess
import sys
from pathlib import Path

from custom_components.energy_switchboard.const import DOMAIN

REPOSITORY_ROOT = Path(__file__).resolve().parent.parent
INTEGRATION_FOLDER = REPOSITORY_ROOT / "custom_components" / DOMAIN
REQUIRED_MANIFEST_KEYS = {
    "domain",
    "name",
    "codeowners",
    "documentation",
    "issue_tracker",
    "version",
}


def test_manifest_domain_matches_the_constant_and_the_folder_name():
    manifest = json.loads((INTEGRATION_FOLDER / "manifest.json").read_text(encoding="utf-8"))
    assert manifest["domain"] == DOMAIN
    assert INTEGRATION_FOLDER.name == DOMAIN


def test_manifest_has_every_required_key():
    manifest = json.loads((INTEGRATION_FOLDER / "manifest.json").read_text(encoding="utf-8"))
    missing_keys = REQUIRED_MANIFEST_KEYS - manifest.keys()
    assert not missing_keys, f"manifest.json is missing: {sorted(missing_keys)}"


def test_hacs_file_and_constants_agree_on_the_minimum_version():
    result = subprocess.run(
        [sys.executable, str(REPOSITORY_ROOT / "scripts" / "check_minimum_version_matches.py")],
        capture_output=True,
        text=True,
        check=False,
    )
    assert result.returncode == 0, result.stderr


def test_brand_icon_exists():
    assert (INTEGRATION_FOLDER / "brand" / "icon.png").is_file()
