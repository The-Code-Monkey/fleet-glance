=====================================================
FleetGlance — Work Resume (pick up here tomorrow)
=====================================================

Repo:  git@github.com:The-Code-Monkey/fleet-glance.git  (branch ``feat/account-settings-and-cancellation`` → **PR #46 open**)
Stack: Next.js 16 / TypeScript / pnpm 12.5.1 (``corepack pnpm``) / Vitest / ponytail style
Date of last session: 2026-09-23

Commands
========
.. code-block:: bash

   corepack pnpm test                 # run vitest suite
   corepack pnpm exec tsc --noEmit    # typecheck (clean as of now)
   corepack pnpm lint                 # eslint . (hardcore config)
   corepack pnpm exec eslint . --fix  # auto-fix pass (safely disabled 2 rules, see below)

Current goal
============
Land a follow-up commit to PR #46 with:
  1. The coverage-test additions (currently REVERTED — backups in /tmp/opencode/gf-backup/).
  2. ``eslint-config-hardcore`` fully wired up and (ideally) the codebase lint-clean.

Two user decisions already made (do not re-ask):
  * NO Stripe backfill of parent accounts — they all go through the Stripe route.
  * TypeScript 7.0.2 → downgraded to 6.0.2 (TS 7 is the Go-native ``tsgo`` with no JS API;
    typescript-eslint crashes on it). Approved.
  * Style: **Full hardcore style (auto-fix everything)** was chosen.

Work state
==========
DONE (infrastructure — currently in tree)
  - ``eslint@8.57.1`` + ``eslint-config-hardcore@50.1.0`` installed (hardcore requires legacy ESLint 8).
  - ``pnpm-workspace.yaml``: ``allowBuilds: unrs-resolver: true`` and ``overrides: typescript: 6.0.2``
    (the override also fixes sonarjs resolving TS 7; pnpm 12 reads settings ONLY from this file).
  - ``tsconfig.json``: ``target`` changed ``ES6`` → ``ES2024`` (needed for ``/v``-flag regex from
    ``regexp/require-unicode-sets-regexp``). Delete stale ``tsconfig.tsbuildinfo`` after target changes.
  - ``package.json``: added ``lint: eslint .`` script; devDeps ``eslint``, ``eslint-config-hardcore``, ``typescript@6.0.2``.
  - ``.eslintrc.json`` (untracked): extends ``hardcore``, ``hardcore/react``, ``hardcore/react-performance``,
    ``hardcore/react-testing-library``, ``hardcore/ts``; node overrides for ``app/api/**``, ``app/actions/**``,
    ``lib/**``, ``scripts/**``; test-file overrides (``jest: true``); ``ignorePatterns`` for ``.next/``, ``node_modules/``,
    ``coverage/``, ``.git/``. Root rules currently: ``"putout/putout": "off"`` and ``"react/jsx-no-leaked-render": "off"``
    (both are the unsafe-autofix workaround — do NOT re-enable).
  - One full safe ``--fix`` pass has ALREADY been applied repo-wide. Result: **3182 problems, only 2 auto-fixable**.
  - ``pnpm build`` locally is still blocked by ``ERR_PNPM_MINIMUM_RELEASE_AGE_VIOLATION`` (supply-chain policy).
    Vercel Build Command still runs ``next build & pnpm run db:migrate`` in parallel (missing ``.next/routes-manifest.json``)
    — fix to ``pnpm run db:migrate && next build`` still not applied (needs user go-ahead).

CRITICAL BUG — explain the corruption and its workaround
  - Original full ``--fix`` (putout on) CORRUPTED code: ``app/components/password-reset-form.tsx``
    had its ternary collapsed — ``mode === 'request' ? (<request fields>) : (<password fields>)`` became
    ``mode === "request" && <request fields>`` and the else branch (new-password/confirm-password fields) was DROPPED.
  - Root cause: the ``react/jsx-no-leaked-render`` autofix is misbehaving in combination (verified empirically —
    disabling it makes the corruption stop). ``putout/putout`` was ruled out (disabling alone did NOT fix it).
    Both rules are now "off" in ``.eslintrc.json`` as the workaround.
  - Current verification: ``grep -c 'mode === "request" &&' app/components/password-reset-form.tsx`` == **0** and
    ``grep -c "new-password"`` == **3** → file is CLEAN now. Tests pass.
  - Do NOT run ``--fix`` with those rules enabled.

DONE but REVERTED — coverage test additions (MUST re-apply)
  - Before the revert, the suite reached: **All files 98.33% stmts / 88.86% branch / 99.37% fn / 99.76% line;
    212 tests passing; tsc clean.** These files were wiped by ``git checkout -- .`` during the eslint debacle.
  - Backups are in ``/tmp/opencode/gf-backup/`` (NOTE: they are marked-up files mixed with the FIRST --fix
    reformatting — re-apply test logic, don't blindly copy):
      * ``account.test.dif``       — error-branch tests (failed name/email/password update, failed cancel/delete,
        wrong-password for cancel/delete; ``from()``/``setUp()`` gained an ``updateError`` param).
      * ``settings-form.test.dif`` — ``hasBilling={false}`` note test + enterprise plan label test.
      * ``stripe.test.dif``        — customer-by-email empty case, failed account update; ``updateMock`` reset added
        to the ``linkStripeAccount`` beforeEach.
      * ``subscription-checks.test.dif`` — +3 cron route tests.
      * ``vitest.config.dif``      — coverage config tweak.
      * ``admin.test.ts``, ``page.test.tsx`` — brand-new untracked files
        (``lib/supabase/admin.test.ts`` and ``app/terms/page.test.tsx``). Copy these two as-is; they did not exist at HEAD.
  - Target test files (already in tree at HEAD, need additions merged in):
    ``app/actions/account.test.ts``, ``app/actions/stripe.test.ts``, ``app/components/settings-form.test.tsx``,
    ``app/api/cron/subscription-checks/route.test.ts``.
  - Remaining account.ts gaps are unreachable defensive ``profile ?`` null guards (lines ~68, 76-77, 94-99) — skip.

CURRENT GREEN STATE
  - ``corepack pnpm test`` → 33 files / 194 tests passing (baseline PR #46 suite; coverage additions NOT yet re-applied).
  - ``tsc --noEmit`` → clean.
  - ``pnpm lint`` → 3182 errors, 2 auto-fixable. Breakdown (top offenders):
      * ~1426 ``@stylistic/max-len``   ← ponytail single-line JSX vs hardcore's 120-char limit. NO autofix.
        Config lives in ``node_modules/eslint-config-hardcore/prettier.json`` (code:120, comments:80, ignores urls/strings/
        template literals/regex). Decision needed: wrap all long JSX lines to 120, or override/soften the rule for JSX.
        This is the remaining "style decision" friction from choosing full hardcore over ponytail.
      * ~257 ``@typescript-eslint/naming-convention`` (myParamsIsRequired etc.)
      * ~138 ``@typescript-eslint/no-shadow``
      * ~100 ``unicorn/no-null``
      * ~92 ``n/no-process-env`` (server files)
      * ~81 ``total-functions/require-strict-mode`` (wants ``noUncheckedIndexedAccess`` in tsconfig — see below)
      * ~62-69 no-unsafe-member-access / react/no-adjacent-inline-elements
      * ~58 strict-boolean-expressions, ~46 no-unsafe-assignment, ~45 prefer-readonly-parameter-types
      * ~41 new-cap, ~40 prefer-destructuring / n/no-unsupported-features, ~36 no-use-before-define,
        ~32 no-magic-numbers / @shopify/jsx-prefer-fragment-wrappers, ~31 strict, ~27 react/jsx-no-bind,
        ~26 import/exports-last, plus many <20 (camelcase, id-length, no-await-in-loop, no-console,
        compat/compat, testing-library rules, regexp unicode, no-nested-ternary, sonarjs, etc.)
      * ``.github/workflows/ci.yml`` also gets linted (``yml/no-empty-mapping-value``) — needs fixing or ignoring.

Next steps (in order)
=====================
1. Re-apply the coverage test additions from the ``/tmp/opencode/gf-backup/`` diffs (merge logic into the 4 existing
   test files; copy ``admin.test.ts`` and ``page.test.tsx``). Target: return to 212 tests / ~98% coverage.
2. Verify green: ``corepack pnpm test`` + ``tsc --noEmit``.
3. Decide the ``@stylistic/max-len`` plan (1426 errors, ~45% of remaining): manual JSX wrapping vs rule override
   (e.g. raise code limit or add ``ignorePattern`` for JSX) — this flips the codebase to multi-line JSX if taken literally,
   so a deliberate choice (this was already flagged as the remaining style decision after "full hardcore" was chosen).
4. Knock down the rest rule-category by rule-category (naming-convention renames, no-shadow fixes, no-null → undefined,
   strict-boolean-expressions, prefer-readonly-parameter-types). For ``total-functions/require-strict-mode``, consider
   enabling ``noUncheckedIndexedAccess`` in tsconfig (broad impact — weigh it).
5. Re-run lint/test/tsc; commit coverage + eslint work; open follow-up PR on top of #46.
6. (Optional, needs user OK) Fix Vercel Build Command to run ``db:migrate`` before ``next build``.

SESSION LOG — 2026-09-24 (lint tail finalization)
=================================================
- FINAL END-STATE (verified in working tree; NO further editing needed):
    * ``eslint app --no-ignore`` → naming-convention = **0** (was 8), total = 743.
    * ``tsc --noEmit`` → exit 0 (0 errors).
    * ``vitest run`` → **212/212 passing** (35 files).
- The last 8 naming sites were ALL external wire contracts that CANNOT be renamed
  (renaming would break runtime): Supabase SDK option ``persistSession`` (app/actions/account.ts),
  4× ``Authorization`` header (app/api/cron/{monthly-alerts,subscription-checks}/route.ts + their
  route.test.ts; subscription-checks/route.ts also outside), Supabase column keys ``account_type``,
  ``owner_email``, ``stripe_customer_id`` (subscription-checks/route.ts types), ``session_id``
  (app/auth/create-account/page.tsx searchParams), and JS PropertyDescriptor keys ``configurable``/``writable``
  (app/components/dashboard/topbar.test.tsx).
  Resolved with per-site inline ``// eslint-disable-next-line @typescript-eslint/naming-convention``
  comments (CODE-level, idempotent — script at /tmp/fg-fix-voice.mjs; do NOT re-run blindly).
- REGRESSION TRAP discovered AND FIXED: an earlier rename pass renamed the binding
  ``result``→``view`` inside ``renderDashboard()`` (app/components/dashboard.test.tsx) but left a
  stray ``return result;`` — undefined ``result`` broke tsc (TS2304) and all 10 tests routed through
  that helper. Fixed via ``return view;``. Before fixing, tsc had 1 error and 10 tests failed;
  after: tsc exit 0 and 212/212. Lesson: when renaming a binding, grep the rest of the function
  for the old name in the same rename (``head -n`` then verify; ``sed -E` whole-file rename this time
  was clean).
- npm/pnpm: use ``corepack pnpm`` (NOT bare ``pnpm``/``npm`` — both were absent). Lint one-file
  probe: ``corepack pnpm exec eslint <path> --no-ignore``; JSON for machines via ``--format json``
  (exit 1 is NORMAL while problems exist — capture ``error.stdout``).
- Do NOT touch: ``app/components/dashboard/topbar.tsx`` + ``topbar.test.tsx`` (PropertyDescriptor keys
  ``configurable``/``writable`` are wire), ``app/components/password-reset-form.tsx`` (see earlier
  corrupted-ternary note), ``.eslintrc.json`` (except the 3 already-merged exemptions).

References
==========
- ``.eslintrc.json`` — untracked, keep. Root rules (putout + jsx-no-leaked-render "off") are load-bearing.
- ``pnpm-workspace.yaml`` — allowBuilds + TS 6.0.2 override.
- ``tsconfig.json`` — target ES2024.
- ``/tmp/opencode/gf-backup/`` — reverted coverage tests.
- ``node_modules/eslint-config-hardcore/prettier.json`` — max-len config source.