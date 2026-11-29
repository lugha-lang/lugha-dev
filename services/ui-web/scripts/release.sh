#!/bin/sh
# Writes content/download/release.toml, the lughac release the Download page offers, from a
# release on GitHub: its day, each archive's name and size, and their checksums from SHA256SUMS.
# Needs `gh`, signed in. `npm run build` checks the result.
#
#   scripts/release.sh v0.18.24
set -eu
tag="${1:?usage: scripts/release.sh vX.Y.Z}"
case "$tag" in
  v[0-9]*.[0-9]*.[0-9]*) ;;
  *) echo "release.sh: $tag isn't a version tag like v0.18.24" >&2; exit 1 ;;
esac
cd "$(dirname "$0")/../../.."
repo=lugha-lang/lugha
out=content/download/release.toml
mkdir -p content/download

sums=$(gh release download "$tag" -R "$repo" -p SHA256SUMS -O -)
day=$(gh release view "$tag" -R "$repo" --json publishedAt -q '.publishedAt[0:10]')
assets=$(gh release view "$tag" -R "$repo" --json assets -q '.assets[] | select(.name | startswith("lughac-")) | "\(.name) \(.size)"')

{
  echo "# The lughac release the Download page offers. Written by services/ui-web/scripts/release.sh."
  echo "version = \"${tag#v}\""
  echo "date = \"$day\""
  echo "$assets" | while read -r name size; do
    case "$name" in
      *x86_64-unknown-linux-gnu*) system=linux-x86_64 ;;
      *aarch64-unknown-linux-gnu*) system=linux-aarch64 ;;
      *aarch64-apple-darwin*) system=macos-aarch64 ;;
      *x86_64-pc-windows-msvc*) system=windows-x86_64 ;;
      *aarch64-pc-windows-msvc*) system=windows-aarch64 ;;
      *) echo "release.sh: skipping $name, a system the page doesn't know" >&2; continue ;;
    esac
    sha=$(printf '%s\n' "$sums" | awk -v f="$name" '$2 == f { print $1 }')
    [ -n "$sha" ] || { echo "release.sh: $name isn't in SHA256SUMS" >&2; exit 1; }
    echo
    echo "[[archive]]"
    echo "system = \"$system\""
    echo "file = \"$name\""
    echo "size = $size"
    echo "sha256 = \"$sha\""
  done
} > "$out.new"
mv "$out.new" "$out"
echo "$out: lughac ${tag#v}, $(grep -c '^\[\[archive\]\]' "$out") archives"
