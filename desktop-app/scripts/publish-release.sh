#!/usr/bin/env bash
set -euo pipefail

[[ "$GITHUB_REPOSITORY" == 'Subhan-Haider/BlizFlow' ]] || { echo 'Unexpected release repository'; exit 1; }
[[ "$RELEASE_TAG" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ && "$RELEASE_SHA" =~ ^[0-9a-f]{40}$ ]] || { echo 'Invalid release identity'; exit 1; }
assets="$GITHUB_WORKSPACE/release-assets"
temp=$(mktemp -d)
trap 'rm -rf -- "$temp"' EXIT

# Never move an existing tag or replace a public release.
if ! gh api "repos/$GITHUB_REPOSITORY/git/ref/tags/$RELEASE_TAG" > "$temp/ref.json" 2>/dev/null; then
  gh api "repos/$GITHUB_REPOSITORY/git/refs" -f "ref=refs/tags/$RELEASE_TAG" -f "sha=$RELEASE_SHA" > /dev/null
fi
tag_sha=$(gh api "repos/$GITHUB_REPOSITORY/commits/$RELEASE_TAG" --jq .sha)
[[ "$tag_sha" == "$RELEASE_SHA" ]] || { echo 'Existing tag points to a different commit'; exit 1; }

if gh release view "$RELEASE_TAG" --json isDraft,body > "$temp/existing.json" 2>/dev/null; then
  node -e 'const r=require(process.argv[1]); if (!r.isDraft || !r.body.includes("<!-- blizflow-auto-release -->")) throw Error("Refusing to replace an existing release")' "$temp/existing.json"
else
  {
    echo '<!-- blizflow-auto-release -->'
    echo "# BlizFlow $RELEASE_TAG"
    echo
    awk -v version="${RELEASE_TAG#v}" 'NR == 1 { if (index($0, version)) { found=1; next } } found && /^# / { exit } found { print }' "$GITHUB_WORKSPACE/desktop-app/CHANGELOG.md"
    echo
    echo 'Verify downloads with SHA256SUMS.txt. macOS automatic updates require a Developer ID signed and notarized build. Unsigned packages may show operating system warnings.'
  } > "$temp/notes.md"
  gh release create "$RELEASE_TAG" --draft --verify-tag --title "BlizFlow $RELEASE_TAG" --notes-file "$temp/notes.md"
fi

gh release upload "$RELEASE_TAG" "$assets"/* --clobber
gh api "repos/$GITHUB_REPOSITORY/releases/tags/$RELEASE_TAG" > "$temp/release.json"
node "$GITHUB_WORKSPACE/desktop-app/scripts/verify-release.cjs" "$assets" "$temp/release.json"

# Do not make an older build the latest release if a newer one finished first.
if gh api "repos/$GITHUB_REPOSITORY/releases/latest" > "$temp/latest.json" 2>/dev/null; then
  node - "$temp/latest.json" "$RELEASE_TAG" "$GITHUB_WORKSPACE/desktop-app/scripts/release-plan.cjs" <<'NODE'
const {parseVersion,compare}=require(process.argv[4]);
const latest=parseVersion(require(process.argv[2]).tag_name), current=parseVersion(process.argv[3]);
if (latest && compare(latest,current)>=0) throw Error('A newer or equal stable release already exists');
NODE
fi
gh release edit "$RELEASE_TAG" --draft=false --latest
echo "Published $RELEASE_TAG"
