# Task 01 — Bootstrap the GitHub Repository and Install the Foundation

## Task contract

Execute only this task. Create a clean, reproducible GitHub repository for **Atlas**, install the foundational application dependencies, add baseline quality and security automation, verify everything, and then stop. Do not implement Etherlink configuration, Morpho addresses, vault discovery, wallet connection, deposits, withdrawals, rewards, swaps, or Atlas features.

This is the one unavoidable bootstrap task. If a repository already exists, preserve its history and user changes; do not recreate it or force-push.

## Product boundary

The repository will contain a non-custodial Next.js application for approved Morpho Vault V1.1 vaults on Etherlink. Users will eventually hold ERC-4626 shares directly. Atlas leveraged strategies, Vault V2, bridges, arbitrary-token swaps, and Solidity routing contracts are outside this task.

## Required inputs and safe defaults

Resolve these before creating anything remotely:

| Input           | Default when the user has not specified it                                                        |
| --------------- | ------------------------------------------------------------------------------------------------- |
| Repository name | `morpho-etherlink-earn`                                                                           |
| GitHub owner    | Account returned by `gh api user --jq .login`                                                     |
| Visibility      | `private`                                                                                         |
| Default branch  | `main`                                                                                            |
| Node.js         | Node 24 LTS, pinned to an exact installed patch version                                           |
| pnpm            | Latest stable pnpm 11 release, pinned exactly; do not use pnpm 12 while it is a release candidate |
| License         | No license until the owner explicitly chooses one                                                 |

If the target GitHub repository already exists but is not the current repository, or the directory contains unrelated files/history, stop and ask for direction. Never overwrite or repurpose an existing repository silently.

## Read before editing

Read these project files if present:

1. `docs/project-overview.md`
2. `docs/architecture.md`
3. `docs/code-standards.md`
4. `docs/ui-context.md`
5. `docs/ai-workflow-rules.md`
6. `docs/progress-tracker.md`
7. this task file

Also inspect `git status --short --branch`, existing remotes, package manifests, lockfiles, repository instructions such as `AGENTS.md`, and the current Node/pnpm/GitHub CLI versions. Preserve all unrelated user changes.

## Technical decisions

- Use a `pnpm` workspace and Turborepo.
- Use Next.js App Router, React, strict TypeScript, Tailwind CSS, and ESLint flat configuration.
- Use Node 24 LTS. Next.js currently requires Node 20.9 or newer; Node 24 gives the new project a current LTS baseline.
- Pin the exact package-manager version in the root `packageManager` field and commit `pnpm-lock.yaml`.
- Use one lockfile at the repository root.
- Use Vitest and Testing Library for unit/component tests and Playwright for browser smoke tests.
- Use Wagmi and Viem for later wallet/onchain work, TanStack Query for server state, Zod for runtime validation, and GraphQL Request for Morpho API access.
- Install Morpho's TypeScript SDK and simulation SDK, but do not write protocol integration code yet.
- Do not install a wallet UI kit, DEX SDK, bridge SDK, database, analytics SDK, or Solidity dependencies in this task.
- Do not initialize Foundry yet. Keep `contracts/` as a documented future boundary only.

## Target repository layout

```text
.
├── .github/
│   ├── ISSUE_TEMPLATE/
│   ├── workflows/
│   │   ├── ci.yml
│   │   └── dependency-review.yml
│   ├── CODEOWNERS
│   ├── dependabot.yml
│   └── pull_request_template.md
├── apps/
│   └── web/
│       ├── src/app/
│       ├── src/components/
│       ├── src/features/
│       └── src/lib/
├── packages/
│   ├── chain-config/
│   ├── morpho-data/
│   ├── token-routing/
│   ├── ui/
│   └── vault-actions/
├── contracts/
│   └── README.md
├── docs/
├── feature-specs/
│   └── 01-repository-foundation.md
├── .editorconfig
├── .env.example
├── .gitignore
├── .node-version
├── .npmrc
├── .prettierignore
├── .prettierrc.json
├── CONTRIBUTING.md
├── README.md
├── SECURITY.md
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
├── tsconfig.base.json
└── turbo.json
```

Do not use empty tracked directories. Each TypeScript package must contain a minimal `package.json`, strict `tsconfig.json`, `src/index.ts`, and explicit `exports`. Use these workspace package names:

- `@morpho-etherlink/chain-config`
- `@morpho-etherlink/morpho-data`
- `@morpho-etherlink/token-routing`
- `@morpho-etherlink/ui`
- `@morpho-etherlink/vault-actions`

Packages may initially export a typed readiness constant. They must not contain fake addresses, mock yield, or speculative protocol behavior.

## Implementation sequence

### 1. Preflight and collision checks

Run and record:

```bash
git status --short --branch
git remote -v
node --version
pnpm --version
gh auth status
```

Rules:

- If Git is not initialized, initialize it with `main` as the initial branch.
- If Git is initialized, keep the existing default branch and history unless the user explicitly authorized a migration.
- If more than one JavaScript lockfile exists, stop and resolve the package-manager conflict; do not delete a user's lockfile without approval.
- Verify GitHub authentication before attempting repository creation.
- Check whether `<owner>/<repository>` already exists before calling `gh repo create`.

### 2. Pin the runtime and package manager

Install/use the latest Node 24 LTS patch available in the execution environment. Put the exact version in `.node-version` and mirror the supported major in the root `engines.node` field.

Install the latest stable pnpm 11 release using an official pnpm installation route. Put the exact resolved version in:

```json
{
  "packageManager": "pnpm@<exact-version>",
  "engines": {
    "node": ">=24 <25",
    "pnpm": ">=11 <12"
  }
}
```

Do not use an unpinned global package-manager version in CI. Do not use a release candidate.

### 3. Create the workspace

Create a private root package and a `pnpm-workspace.yaml` covering `apps/*` and `packages/*`. Configure Turborepo tasks for:

- `dev` — persistent and uncached
- `build` — depends on dependency builds and caches outputs
- `lint`
- `typecheck`
- `test`
- `test:coverage`
- `test:e2e`
- `format`
- `format:check`

Scaffold `apps/web` with the current stable `create-next-app` using:

- TypeScript
- ESLint
- Tailwind CSS
- `src/` directory
- App Router
- import alias `@/*`
- pnpm

Keep the generated page deliberately small: application name, “Foundation ready,” and a sentence stating that no wallet or protocol transaction is active yet.

Create shared strict TypeScript settings in `tsconfig.base.json`. Every package must extend it and pass with `strict`, `noUncheckedIndexedAccess`, and `exactOptionalPropertyTypes` enabled. Do not import another package's private `src/` path; use workspace exports.

### 4. Install dependencies by ownership boundary

Install current mutually compatible stable versions and let pnpm record exact resolution in `pnpm-lock.yaml`. Check peer-dependency output and resolve warnings; do not use `--force`, `--legacy-peer-deps`, or broad overrides to hide incompatibilities.

Root development tooling:

- `turbo`
- `typescript`
- `eslint`
- `prettier`
- `prettier-plugin-tailwindcss`
- `vitest`
- `@vitest/coverage-v8`
- `@playwright/test`

Web application:

- `next`, `react`, `react-dom`
- `wagmi`, `viem`
- `@tanstack/react-query`
- `zod`
- `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`
- `jsdom`
- the matching Node and React type packages

Domain packages:

- `chain-config`: `viem`, `zod`
- `morpho-data`: `graphql`, `graphql-request`, `zod`, `viem`, `@morpho-org/morpho-sdk`
- `vault-actions`: `viem`, `zod`, `@morpho-org/morpho-sdk`, `@morpho-org/simulation-sdk`
- `ui`: `react` as a peer dependency plus `class-variance-authority`, `clsx`, `tailwind-merge`
- `token-routing`: no DEX dependency yet

After installation:

- inspect `pnpm list --depth 0 -r`;
- inspect `pnpm outdated` without blindly upgrading anything;
- record the resolved Node, pnpm, Next.js, React, TypeScript, Wagmi, Viem, Morpho SDK, Vitest, and Playwright versions in the Task 01 session note;
- use pnpm's release-age protection (for example, a 24-hour minimum) for future installs if supported by the pinned stable version. If this blocks a new release, choose an older reviewed stable release; do not disable the protection merely to obtain “latest.”

### 5. Add configuration and secret hygiene

Create:

- `.gitignore` covering dependencies, Next/Turbo/test/Playwright output, local environment files, editor/OS noise, Foundry output, deployment artifacts containing secrets, and local keys;
- `.env.example` with variable names and non-secret descriptions only;
- `.editorconfig`, Prettier config/ignore, and ESLint flat configuration;
- root scripts that invoke the workspace tasks consistently;
- `README.md` containing the product boundary, prerequisites, install/run commands, repository map, and non-custodial warning;
- `CONTRIBUTING.md` describing branch names, focused commits, pull requests, required checks, dependency review, and no direct pushes to `main` after bootstrap;
- `SECURITY.md` directing vulnerability reports to a private channel, explicitly warning not to open public issues for suspected fund-loss vulnerabilities. Do not invent a security email address; if no channel exists, point to GitHub private vulnerability reporting when available and mark the missing private contact as a launch blocker.

Never commit `.env`, private RPC URLs, WalletConnect secrets, deployer keys, seed phrases, keystores, signatures, or production credentials. A `NEXT_PUBLIC_*` value is public by design and must never contain a secret.

### 6. Add tests before CI

Create a minimal but real test baseline:

- one Vitest unit test for a workspace package export;
- one Testing Library render/accessibility smoke test for the home page;
- one Playwright Chromium smoke test that opens `/`, verifies the main heading, and confirms there is no active deposit control;
- coverage configuration that emits text and machine-readable reports without committing generated output.

The tests must exercise repository wiring; do not add meaningless `expect(true).toBe(true)` tests.

### 7. Add GitHub collaboration files

Create:

- `CODEOWNERS`, substituting the real GitHub owner or team rather than leaving a placeholder; include explicit ownership for `.github/`, `packages/vault-actions/`, and future `contracts/`;
- a pull-request template with purpose, scope, risk/security impact, test evidence, screenshots for UI changes, checklist, and linked task;
- focused bug and feature issue forms; disable blank issues unless the maintainer needs them;
- `.github/dependabot.yml` with weekly grouped updates for the root pnpm workspace and GitHub Actions, capped to avoid PR floods;
- labels or documented label names for `dependencies`, `security`, `frontend`, `protocol`, `documentation`, and `blocked`.

Do not add a generic code-of-conduct or license without an explicit project decision.

### 8. Add secure GitHub Actions

Create `ci.yml` for pull requests and pushes to `main` with stable job names:

- `quality`: frozen install, format check, lint, typecheck, unit/component tests with coverage, and production build;
- `e2e`: frozen install, Chromium setup, production-server browser smoke test.

Create `dependency-review.yml` for pull requests changing dependency manifests or the lockfile. Fail on high or critical newly introduced known vulnerabilities when the feature is available for the repository.

Workflow requirements:

- top-level `permissions: contents: read` and grant any extra permission only to the job that needs it;
- no repository secrets in pull-request validation;
- never use `pull_request_target` for untrusted code;
- add concurrency with cancellation for superseded runs on the same PR/branch;
- use `pnpm install --frozen-lockfile`;
- pin every external action to a verified full commit SHA and include the human-readable release tag in a same-line comment;
- use the pinned package-manager version from `package.json` rather than declaring a second drifting pnpm version;
- cache only package-store/build data from trusted jobs and never restore a cache writable by untrusted code into a privileged job;
- assign timeouts to jobs;
- upload artifacts only when they are useful and set short retention.

GitHub documents full-length commit SHAs as the only immutable way to reference an action. Verify each SHA against the action's official repository before committing it.

### 9. Validate locally

Run from a clean install, not only from an already-populated `node_modules` tree:

```bash
pnpm install --frozen-lockfile
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test:coverage
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
git diff --check
git status --short
```

Also verify that ignored secret-shaped test files are not tracked:

```bash
git ls-files '.env*' '*.pem' '*.key' 'keystore*'
```

Expected tracked exception: `.env.example` only. Investigate any other output.

### 10. Create or connect the GitHub repository

Only after local checks pass:

1. Create one focused bootstrap commit on `main` if this is a brand-new repository.
2. Create the GitHub repository with the confirmed owner/name and private visibility, without auto-generating a conflicting README, `.gitignore`, or license.
3. Add the remote as `origin`, push `main`, and set upstream tracking.
4. If a remote repository already exists, work on `chore/repository-foundation`, push that branch, and open a pull request; do not push directly to an established protected `main`.
5. Confirm the remote URL and the default branch through GitHub rather than assuming the push configured them correctly.

Never force-push. Never commit or expose an authentication token. Do not deploy the app in this task.

### 11. Configure GitHub repository protections

After the first workflow run establishes check names, create an active ruleset for `main` (or a branch-protection rule if rulesets are unavailable) with:

- pull requests required for subsequent changes;
- required checks `quality` and `e2e`, plus dependency review when supported;
- required branches to be current before merge;
- required conversation resolution;
- linear history;
- force pushes blocked;
- branch deletion blocked;
- administrator bypass restricted and documented.

For a solo repository, do not create a permanent self-deadlock: start with required PRs and checks but zero mandatory external approvals. As soon as an independent maintainer/security reviewer is added, require at least one approval, dismiss stale approvals, and require Code Owner review for `.github/`, transaction code, and contracts.

Enable and verify where the GitHub plan/repository visibility supports them:

- dependency graph;
- Dependabot alerts and security updates;
- secret scanning and push protection;
- CodeQL default setup for JavaScript/TypeScript;
- private vulnerability reporting for a public repository.

If a feature is unavailable, record the exact limitation in `docs/progress-tracker.md`; do not claim it is enabled.

### 12. Verify GitHub, document, and stop

Wait for the initial GitHub Actions run and inspect every check. Fix configuration failures within this task. Do not suppress a failing check or make it optional merely to turn the run green.

Update `docs/progress-tracker.md` with:

- Task 01 marked complete only if all acceptance criteria pass;
- repository URL and visibility;
- exact tool and major framework versions;
- commands run and results;
- GitHub checks and security settings actually enabled;
- unavailable features or blockers;
- next task stated only as **Task 02 — Etherlink and Morpho configuration**.

Then stop. Do not create or execute Task 02 until the user reviews this result and explicitly agrees to continue.

## Acceptance criteria

- [ ] The intended GitHub repository exists, uses the correct owner/name/visibility, and has `main` as its default branch.
- [ ] A fresh clone on Node 24 can install using the exact pinned stable pnpm version and `pnpm install --frozen-lockfile`.
- [ ] The monorepo layout and package ownership boundaries match this specification.
- [ ] Every TypeScript workspace package uses strict settings and an explicit public export.
- [ ] Next.js App Router starts locally and builds for production.
- [ ] Foundational dependencies are installed in the package that owns them; there are no hidden peer-dependency failures.
- [ ] Formatting, linting, typechecking, unit/component tests, coverage, build, and Playwright smoke test pass locally.
- [ ] GitHub `quality` and `e2e` checks pass on the pushed commit or pull request.
- [ ] Dependency review runs when supported, or its unavailability is documented accurately.
- [ ] Workflows use least privilege, no PR secrets, frozen installs, job timeouts, concurrency cancellation, and full-SHA action pins.
- [ ] Dependabot covers the pnpm workspace and GitHub Actions.
- [ ] The default branch blocks force pushes/deletion and requires PR checks for future changes without deadlocking a solo maintainer.
- [ ] Security policy and available GitHub dependency, secret, and code-scanning protections are configured.
- [ ] Only `.env.example` is tracked; no secret, key, generated build output, or local environment file is committed.
- [ ] No Etherlink/Morpho business logic, contract address, wallet flow, transaction, Solidity implementation, or Atlas code was added.
- [ ] `docs/progress-tracker.md` contains factual verification evidence and the process has stopped before Task 02.

## Required handoff format

Return:

1. GitHub repository URL and visibility.
2. Bootstrap commit SHA or pull-request URL.
3. Concise changed-file summary.
4. Exact installed Node, pnpm, Next.js, React, Wagmi, Viem, and Morpho SDK versions.
5. Local verification table with command and result.
6. GitHub checks and protection/security settings enabled.
7. Remaining blockers or unavailable paid-plan features.
8. The sentence: **“Task 01 is complete. Waiting for your approval before Task 02.”**

Do not state completion if any required local command or required available GitHub check failed.

## Primary references

- [Next.js installation and current system requirements](https://nextjs.org/docs/app/getting-started/installation)
- [pnpm installation](https://pnpm.io/installation)
- [pnpm continuous integration guidance](https://pnpm.io/continuous-integration)
- [pnpm supply-chain protections](https://pnpm.io/supply-chain-security)
- [GitHub rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets)
- [GitHub protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)
- [GitHub Actions secure-use guidance](https://docs.github.com/en/actions/reference/security/secure-use)
- [GitHub dependency review](https://docs.github.com/en/code-security/supply-chain-security/understanding-your-software-supply-chain/about-dependency-review)
- [GitHub Dependabot version updates](https://docs.github.com/en/code-security/how-tos/secure-your-supply-chain/secure-your-dependencies/configure-version-updates)
- [GitHub CodeQL default setup](https://docs.github.com/en/code-security/code-scanning/enabling-code-scanning/configuring-default-setup-for-code-scanning)
- [GitHub secret-scanning push protection](https://docs.github.com/en/code-security/concepts/secret-security/push-protection)
- [GitHub repository security policy](https://docs.github.com/en/code-security/getting-started/quickstart-for-securing-your-repository)
