# Fleet-Glance Project Rules & Ponytail Methodology

This project follows the **Ponytail Development Methodology**—a lazy senior developer approach to building software. We prioritize simplicity, minimal code, and avoiding over-engineering over boilerplate and speculative features.

---

## 1. Core Principles (The Ponytail Ladder)

Before writing any line of code, ask these questions in order:

1. **YAGNI (You Aren't Gonna Need It):** Does this feature or abstraction need to exist at all? Challenge requirements before building.
2. **Standard Library (stdlib):** Can the language's native APIs/features do this without extra libraries?
3. **Native Platform:** Can the platform (Next.js, React, native CSS/Tailwind) do this natively?
4. **Shrink:** Can this logic be simplified into one line or a single compact block?
5. **Minimum Viable:** Build the absolute simplest thing that works. No unrequested abstractions, no avoidable dependencies, no boilerplate.

---

## 2. Ponytail Comments & Debt Tracking

When you deliberately cut a corner to simplify implementation, you **must** document it so it does not rot. Use a specific comment pattern:

```typescript
// ponytail: <what was simplified / current ceiling>. upgrade: <the trigger/action to revisit>
```

- **Example:**
  ```typescript
  // ponytail: storing state in-memory only. upgrade: persistence needed when scale exceeds 100 concurrent users
  ```
- **Rule:** Every ponytail comment must have a trigger or upgrade path. Comments without a trigger are marked as `no-trigger` and considered risky debt.

---

## 3. Technology Stack Alignment & Component Ownership

Ensure all code aligns with the existing tech stack and standard patterns:

- **Framework:** Next.js 16 (App Router) & React 19.
- **Styling:** Tailwind CSS v4 and native CSS/animations (`tw-animate-css`).
- **Database/Auth:** Supabase (`@supabase/supabase-js`, `@supabase/ssr`).
- **Payments:** Stripe (`stripe`).
- **Icons:** `lucide-react`.
- **Components & UI:** **DO NOT USE ANY THIRD PARTY COMPONENT LIBRARIES** (e.g., no Shadcn UI generated component libraries, no `@base-ui/react`, no Radix UI, etc.). You must own all the code by building all UI components (buttons, modals, dropdowns, cards, etc.) directly from scratch using Tailwind CSS utility classes and native HTML elements.

Avoid adding new dependencies unless absolutely unavoidable. Check existing imports first.

---

## 4. Ponytail CLI & Assistant Commands

When interacting with the codebase, the developer/agent can use or simulate the following commands:

### `/ponytail`

_Switch intensity level (lite | full | ultra | off)_

- **lite:** Build what is asked, name the lazier alternative in one line.
- **full (Default):** Run the complete ponytail ladder (YAGNI -> stdlib -> native -> shrink -> minimum).
- **ultra:** Deletion before addition; heavily challenges requirements before implementing them.

### `/ponytail-review`

_Review current changes for over-engineering only (not correctness)_

- Scan diff or changes and output findings one line per finding:
  `L<line>: <tag> <what to cut>. <replacement>.`
- **Tags:**
  - `delete`: Dead code or speculative feature.
  - `stdlib`: Reinvented standard library.
  - `native`: Dependency doing what the platform does.
  - `yagni`: Abstraction with only one implementation.
  - `shrink`: Same logic, fewer lines.
- End with net lines removable.

### `/ponytail-audit`

_Audit the entire repository for over-engineering (scan whole tree)_

- One line per finding, ranked by biggest cut first:
  `<tag> <what to cut>. <replacement>. [path]`
- End with net lines and dependencies removable.

### `/ponytail-debt`

_Harvest ponytail debt ledger_

- Runs `grep -rnE '(#|//) ?ponytail:' .`, skipping `node_modules`, `.next`, `.git`, etc.
- Groups by file and outputs:
  `<file>:<line>, <what was simplified>. ceiling: <limit>. upgrade: <trigger>.`
- Tags any ponytail comment without an upgrade path as `no-trigger`.
- End with the total count and count of `no-trigger` markers.

### `/ponytail-gain`

_Show measured ponytail impact scorecard_

- Report the general ponytail benchmark stats compared to no-skill AI generation:
  - **Lines of code:** 80-94% reduction (6-20% of original).
  - **Cost:** 47-77% reduction.
  - **Speed:** 3-6x faster development.
