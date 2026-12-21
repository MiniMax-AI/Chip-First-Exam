---
name: analog-circuit-knowledge
description: Route analog, mixed-signal, RF, clocking, and power-circuit questions to compact domain guides covering operating principles, topology choices, first-order equations, design budgets, simulation order, and failure diagnosis. Use when analyzing or planning transistor-level circuits, comparing architectures, creating a first-pass design strategy, or diagnosing measured circuit behavior.
---

# Analog Circuit Knowledge Router

Start from the external function and dominant energy or information path. Use the natural-language aliases in [topic-index.md](references/topic-index.md) to select the closest specific circuit guide. Load one topic first; add a cross-cutting guide only when the problem genuinely spans it.

## Route the problem

- Match an explicit circuit name directly, such as a charge pump, ring amplifier, transimpedance stage, sampled converter, regulator, frequency divider, or tuned oscillator.
- If only a function is given, compare the aliases for the signal domain, feedback form, energy-transfer mechanism, clocking style, and output load.
- If two topics are plausible, choose the one that contains the dominant limiting mechanism and mention the adjacent guide instead of loading many files.
- Do not infer benchmark identity, acceptance limits, interfaces, or implementation details from this knowledge base.

Read [core-device-and-budgeting.md](references/core-device-and-budgeting.md) when device operating region, noise, mismatch, headroom, or power allocation is unclear. Read [simulation-and-robustness.md](references/simulation-and-robustness.md) before expanding from nominal behavior to corners, mismatch, or long transients.

## Work in this order

1. Restate the function, load, excitation, supply, and user-provided limits.
2. Draw the signal, bias, feedback, common-mode, startup, and clock paths.
3. Form only the first-order budgets that can reject a topology or size its critical devices.
4. Choose the simplest topology whose natural strengths match the hardest constraints.
5. Establish a legal operating point and one cheap functional result before broad simulation.
6. Change one physical concept at a time and preserve the best measured candidate.
7. Expand to stability, noise, linearity, corners, mismatch, startup, and timing as appropriate.

## Report compactly

State the selected architecture, controlling equations, assumed operating region, dominant trade-off, cheapest next simulation, and remaining unmeasured risk. Keep user-supplied limits distinct from estimates. Never present a topology name or an unmeasured expectation as evidence.
