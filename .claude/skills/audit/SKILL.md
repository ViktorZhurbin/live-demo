---
name: audit
description: Audit a package or directory and write one ranked findings doc, with no source changes. Use for "/audit", "audit this package", or a systematic pass over an area; a specific known bug is ordinary debugging.
---

# Code audit

The deliverable is **one findings doc**, `<target>/AUDIT.md`. The user picks what
to fix from it, and the fixes happen in later sessions. Source files end the
audit exactly as they started.

Take the target from the user's request, and ask if there is none. If the request
or a plan doc adds questions (dependency verdicts, an architecture review), they
are part of the audit. If `AUDIT.md` already exists, amend it.

## 1. Learn what is already decided

Read the target's `CLAUDE.md`, the ADRs, and any parked or rejected questions.
List the decisions that bear on the target. A finding that contradicts one needs
new evidence: a changed dependency, a measurement, a case the decision missed.

**Done when** the decisions list is written into `AUDIT.md`.

## 2. Trace each flow

List every non-generated file in the target with its line count, styles and
static assets included. Start at the entry points and follow the data in
execution order, reading files as the flow reaches them. Look for:

- **Behavior:** inputs, error paths, and orderings the code gets wrong; state or
  listeners that outlive their owner.
- **Boundaries:** a hop that adds nothing, a helper with one caller that hides
  more than it explains, one concept under two names.
- **Seams:** a contract that spans two flows (build to runtime, a serialization
  step). Each side's unit tests can pass while the whole is broken, so check what
  test crosses it.

**Done when** every listed file has been read. A file no flow reached is either
dead code or a missed entry point; find out which.

## 3. Compare the docs with the source

Cover the README, published docs, `CLAUDE.md`, docblocks, and the changelog's
unreleased entries. Check that each example runs, that the syntax the docs teach
appears in a test, and that the documented API matches the exports. Either side
may be the wrong one; say which.

## 4. Sweep for consistency

Inconsistency is a property of the set, so grep across all files at once. Check
the conventions the project wrote down, then naming, error construction, and
declaration style. Skip what the linter and formatter enforce. Report the whole
sweep as one finding.

## 5. Weigh the dependencies

Give each runtime dependency a verdict: **keep**, **inline**, or **replace**.
Base it on the parts actually imported, what a local version would have to
handle, and maintenance status. Claims about size need a measurement.

## 6. Try to refute each finding

Reproduce it by executing: a throwaway test, a script, a build. To show that a
test guards nothing, break the source, watch the suite stay green, then restore
the source. Vitest can hide `console.log`; `expect({ actual }).toBe("SHOW")`
prints the value in the failure diff.

Odd code is often load-bearing. Look for the reason in comments, docs, and
`git log -S` / `git blame` before calling it a defect. If intent is still unclear,
keep the finding and tag it **decision needed**.

Delete findings that fail. Mark each survivor **confirmed** (say how) or
**reasoned** (say what would confirm it).

**Done when** every finding is marked and `git status` shows only `AUDIT.md`
added or changed since you started.

## The findings doc

Write it for a reader with no context, in this order:

1. **Scope:** target, commit, date, and anything not covered.
2. **Decisions:** the list from step 1, each with its source.
3. **Verdict:** a paragraph on the architecture. A proposed restructure names the
   concrete cost of the current structure.
4. **Findings**, most severe first, grouped into themes that each fit one fix
   session. Every finding has:
   - a stable ID (`F1`), which is never reused
   - severity: **high** (wrong result or broken for users), **med** (wrong in a
     plausible case, or misleads contributors), **low** (cleanup)
   - **breaking**, **visible** (changes behavior, so it needs a changelog entry),
     or **internal**
   - confirmed or reasoned
   - `file:line`, the failure scenario, and the smallest fix
5. **Dependencies:** the verdict table.

A finding earns its place if you would fix it yourself. A short doc, or a clean
result, is a valid outcome.

Finish by giving the user the themes, the decisions you need from them, and your
recommended fix list.

## Resolving findings, in later sessions

As each finding is fixed or declined, move anything durable to its permanent home
(a code comment, `CLAUDE.md`, an ADR, the changelog), then delete the entry.
Delete `AUDIT.md` when it is empty.
