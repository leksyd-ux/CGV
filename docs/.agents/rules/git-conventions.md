# Git Conventions

Sources: AGENTS.md Section 6 (done checklist and report format), R37 (secrets), R44 (COD proof). PRD v0.3 requirement IDs.

## MUST

GIT-01. The `main` branch is protected. Nobody commits or pushes directly to `main`. All work goes through a branch and a pull request.

GIT-02. Never force-push to `main`. Never rewrite history that others have pulled.

GIT-03. Never commit a secret, an API key, a Flutterwave key, a Supabase service key, a database URL, or a `.env` file. Only `.env.example` (variable names, no values) is committed.

GIT-04. If a secret reaches git history, stop, report it, and rotate it (SEC-01). Do not try to hide it by deleting it in a later commit.

GIT-05. Every pull request lists the requirement IDs it covers (`FR-___`) and the AGENTS.md rule IDs it touches (`R___`). A pull request without them is not complete.

GIT-06. A change to `prisma/schema.prisma` and its generated migration is committed together (DB-01).

GIT-07. A change to a dependency in `package.json` is committed with the updated lockfile (CS-14).

GIT-08. Never change an applied migration file. Add a new migration instead (DB-03).

GIT-09. A pull request runs all build gates before merge: install, Prisma validate, type check, lint, build, and tests (AGENTS Section 6). A failing gate blocks the merge.

GIT-10. A pull request that adds a dependency names it, states why, and links the approval in `docs/decisions.md` (CS-12).

GIT-11. Do not commit build output or installed packages (`.next/`, `node_modules/`, coverage reports). They are excluded in `.gitignore`.

## GUIDE

G-01. Name branches with the requirement ID and a short slug, for example `fr-019-stock-decrement`.

G-02. Use Conventional Commit prefixes (`feat:`, `fix:`, `test:`, `chore:`, `docs:`) when they fit the change.

G-03. Put the requirement ID in each commit message, for example `FR-019: decrement stock once on confirmation`. This is strongly recommended for traceability.

G-04. Keep pull requests small. One requirement, or one rule group, per pull request where possible.

G-05. Squash small fix-up commits before merge.

G-06. Write each pull request description for a reviewer who has not seen the task.