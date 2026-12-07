#!/usr/bin/env bash
#
# Builds the block, then assembles build/syntaxhighlighter/ and
# build/syntaxhighlighter.zip. Only the files that "archive" in composer.json
# lists are included.

set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

PLUGIN_SLUG="syntaxhighlighter"
PLUGIN_DIR="build/$PLUGIN_SLUG"

rm -rf build dist
npm run build:assets

# wp-scripts builds in build/, and build:assets moves what it makes to dist/.
rm -rf build
mkdir -p "$PLUGIN_DIR"
composer archive --format=tar --dir=build --file="$PLUGIN_SLUG"
tar -xf "build/$PLUGIN_SLUG.tar" -C "$PLUGIN_DIR"
rm "build/$PLUGIN_SLUG.tar"

# Publishing deletes anything on WordPress.org that isn't in the build.
for file in dist/blocks.build.js readme.txt syntaxhighlighter.php syntaxhighlighter2/scripts/shCore.js syntaxhighlighter3/scripts/shCore.js third-party-brushes/shBrushObjC.js; do
	if [ ! -s "$PLUGIN_DIR/$file" ]; then
		echo "Error: $file is missing from the build." >&2
		exit 1
	fi
done

( cd build && zip -rq "$PLUGIN_SLUG.zip" "$PLUGIN_SLUG" )

echo "Built build/$PLUGIN_SLUG.zip"
