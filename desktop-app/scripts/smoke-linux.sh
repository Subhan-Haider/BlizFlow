#!/usr/bin/env bash
set -euo pipefail

# Isolate the test keyring and configuration from the runner's normal profile.
test_dir=$(mktemp -d)
trap 'rm -rf -- "$test_dir"' EXIT
export XDG_DATA_HOME="$test_dir/data" XDG_CONFIG_HOME="$test_dir/config"
export XDG_CURRENT_DESKTOP=GNOME
mkdir -p "$XDG_DATA_HOME" "$XDG_CONFIG_HOME"
eval "$(printf '%s' 'temporary-ci-keyring' | gnome-keyring-daemon --unlock --components=secrets)"
# The isolated CI test runner may restrict unprivileged Chromium namespaces.
# The distributed application retains its normal sandbox configuration.
node_modules/.bin/electron --no-sandbox --password-store=gnome-libsecret tests/smoke.cjs
