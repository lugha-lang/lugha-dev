## FEATURE: Every pushed branch is checked in full on GitHub, and main deploys only the images that passed, with a real run after the deploy and a way back if it fails.

## OBJECTIVE
A visitor never gets a site that no one has checked. Today the content check, the hostile suite and the browser tests run only on a developer's machine, and a push to `main` builds new images and deploys them straight away. After this:

- Pushing any branch runs everything that "done" means in CLAUDE.md on GitHub, including the checks that need gVisor, against the images the branch built.
- Merging is `git merge --ff-only`, so the commit on `main` is the commit CI checked. Pushing `main` deploys that commit's images without building again. A commit without a green run is refused.
- After the deploy the droplet runs the home page's program through `/api/run`. If anything fails, it goes back to the last commit that worked, and the workflow goes red.
- Moving to a new `lughac` is a branch with `pin-lughac vX.Y.Z` on it, checked like any other. No one builds images locally.

The model is `../lugha`'s CI (read 2026-12-02, `.github/workflows/ci.yml`, `release.yml` and its CLAUDE.md): every branch is pushed and checked, `main` only receives commits that were green on their branch, and a push to `main` builds nothing new.

## CONTEXT
- Read first: `.github/workflows/deploy.yml`, `deploy/update.sh`, `deploy/droplet.sh`, `deploy/prod.env`, `docker-compose.yml`, `services/api/Dockerfile`, `services/ui-web/Dockerfile`, `services/api/scripts/{content,hostile,pin-lughac,fetch-lughac}`, `services/ui-web/playwright.config.ts`, `services/ui-web/scripts/explanations.sh`.
- Creates: `.github/workflows/ci.yml`, `deploy/smoke`.
- Changes: `.github/workflows/deploy.yml` (deploys, no longer builds), `deploy/update.sh` (smoke test, last good commit, rollback), `docker-compose.yml` and `deploy/prod.env` (the sandbox image tagged by commit), the sandbox image's default name in `services/api/test/content.la`, `services/api/test/hostile.la`, `services/api/src/main.la`'s message and `services/ui-web/scripts/explanations.sh`, `services/api/scripts/pin-lughac` (stops rewriting the image's name), CLAUDE.md (HOW WE WORK, OUTWARD-FACING ACTIONS, COMMANDS), DECISIONS.md (API-10).
- Built on `chore-lughac-latest` (`lughac` downloaded from its release and checked against its SHA256), which isn't merged: this branch starts from it, so the compiler move is the first thing the new CI checks.
- Sources: `../lugha/.github/workflows/ci.yml` and `release.yml`; gVisor's Docker guide (https://gvisor.dev/docs/user_guide/docker, `runsc install`, then restart Docker); GitHub Agentic Workflows' runtime reference (https://github.github.com/gh-aw/reference/agent-runtimes/), whose workflows install gVisor on GitHub's hosted Ubuntu runners. Nothing here has run gVisor on a GitHub runner yet: step 1 proves it.
- Decisions: API-10 (core decision 9) says the content checks and the hostile suite run before merging, not in Actions. This PRP changes that, so API-10 is rewritten when it's approved. Nothing it depends on is open.

## QUESTIONS (each with the answer I recommend)

1. **Pushing branches.** CLAUDE.md says to ask before every push. CI on branches only helps if branches are pushed as work goes on.
   *Recommended:* Claude pushes `prp-*` and `chore-*` branches without asking, once their code builds and their tests pass, and again after each commit, as `../lugha` does. Pushing `main`, merging, tagging, deleting a branch on GitHub and anything on the droplet still need the owner's word.

2. **Pull requests.** `../lugha` uses none. A pull request would add branch protection and a page per change.
   *Recommended:* none. The owner says when to merge, Claude runs `git merge --ff-only` and pushes `main`, and the deploy job refuses any commit without a green run, which protects `main` without branch protection. If `main` has moved, the branch is rebased and pushed again, and waits for green.

3. **What runs on every push.** Everything costs perhaps 15 to 25 minutes a push (my guess: not measured; the course alone is a few hundred compiles, one at a time).
   *Recommended:* everything on every push, at first, then measure. If it's too slow, the hostile suite moves to nightly and by hand, except on a branch that changes `services/api/` or the sandbox. No paths are skipped: `main` deploys only commits with a green run, so a commit that changed only CHANGELOG still needs one.

4. **A nightly run.** Nothing in the repository changes overnight, but the runner, Ubuntu's packages and gVisor's do.
   *Recommended:* yes, the verify job nightly against the images `main` last deployed. A red nightly run is looked at the next day. It never deploys.

5. **Old images.** Every pushed commit adds three images to GHCR. The packages are private (the droplet pulls with a token), and private storage has a quota I haven't checked for the organisation.
   *Recommended:* a weekly job that deletes images more than 30 days old, except the 10 most recent commits `main` deployed. Checked against the organisation's plan before it's built.

6. **gVisor's version.** The droplet has whatever `runsc` was current when `deploy/droplet.sh` ran; the runner installs the newest each time.
   *Recommended:* both print `runsc --version` in their logs, and the versions aren't pinned for now. Pinning is worth it only if a difference ever shows up.

## ANSWERS
Approved by the owner on 2026-12-02 with every recommended answer above.

## NOTES FROM BUILDING
- gVisor runs on GitHub's `ubuntu-24.04` runner: `runsc` release-20261130.0 from gVisor's apt repository, then `runsc install` (run 46912275858).
- A whole run takes about 9 minutes, not the 15 to 25 guessed: check 40 s, images 2.5 min, then the three verify jobs at once (content 2.5 min, hostile 1.5 min, the stack with smoke and 38 browser tests 5.5 min) (run 46913374159). So everything stays on every push (question 3).
- verify is three jobs side by side (content, hostile, the stack), each its own gVisor runner, set up by `.github/actions/sandbox-host`.
- The Dockerfile's `ARG`s are the only `lughac` pins CI reads: it builds with their defaults and reads them for the `lughac` it tests with. `pin-lughac` rewrites only the Dockerfile and `docker-compose.yml`.
- `deploy.yml` waits up to 45 minutes while the commit's CI run is still going, then requires a green one.
- `deploy/smoke` is Python 3 with nothing outside its standard library (the droplet and the runner both have it), so the program's text is sent as JSON without a shell.
- `update.sh` takes `LUGHA_ROOT` and `LUGHA_LAST_GOOD` for testing; SSH's forced command can't set either.
- `CLAUDE.md` and `DECISIONS.md` are gitignored: their changes (the push rule, COMMANDS, API-10) are on this machine only.
- The image clean-up (question 5) isn't built yet: GHCR's quota for the organisation is still to check.

## REQUIREMENTS

### Must Do
- **`ci.yml`, on a push to any branch but `main`, and by hand:**
  1. `check`: `npm ci`, `npm test`, `npm run check` in `services/ui-web`; `lughac test src test` in `services/api`, with the API's `lughac` downloaded by `services/api/scripts/fetch-lughac` (its pinned release and SHA256).
  2. `images`: the sandbox, the API and the site, built as today and pushed to GHCR, each tagged with the commit's sha only. The site's build runs `npm run build`, so bad content fails here.
  3. `verify`: installs Docker's `runsc` runtime from gVisor's apt repository, pulls the three images by sha, starts the stack with `IMAGE_TAG=<sha>`, then runs `services/api/scripts/content`, `services/api/scripts/hostile`, `deploy/smoke`, and `npm run e2e` (Chromium from `npx playwright install --with-deps chromium`). Each prints its result into the log, and a failure fails the job.
  4. A newer push to the same branch cancels the run still going.
- **`deploy.yml`, on a push to `main` and by hand:** finds the `ci.yml` run for that exact sha, refuses unless its `verify` job succeeded ("<sha> has no green CI run: push its branch and wait for green"), checks the three images exist with `docker manifest inspect`, then runs `deploy/update.sh` over SSH as today. It builds nothing.
- **The sandbox image tagged by commit.** Compose names it `${REGISTRY:-}lugha-sandbox:${IMAGE_TAG:-local}` for the build and in `SANDBOX_IMAGE`, like the other two. The default in the content and hostile tests and `explanations.sh` becomes `lugha-sandbox:local`. `pin-lughac` stops rewriting the image's name, and `deploy/prod.env` drops `LUGHAC_REF`. Redeploying an old commit brings back that commit's sandbox.
- **`deploy/smoke`:** posts the home page's program (`content/home/src/main.la`, already checked by the content suite) to `http://127.0.0.1:8080/api/run` with `curl`, and compares its output with `content/home/expected.txt`. It exits 1 with one line saying what differed. Used by `verify` and by `update.sh`.
- **`deploy/update.sh`:** after starting the new commit it checks `/`, `/api/version` and runs `deploy/smoke`. On success it writes the sha to `/var/lib/lugha/last-good`. On any failure it puts back the commit in `last-good` (the same steps, with that sha), runs the smoke test on it, and exits 1 either way, so the workflow goes red. With no `last-good` yet it just exits 1.
- **Every action pinned by its commit hash**, with its version in a comment, as `../lugha` does.
- **CLAUDE.md and DECISIONS.md** say how the work now flows: push the branch, wait for green, the owner says merge, `--ff-only`, push `main`. Pinning a new `lughac` is a branch, not a local build. API-10 is rewritten. COMMANDS gains `gh run list --branch <branch>` and `gh run view <id> --json status`.
- **A one-time spike first,** on a branch: a workflow that only installs `runsc` and runs `docker run --runtime=runsc hello-world`. If that fails, stop and report: the fallback, a self-hosted runner (on the droplet, or a second droplet), is a security decision for the owner.

### Must NOT Do
- No `pull_request` or `pull_request_target` trigger: code from a fork must never run with the token that pushes images.
- No secrets in `ci.yml`. It needs only `GITHUB_TOKEN` (`packages: write` to push images, `contents: read`). The SSH key stays in `deploy.yml`.
- Never build images on the droplet or on a developer's machine as part of this flow.
- No change to the sandbox's limits, the API or the site's behaviour. The tests that fail today still fail; this only runs them somewhere new.
- No new workflow actions beyond those already used (`checkout`, `setup-node`, `setup-buildx`, `login`, `build-push-action`), unless the image clean-up (question 5) needs one, named in that answer.

## DESIGN

**The flow:**
```
push a branch                         owner says merge, push main
─────────────                         ───────────────────────────
check    unit tests, types, API tests deploy  the sha's ci.yml verify green?
images   sandbox, api, web @ sha              its images in GHCR?
verify   runsc, stack @ sha:                  update.sh on the droplet:
         content, hostile, smoke, e2e           pull @ sha, up, /, /api/version, smoke
                                                fail → back to last-good, exit 1
```

**Why `--ff-only` makes this work:** CI tags images with the commit it checked. Fast-forwarding `main` makes `main`'s sha that same commit, so the deploy finds green images by sha. A merge commit, or a commit made on `main`, has no run and is refused, which is how it should be.

**Finding the run:** `gh api repos/{repo}/actions/runs?head_sha=<sha>` filtered to `ci.yml`, then that run's jobs; `verify`'s conclusion must be `success`. `deploy.yml` gains `actions: read`.

**The sandbox in verify:** the API reaches Docker through the socket and starts `--runtime=runsc` containers, as on the droplet. On the runner, `DOCKER_GID` comes from `stat -c %g /var/run/docker.sock`. The rate limit (20 runs a minute per address) treats every runner request as `unknown`, one shared count, as the local stack does today, where e2e passes.

**Rollback's limits:** it restores the images and the compose file of the last good commit. It can't undo something outside them (a change to `.env` on the droplet, or to Cloudflare). Nothing in this PRP changes those.

**Security notes for the owner's review:** CI now starts real sandboxes and runs the hostile suite on GitHub's machines. The hostile programs are ours, in the repository; no visitor code reaches CI. `ci.yml` can push images to GHCR from any branch, but only people with write access can push branches, and the deploy job is the only thing that reaches the droplet. The droplet's SSH key still runs only `update.sh`.

## CONTENT
None. No visitor-facing copy changes.

## TESTS
- [x] Spike: `runsc` installs on `ubuntu-24.04` and `docker run --runtime=runsc hello-world` prints its greeting
- [x] `deploy/smoke` passes against the local stack, and fails with one line when `expected.txt` is changed on a scratch copy, and when the API is stopped
- [ ] `update.sh`: a sha that isn't 40 hex digits, or isn't on main, is refused (as today); a failing smoke test puts back `last-good` and exits 1; with no `last-good`, exits 1. Checked by hand on the droplet with the owner, since it can't run elsewhere
- [x] A pushed branch runs `check`, `images` and `verify`, and all three are green on this branch
- [x] A deliberately wrong `expected.txt` on a scratch branch turns `verify` red (then the branch is deleted)
- [ ] `deploy.yml` refuses a sha with no green run (by hand, `workflow_dispatch` on a commit made only for that, never deployed)
- [x] `pin-lughac` no longer touches `lugha-sandbox:` names; the content and hostile tests still find the image by `SANDBOX_IMAGE`

## ACCEPTANCE
- [x] This branch's own CI run is green: check, images, and verify with content, hostile, smoke and e2e
- [x] `chore-lughac-latest`'s compiler move passes the content check under v0.18.25 in that run
- [ ] After the owner merges and pushes `main`, `deploy.yml` deploys that sha without building, and the smoke test passes on the droplet
- [ ] The full suite passes, including every lesson step and example run through `lughac` (now in CI)
- [ ] For the owner, by eye: the Actions tab shows a branch run with its three jobs; lugha-lang.org runs the home page's program after the deploy; `ssh lugha 'cat /var/lib/lugha/last-good'` prints the deployed sha
