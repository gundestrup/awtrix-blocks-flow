#!/bin/sh
# Prints what CHANGELOG.md says about the version in VERSION. Fails when that is
# nothing, when it is not the latest version there, or when the release tag given
# as an argument is another one.
set -eu
cd "$(dirname "$0")/.."
fail() { echo "release-notes: $1" >&2; exit 1; }

v=$(tr -d '\r\n' < VERSION)
echo "$v" | grep -qE '^[0-9]+\.[0-9]+\.[0-9]+$' || fail "VERSION '$v' is not MAJOR.MINOR.PATCH"
[ $# -eq 0 ] || [ "$1" = "v$v" ] || fail "the tag is $1, but VERSION is $v"
latest=$(grep -E '^## \[[0-9]' CHANGELOG.md | head -1)
echo "$latest" | grep -qE "^## \[$v\] - [0-9]{4}-[0-9]{2}-[0-9]{2}$" || fail "VERSION is $v, but CHANGELOG.md starts with '$latest'"
notes=$(awk -v head="## [$v]" 'index($0, head) == 1 { on = 1; next } /^## \[|^\[[^]]*\]: / { on = 0 } on' CHANGELOG.md)
[ -n "$notes" ] || fail "CHANGELOG.md says nothing about $v"
echo "$notes"
