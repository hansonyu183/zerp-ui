#!/usr/bin/env bash
# A PR run is indexed by its head, but check:release tests the PR merge commit.
set -euo pipefail
head=$(git rev-parse --verify --quiet HEAD^2)
tree=$(git rev-parse 'HEAD^{tree}')
repo="repos/$GITHUB_REPOSITORY"
run=$(gh api "$repo/actions/workflows/check.yml/runs?event=pull_request&status=success&head_sha=$head&per_page=1" |
  jq -er --arg repo "$GITHUB_REPOSITORY" '.workflow_runs[0] | select(.head_repository.full_name == $repo) | .id')
artifact=$(gh api "$repo/actions/runs/$run/artifacts" |
  jq -er '.artifacts[] | select(.name == "ui-release-evidence" and .expired == false) | .id')

# Read the report and package as data only. Never extract PR files into the checkout.
zip="$RUNNER_TEMP/pr-release.zip"
gh api "$repo/actions/artifacts/$artifact/zip" > "$zip"
report=$(unzip -p "$zip" 'release/*/evidence.json')
source=$(jq -er 'select(.exitCode == 0) | .sourceSHA | select(test("^[a-f0-9]{40}$"))' <<< "$report")
gh api "$repo/git/commits/$source" |
  jq -e --arg tree "$tree" --arg head "$head" '.tree.sha == $tree and .parents[1].sha == $head' >/dev/null
digest=$(unzip -p "$zip" "release/$source/*.tgz" | sha256sum | cut -d' ' -f1)
jq -e --arg digest "$digest" '.sha256 == $digest' <<< "$report" >/dev/null

url="$GITHUB_SERVER_URL/$GITHUB_REPOSITORY/actions/runs/$run"
echo "Reusing [PR release checks]($url) for $GITHUB_SHA. Tested $source, tree $tree, tgz SHA-256 $digest." | tee -a "$GITHUB_STEP_SUMMARY"
echo "reused=true" >> "$GITHUB_OUTPUT"
