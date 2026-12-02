#!/bin/sh
# Brings the droplet up to one commit of main. GitHub Actions runs it
# over SSH once CI has checked that commit's images, with a key that can run
# nothing else: in /root/.ssh/authorized_keys it is
#
#   command="/opt/lugha/deploy/update.sh",restrict ssh-ed25519 AAAA… lugha-ci
#
# so the workflow's command arrives in SSH_ORIGINAL_COMMAND as "deploy <sha>".
# By hand, on the droplet: deploy/update.sh deploy <sha>
#
# It moves /opt/lugha to that commit, pulls the images built from it (tagged
# with the sha) and restarts what changed, then checks the site: the page, the
# API, and a real run through the sandbox (deploy/smoke). A commit that passes
# is written to /var/lib/lugha/last-good. One that fails is replaced by the
# last good commit, checked the same way, and the script exits 1 either way,
# so the workflow shows the failure.

set -eu

cmd=${SSH_ORIGINAL_COMMAND:-$*}
case $cmd in
	"deploy "*) sha=${cmd#deploy } ;;
	*) echo "usage: deploy <40-character commit sha>" >&2; exit 2 ;;
esac
case $sha in
	*[!0-9a-f]*) echo "not a commit sha" >&2; exit 2 ;;
esac
[ ${#sha} -eq 40 ] || { echo "not a commit sha" >&2; exit 2; }

# Both can be moved for testing; SSH's forced command can't set either.
state=${LUGHA_LAST_GOOD:-/var/lib/lugha/last-good}
cd "${LUGHA_ROOT:-/opt/lugha}"
git fetch -q origin main
git merge-base --is-ancestor "$sha" origin/main || { echo "$sha isn't on main" >&2; exit 1; }

# Runs compose for the commit in $tag, with the droplet's settings.
compose() { IMAGE_TAG=$tag docker compose --env-file .env --env-file deploy/prod.env "$@"; }

# Moves to one commit and starts its images. Called inside `if`, where set -e
# doesn't stop a function, so each step's failure is passed on by hand.
start() {
	tag=$1
	git checkout -q -f main || return 1
	git reset -q --hard "$tag" || return 1
	compose pull --quiet || return 1
	# The sandbox service is never started (scale 0), so pull its image by name.
	docker pull --quiet "$(compose config --images | grep lugha-sandbox)" || return 1
	compose up -d --no-build --remove-orphans
}

# Checks the running site: the page, the API, and a run through the sandbox.
healthy() {
	sleep 3
	curl -fsS -o /dev/null http://127.0.0.1:8080/ || { echo "the site didn't answer" >&2; return 1; }
	curl -fsS http://127.0.0.1:8080/api/version || { echo "the API didn't answer" >&2; return 1; }
	echo
	# A commit from before deploy/smoke existed is checked without it.
	[ ! -x deploy/smoke ] || deploy/smoke
}

if start "$sha" && healthy; then
	mkdir -p "${state%/*}"
	echo "$sha" > "$state"
	docker image prune -f >/dev/null
	echo "deployed $sha"
	exit 0
fi

echo "$sha failed its checks" >&2
good=$(cat "$state" 2>/dev/null || true)
if [ -z "$good" ] || [ "$good" = "$sha" ]; then
	echo "no earlier good commit to go back to" >&2
	exit 1
fi
echo "going back to $good" >&2
if start "$good" && healthy; then
	echo "back on $good" >&2
else
	echo "$good failed its checks too: the site needs a person" >&2
fi
exit 1
