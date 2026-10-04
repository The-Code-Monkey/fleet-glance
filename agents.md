# Fleet-Glance AI Agent Instructions (`agents.md`)

Welcome, AI Agent. When working on this repository, you must strictly follow the engineering guidelines, methodologies, and rules outlined below and referenced in `rules.md`.

---

## 1. Core Methodology: Ponytail

This project follows the **Ponytail Development Methodology** (lazy senior dev mode).
Before writing any code, evaluate via the Ponytail Ladder:

1. **YAGNI:** Does this feature/abstraction need to exist at all? Challenge requirements.
2. **Standard Library:** Can native language APIs accomplish this without extra libraries?
3. **Native Platform:** Can Next.js, React, or Tailwind/HTML do this natively?
4. **Shrink:** Can logic be reduced to the absolute minimum lines?
5. **Minimum Viable:** Build the simplest working solution. No unrequested abstractions or avoidable dependencies.

### Ponytail Comments

When cutting a corner or making a deliberate simplification, document it with:

```typescript
// ponytail: <what was simplified / ceiling>. upgrade: <trigger / upgrade path>
```

Never leave ponytail comments without an upgrade trigger (`no-trigger`).

---

## 2. Strict Rule: Component Ownership (No Third-Party Component Libraries)

- **DO NOT USE ANY THIRD PARTY COMPONENT LIBRARIES.**
- This means **NO** Shadcn CLI/pre-built component files, **NO** `@base-ui/react`, **NO** Radix UI, **NO** Headless UI, etc.
- **Own all the code:** Build all custom UI components (buttons, modals, dropdowns, inputs, tabs, cards, etc.) from scratch using React/Next.js and Tailwind CSS utility classes.
- Allowed helper utilities: `clsx`, `tailwind-merge`, `lucide-react` for icons, and basic styling/animation primitives (`tw-animate-css`).

---

## 3. Agent Operational Workflow

1. **Understand:** Read existing code and context using tools before making changes. Never make broad assumptions.
2. **Plan:** Formulate a minimal, clean implementation plan adhering to YAGNI and standard libraries.
3. **Implement:** Write clean, idiomatic code adhering strictly to TypeScript, Next.js App Router conventions, and Tailwind CSS v4. Build UI components custom from scratch.
4. **Verify:** Run build/lint/test commands (`npm run build`, etc.) to ensure zero compile or type errors.

---

## 4. Ponytail Commands Reference

You can simulate or respond to these commands when requested:

- `/ponytail [lite|full|ultra|off]` - Switch intensity level (default: `full`).
- `/ponytail-review` - Review current diff for over-engineering (tags: `delete`, `stdlib`, `native`, `yagni`, `shrink`).
- `/ponytail-audit` - Audit entire repository for over-engineering.
- `/ponytail-debt` - Harvest all `ponytail:` comments into a debt ledger.
- `/ponytail-gain` - Show benchmark impact scoreboard.
