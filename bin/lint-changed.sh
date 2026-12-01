#!/usr/bin/env bash
#
# Run PHP CodeSniffer on changed lines only. syntaxhighlighter.php has years of
# violations, so linting whole files would always fail; this checks what the
# current branch, the index and the working copy change relative to master.
#
# phpcs-changed's --git-base compares HEAD only, so committed, staged and
# unstaged changes each need their own pass. New PHP files are linted in full.

set -uo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

PHPCS_CHANGED=vendor/bin/phpcs-changed
# A BASE_REF you set is used exactly as given. Without one, compare with master.
BASE_REF_GIVEN="${BASE_REF:-}"
BASE_REF="${BASE_REF:-master}"
status=0
ran=0

# Usage: run "<description>" <git diff args> -- <phpcs-changed mode args>
run() {
	local description="$1"
	shift
	local diff_args=()
	while [ "$1" != "--" ]; do
		diff_args+=( "$1" )
		shift
	done
	shift

	local files=()
	while IFS= read -r file; do
		# Skip a file the branch added and the working copy has since deleted.
		[ -f "$file" ] && files+=( "$file" )
	# The ${a[@]+...} form keeps macOS's bash 3.2 from treating an empty array as unbound.
	done < <( git diff --name-only --diff-filter=ACMR ${diff_args[@]+"${diff_args[@]}"} -- '*.php' )
	[ "${#files[@]}" -eq 0 ] && return

	ran=1
	echo "PHPCS: $description"
	"$PHPCS_CHANGED" --phpcs-path vendor/bin/phpcs --git "$@" "${files[@]}" || status=1
}

# For the default, prefer origin/master: a local master that's behind would
# count other people's merged changes as part of this branch.
if [ -z "$BASE_REF_GIVEN" ] && git rev-parse --verify --quiet "origin/$BASE_REF" >/dev/null; then
	BASE_REF="origin/$BASE_REF"
elif ! git rev-parse --verify --quiet "$BASE_REF" >/dev/null; then
	echo "Error: can't find $BASE_REF to compare the branch with. Set BASE_REF." >&2
	exit 1
fi
# Without a merge base, as in a shallow clone, the branch pass would compare
# HEAD with itself and check nothing.
if ! merge_base="$( git merge-base HEAD "$BASE_REF" )"; then
	echo "Error: no common history with $BASE_REF. In a shallow clone, fetch more history (git fetch --unshallow)." >&2
	exit 1
fi
run "branch changes against $BASE_REF" "$merge_base"...HEAD -- --git-base "$merge_base"
run "staged changes" --cached -- --git-staged
run "unstaged changes" -- --git-unstaged

while IFS= read -r file; do
	ran=1
	echo "PHPCS: new file $file"
	vendor/bin/phpcs "$file" || status=1
done < <( git ls-files --others --exclude-standard -- '*.php' )

[ "$ran" -eq 0 ] && echo "No changed PHP files."
exit "$status"
