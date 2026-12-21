---
name: analog-circuit-compact-workflow
description: Execute a short, bounded, evidence-driven workflow for SPICE-based analog circuit tasks. Use when time or tool calls are limited, when a design loop is meandering, or when a fast path is needed from specification to a runnable candidate, focused simulations, targeted revisions, and final regression.
---

# Analog Circuit Compact Workflow

## Operating Rule

Reach a legal runnable circuit quickly, then spend the remaining budget on measured bottlenecks. Preserve the best-known candidate throughout.

This workflow is distilled from paired full-pass and non-full trajectories. Early candidates, preflight, and measured iteration were positively associated with success; they are process guidance, not a causal guarantee.

## Phase 0: Make a One-Screen Contract

Before editing, capture only what controls acceptance:

- required file, interface, legal devices, supply, bias, source, and load;
- analyses and operating conditions;
- metric, inequality, threshold, and unit for every required check;
- missing-data and non-finite failure rules;
- editable-file and topology restrictions.

Mark the likely dominant constraint and one likely worst condition. Do not reread material without a specific unresolved question.

## Phase 1: Produce the First Candidate

Within the opening portion of the tool budget:

1. choose the smallest credible topology;
2. estimate headroom, current, transconductance, gain, poles, and load drive;
3. write a complete circuit with the exact interface;
4. run syntax and model preflight;
5. fix structural errors immediately.

Favor a complete imperfect circuit over a long plan with no executable artifact.

## Phase 2: Prove Basic Operation

Run the cheapest nominal test that answers, “Does the circuit operate?”

Check:

- finite operating point;
- intended branch currents;
- sensible node voltages and device regions;
- output common mode or static transfer;
- finite supply current and no floating state.

If basic operation fails, stay here. Do not launch costly sweeps.

## Phase 3: Close One Bottleneck at a Time

Repeat this compact loop:

1. read the current worst required metric;
2. name one physical mechanism;
3. make one coherent edit;
4. run the smallest analysis that can confirm or reject it;
5. compare with the best-known candidate;
6. keep or revert;
7. update one-line notes.

Use notes in this form:

`observation -> hypothesis -> edit -> measured effect -> keep/revert`

Do not change topology, bias, compensation, and device scale simultaneously unless they form one inseparable mechanism.

## Phase 4: Expand Coverage Gradually

After nominal checks are credible:

1. test one likely worst condition;
2. test an orthogonal stress condition;
3. rerun guardrails affected by the last edit;
4. run the complete required sweep only when focused tests pass.

Treat missing or non-finite measurements as active failures. Inspect the raw result before tuning blindly.

## Stop Rules

Interrupt the loop when any of these occurs:

- the same command is repeated without new evidence;
- the same simulation is rerun on the same circuit and conditions;
- several edits fail to move the target in the predicted direction;
- a previously passing metric regresses without a tracked tradeoff;
- the latest circuit is worse than a stored checkpoint;
- remaining time is insufficient for final regression.

When interrupted, return to the last best checkpoint, reconsider the mechanism, and choose a smaller discriminating test.

## Budget the Last Portion for Regression

Reserve time to:

- restore the best circuit;
- rerun preflight;
- run all required checks and operating conditions;
- confirm finite measurements and explicit decisions;
- verify that the tested artifact hash equals the delivered artifact hash.

Do not end with an untested edit. A known passing checkpoint is more valuable than a speculative final change.

## Minimal Checklist

- [ ] Acceptance contract extracted
- [ ] Runnable candidate written early
- [ ] Syntax and model preflight passed
- [ ] Nominal operating point credible
- [ ] Active bottleneck measured
- [ ] Each edit tied to one hypothesis
- [ ] Best-known circuit preserved
- [ ] Representative stresses tested
- [ ] Complete final regression run
- [ ] Delivered artifact matches tested artifact
