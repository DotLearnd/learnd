---
title: Git workflows and CI/CD pipelines
summary: How Git really stores history, merge versus rebase, branching strategies, what a good CI pipeline does, build artefacts, and deployment strategies from rolling to canary, with a complete GitHub Actions workflow.
level: beginner
minutes: 15
---
"Walk me through what happens from git push to production" is one of the most common DevOps interview prompts. To answer it well you need two things: a clear mental model of Git, and an understanding of what a CI/CD pipeline does at each stage and why. After this article you can explain merge versus rebase without hand-waving, recover from common Git mistakes, compare branching strategies, design a pipeline that builds an artefact once and promotes it, and choose between rolling, blue-green and canary deployments.

## How Git stores history

A Git **commit** is a snapshot of the whole project, plus metadata (author, message) and a pointer to its **parent** commit(s). Each commit is identified by a hash of its contents, so history cannot be changed silently: altering an old commit changes its hash and the hash of every commit after it.

A **branch** is nothing more than a movable label pointing at one commit. **HEAD** points at the branch you have checked out. When you commit, the new commit's parent is the current one and the branch label moves forward.

```bash
git log --oneline --graph --all   # see the commit graph and where each branch points
git switch -c feature/login       # create a branch and move HEAD to it
git add -p                        # stage changes hunk by hunk
git commit -m "Add login form validation"
git push -u origin feature/login  # publish and set the upstream
```

Three areas to keep straight: the **working tree** (your files), the **staging area** or index (what the next commit will contain), and the **repository** (committed history).

## Merge versus rebase

You branched `feature` from `main` at commit B. Since then, `main` got commits C and D, and your branch has X and Y. Two ways to combine them:

**Merge** (`git switch main && git merge feature`) creates a new **merge commit** with two parents, D and Y. History records exactly what happened, branches and all. Nothing is rewritten, so it is safe for shared branches. If `main` had no new commits, Git just moves the label forward: a **fast-forward** merge with no merge commit.

**Rebase** (`git switch feature && git rebase main`) replays X and Y on top of D, creating new commits X′ and Y′ with new hashes. The result is a straight line, as if you had started your work after D. It reads cleanly, but it **rewrites history**.

| | Merge | Rebase |
|---|---|---|
| History | True record, with merge commits | Linear, rewritten |
| Safe on shared branches | Yes | No |
| Conflict resolution | Once, in the merge commit | Possibly once per replayed commit |
| Typical use | Integrating into `main` | Updating your own feature branch; tidying commits before review |

> **Common mistake:** Rebasing a branch other people have already pulled, then force-pushing. Their copies still have the old commits, and the histories diverge. The golden rule: only rebase commits that exist only on your machine, or on a branch you alone use. If you must force-push your own branch, use `git push --force-with-lease`, which refuses if someone else pushed in the meantime.

**Squash merging** (an option on pull requests in GitHub and GitLab) combines all of a feature's commits into one commit on `main`. It keeps `main` tidy at the cost of losing the individual steps.

### Conflicts

A conflict happens when both sides changed the same lines. Git marks them in the file between `<<<<<<<`, `=======` and `>>>>>>>`. Edit the file to the correct final content, `git add` it, then `git commit` (for a merge) or `git rebase --continue` (for a rebase). Small, frequently merged branches produce fewer and smaller conflicts.

### Undoing things

```bash
git restore file.txt              # discard uncommitted changes in a file
git restore --staged file.txt     # unstage, keep the changes
git commit --amend                # fix the last commit (only if not pushed yet)
git reset --soft HEAD~1           # undo the last commit, keep its changes staged
git revert a1b2c3d                # new commit that undoes a1b2c3d: safe on shared branches
git cherry-pick a1b2c3d           # copy one commit onto the current branch, e.g. a hotfix
git reflog                        # every position HEAD has been at: your safety net
```

`reset` moves the branch label backwards and effectively removes commits from that branch, so use it only on unpushed work. `revert` adds a new commit that undoes an old one, which is the right way to undo something already on a shared branch. If you lose commits after a bad reset or rebase, `git reflog` shows where HEAD was, and you can create a branch at that hash.

## Branching strategies

- **Trunk-based development**: everyone merges small changes into `main` at least daily, behind **feature flags** if the feature is unfinished. Branches live hours or a day or two. Favoured by teams doing continuous delivery, because integration problems surface immediately.
- **GitHub flow**: short-lived feature branches, pull request with review and CI checks, merge to `main`, deploy from `main`. Simple and very common.
- **Git flow**: long-lived `develop` and `main` branches plus feature, release and hotfix branches. Suits software with scheduled, versioned releases (installed products, mobile apps), but adds overhead and merge pain for web services that deploy often.

Protect `main`: require pull requests, at least one review, passing status checks, and no direct pushes.

## Continuous integration

**Continuous integration (CI)** means every change is automatically built and tested as soon as it is pushed, so the main branch is always in a working state. A typical pipeline, failing fast with the cheapest checks first:

1. **Checkout** the exact commit.
2. **Install dependencies** from a lockfile, using a cache to save time.
3. **Lint and format checks.**
4. **Unit tests**, with coverage.
5. **Build** the application.
6. **Integration tests** against real dependencies (a database in a service container).
7. **Security checks**: dependency vulnerability scanning, secret scanning, static analysis, image scanning.
8. **Package an artefact** and publish it.

### Build once, promote everywhere

An **artefact** is the deployable output: a container image, a JAR, a zip, a binary. The key principle is to build it **once**, tag it with something immutable such as the Git commit SHA, store it in a registry, and deploy *that same artefact* to staging and then production. If you rebuild for each environment, production may get a subtly different build from the one you tested. Configuration that differs between environments (database URLs, feature flags) is injected at deploy time, not baked in.

## Continuous delivery and continuous deployment

- **Continuous delivery**: every change that passes the pipeline is *ready* to deploy, and releasing to production is a business decision, often a button with an approval.
- **Continuous deployment**: every change that passes goes to production automatically, with no human step.

```seq
title: From git push to production
actors: Developer, GitHub, CI runner, Registry, Production
Developer -> GitHub: push branch, open pull request
GitHub -> CI runner: trigger workflow
CI runner -> CI runner: lint, test, build
CI runner --> GitHub: checks passed
note: Branch protection blocks the merge until checks pass and a reviewer approves.
Developer -> GitHub: merge to main
GitHub -> CI runner: trigger main workflow
CI runner -> Registry: push image tagged with commit SHA
CI runner -> Production: deploy that exact image (after approval)
Production --> CI runner: health checks pass
```

## A GitHub Actions workflow

GitHub Actions workflows live in `.github/workflows/*.yml`. A workflow is triggered by **events**, contains **jobs** that run on **runners** (fresh virtual machines), and each job has **steps** that run commands or reusable **actions**. Jobs run in parallel unless linked with `needs`.

```yaml
name: ci-cd

on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read
  packages: write                 # needed to push to GitHub Container Registry

jobs:
  test:
    runs-on: ubuntu-latest
    services:
      postgres:                   # throwaway database for integration tests
        image: postgres:16
        env:
          POSTGRES_PASSWORD: test
        ports: ["5432:5432"]
        options: >-
          --health-cmd pg_isready --health-interval 5s --health-retries 10
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run lint
      - run: npm test
        env:
          DATABASE_URL: postgres://postgres:test@localhost:5432/postgres

  build:
    needs: test
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - uses: docker/build-push-action@v6
        with:
          push: true
          tags: ghcr.io/${{ github.repository }}:${{ github.sha }}

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment: production       # can require a manual approval in repo settings
    steps:
      - run: echo "Deploying ghcr.io/${{ github.repository }}:${{ github.sha }}"
```

Points worth explaining in an interview: pull requests run only `test`, while pushes to `main` also build and deploy; the image is tagged with the commit SHA, so every deployment traces back to an exact commit (registries need lower-case image names, so lower-case the repository name if yours has capitals); secrets come from the repository's encrypted secrets, never from the YAML; `permissions` gives the workflow's token only what it needs; and the `production` **environment** can enforce reviewers before the deploy job runs. Action versions such as `@v4` change over time; check each action's page for the current major version, and security-conscious teams pin actions to a full commit SHA.

## Deployment strategies

| Strategy | How it works | Pros | Cons |
|---|---|---|---|
| Recreate | Stop all old instances, start new ones | Simple; no version mixing | Downtime |
| Rolling | Replace instances a few at a time | No downtime; default in Kubernetes | Old and new versions run together; rollback is another rollout |
| Blue-green | Run a full new environment (green) beside the old (blue), then switch traffic at once | Instant switch and instant rollback | Double the infrastructure during the switch |
| Canary | Send a small share of traffic (say 5%) to the new version, watch metrics, then increase | Limits the blast radius; real production validation | Needs good metrics and traffic splitting; slower |
| Feature flags | Deploy code switched off, then enable for chosen users | Separates deploy from release; instant kill switch | Flag clutter if old flags are not removed |

Whatever the strategy, every deploy needs automated **health checks** and a fast, rehearsed **rollback**. Database schema changes need care: use **expand and contract** migrations (add the new column, deploy code that writes to both, backfill, switch reads, then remove the old column later) so old and new versions can run side by side during a rolling or canary deploy.

## Interview questions

**Q:** What is the difference between git merge and git rebase?

Merge combines two branches by creating a merge commit with two parents, preserving history exactly. Rebase replays your commits on top of another branch, producing new commits and a linear history. Rebase rewrites history, so it should not be used on branches others have pulled.

**Q:** How do you undo a commit that is already pushed to main?

Use `git revert <sha>`, which creates a new commit undoing the change without rewriting shared history. `git reset` followed by a force-push would break everyone else's copy of the branch.

**Q:** What is the difference between continuous delivery and continuous deployment?

In continuous delivery every passing change is deployable, but a person decides when to release to production. In continuous deployment every change that passes the pipeline goes to production automatically.

**Q:** Why build an artefact once and promote it through environments?

So the exact binary or image that passed testing in staging is what runs in production. Rebuilding per environment risks different dependency versions or build settings sneaking in. Environment differences should be configuration injected at deploy time.

**Q:** Blue-green or canary: which would you choose?

Blue-green gives an instant switch and instant rollback, which suits releases where mixing versions is risky, at the cost of duplicate capacity. Canary exposes a small fraction of users first and watches metrics, which limits damage from bugs that only show up under real traffic. Many teams combine canary releases with feature flags.

**Q:** What makes a CI pipeline good?

It is fast, runs cheap checks first, is reliable (no flaky tests), runs on every change, builds a versioned artefact, includes security scanning, and gives clear feedback on the pull request before merge.

**Q:** What is trunk-based development?

Developers integrate small changes into the main branch at least daily, using short-lived branches and feature flags for unfinished work. It keeps integration continuous and avoids painful long-lived branch merges.

**Q:** How do you deploy a database schema change without downtime?

Use backward-compatible, expand-and-contract migrations: first add new structures without removing old ones, deploy code that works with both, migrate data, switch over, and remove the old structures in a later release. That way old and new application versions can run together.

## Further reading

- [Pro Git book (free, official)](https://git-scm.com/book/en/v2)
- [Atlassian Git tutorial: merging vs. rebasing](https://www.atlassian.com/git/tutorials/merging-vs-rebasing)
- [GitHub Actions documentation](https://docs.github.com/en/actions)
