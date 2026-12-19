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

# Draft releases may not be returned by the release-by-tag endpoint. Resolve
# their IDs from the authenticated release list for verification and publication.
find_release_id() {
  gh api --paginate "repos/$GITHUB_REPOSITORY/releases?per_page=100" --jq ".[] | select(.tag_name == \"$RELEASE_TAG\") | .id"
}
release_id=$(find_release_id)
if [[ -z "$release_id" ]]; then
  {
    echo '<!-- blizflow-auto-release -->'
    echo "# BlizFlow $RELEASE_TAG"
    echo
    awk -v version="${RELEASE_TAG#v}" 'NR == 1 { if (index($0, version)) { found=1; next } } found && /^# / { exit } found { print }' "$GITHUB_WORKSPACE/desktop-app/CHANGELOG.md"
    echo
    echo 'Verify downloads with SHA256SUMS.txt. macOS automatic updates require a Developer ID signed and notarized build. Unsigned packages may show operating system warnings.'
  } > "$temp/notes.md"
  release_id=$(gh api --method POST "repos/$GITHUB_REPOSITORY/releases" \
    -f "tag_name=$RELEASE_TAG" -f "target_commitish=$RELEASE_SHA" \
    -f "name=BlizFlow $RELEASE_TAG" -F draft=true -F "body=@$temp/notes.md" --jq .id)
fi
[[ "$release_id" =~ ^[0-9]+$ ]] || { echo 'Invalid or ambiguous release ID'; exit 1; }
release_endpoint="repos/$GITHUB_REPOSITORY/releases/$release_id"
gh api "$release_endpoint" > "$temp/existing.json"
node - "$temp/existing.json" "$RELEASE_TAG" <<'NODE'
const r=require(process.argv[2]);
if (r.tag_name!==process.argv[3] || !r.draft || !r.body?.includes('<!-- blizflow-auto-release -->')) throw Error('Refusing to replace an existing release');
NODE

gh release upload "$RELEASE_TAG" "$assets"/* --clobber
gh api "$release_endpoint" > "$temp/release.json"
node "$GITHUB_WORKSPACE/desktop-app/scripts/verify-release.cjs" "$assets" "$temp/release.json"
# Do not make an older build the latest release if a newer one finished first.
if gh api "repos/$GITHUB_REPOSITORY/releases/latest" > "$temp/latest.json" 2>/dev/null; then
  node - "$temp/latest.json" "$RELEASE_TAG" "$GITHUB_WORKSPACE/desktop-app/scripts/release-plan.cjs" <<'NODE'
const {parseVersion,compare}=require(process.argv[4]);
const latest=parseVersion(require(process.argv[2]).tag_name), current=parseVersion(process.argv[3]);
if (latest && compare(latest,current)>=0) throw Error('A newer or equal stable release already exists');
NODE
fi
gh api --method PATCH "$release_endpoint" -F draft=false -f make_latest=true > /dev/null
echo "Published $RELEASE_TAG"
