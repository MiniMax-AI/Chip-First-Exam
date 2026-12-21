---
name: design-analog-circuits
description: Design, size, simulate, debug, and sign off transistor-level analog and mixed-signal circuits with SPICE and a PDK. Use for topology selection, compact hand budgeting, legal netlist construction, operating-point diagnosis, focused AC/noise/transient/RF analysis, PVT or mismatch closure, and repairing circuits that miss electrical specifications.
---

# Analog Circuit Design Loop

Produce the simplest legal circuit that satisfies the electrical contract. Reach a measurable candidate early, learn from each simulation, preserve the best verified artifact, and reserve time for exact final validation.

## Non-negotiable rules

- Modify only the declared deliverable and files the user explicitly authorizes.
- Treat the instruction, supplied benches, parser, legality checker, and PDK guide as the executable contract.
- Use custom decks only for diagnosis. Never use them to claim a pass that the supplied validation does not establish.
- Never alter tests, models, fixtures, thresholds, parsers, or result files to make a circuit pass.
- Keep one best-known circuit tied to its measured result. Do not let a later experiment silently replace it.
- Treat missing, stale, partial, or non-finite output as missing evidence. Distinguish it from a measured circuit failure.
- Do not claim unobserved hidden-verifier performance. Report exactly what was measured.

## Protect the design budget

Use the available wall time deliberately. Scale these gates to the task duration and simulator cost:

- **0–10% — understand:** map the relevant files, extract the contract, read measurement semantics, and form first-order budgets.
- **By 15% — make it real:** leave a complete legal candidate in the deliverable and run one nominal functional simulation.
- **15–70% — search:** close the dominant blocker through short causal experiments. Change topology early when the limitation is structural.
- **70–90% — broaden:** run risk corners, remaining analyses, and the complete supplied public validation.
- **Final 10% — freeze:** stop architectural exploration, restore the best artifact, rerun exact checks, and inspect the delivered file.

Adapt the percentages when one required simulation is intrinsically long, but never consume the closing reserve with an open-ended sweep or model-card investigation.

## 1. Inspect a bounded workspace

Locate only the task-relevant material:

- instruction and task metadata;
- starter and required output netlist;
- supplied checker, benches, and invocation scripts;
- PDK/netlisting guide and required model wrappers;
- existing parsers and result formats.

Use scoped file listings and targeted searches. Do not scan an entire filesystem when the task directory already defines the search space.

Before editing, write a compact contract:

```text
Deliverable: path, subcircuit name, pin order
Legality: allowed devices, passives, geometry, forbidden elements
Environment: supply, common mode, references, clocks, source/load networks
Hard metrics: comparison operator, threshold, unit, measurement condition
Coverage: process, voltage, temperature, mismatch, timing windows
Evidence: exact checker and supplied validation commands
```

Trace how each metric is measured. Confirm polarity, current direction, power accounting, feedback factor, crossing definition, transient window, initialization, loading, and missing-result behavior. A name is not a measurement definition.

## 2. Build only the budgets that choose the topology

Calculate the two or three quantities that dominate feasibility. Use rough equations to reject impossible architectures and initialize a reasonable region; update them with operating-point data later.

Examples:

```text
power/current:       Iavailable <= Pmax / VDD
gain:                Av ~ gm * Rout
bandwidth:           UGB ~ gm / (2*pi*Ceff)
slew/settling:       SR ~ I / C, then check linear settling
switching:           tau ~ Ron*C, charge per cycle ~ I/f
oscillation:         delay, RC, LC, or gm-startup condition
RF:                  required real/imaginary impedance and noise contribution
```

Include headroom and loading. Explain the signal path, bias path, feedback/common-mode path, startup/reset path, and the node most likely to limit the hardest metric.

Choose the smallest topology that naturally points toward the hard limits. Do not add cascodes, gain stages, compensation loops, startup devices, or large passive networks without naming the measured deficiency they address.

## 3. Create a complete candidate early

Write a complete circuit, not disconnected fragments. Verify:

- exact pin order and device terminal order;
- intentional bulk connections;
- legal model names, dimensions, multiplicity, and units;
- deterministic DC paths and bias generation;
- complete output, feedback, startup, reset, and enable paths where required.

Run the legality checker, then inspect the nominal operating point and one cheap functional analysis. If the intended bias state, polarity, or signal transfer is absent, stop and fix that prerequisite before optimizing downstream metrics.

Do not spend the opening phase exhaustively reading model cards. Inspect a model only when a concrete device behavior is blocking the current candidate and one measurement can test the hypothesis.

## 4. Iterate through causal experiments

Maintain this compact state after every useful run:

```text
Best artifact and measured result:
Worst hard margin:
Observed blocker:
Physical hypothesis and predicted direction:
Next cheapest discriminating run:
```

For each iteration:

1. Name one measured failure.
2. Decide whether it is structural, sizing-related, numerical, or a measurement misunderstanding.
3. Select the smallest coherent lever.
4. Predict which metrics should move and which may regress.
5. Run the cheapest simulation that can falsify the hypothesis.
6. Compare with the preserved best result; keep or revert.

Change one concept at a time. A concept may require linked changes, such as scaling a mirror while preserving its ratio. Avoid simultaneously changing topology, bias, compensation, and output drive.

Use a small bounded grid only when two coupled variables control a known trade-off. Do not launch a broad sweep merely because the search space is uncertain.

If three consecutive experiments do not improve the worst hard margin or teach a new sensitivity, stop tuning. Recheck the bench and operating point, then change the hypothesis or topology. Effort without information is not progress.

## 5. Expand simulation only after credibility

Use this evidence ladder:

1. syntax and legality;
2. nominal operating point;
3. one functional smoke analysis;
4. a focused run for the current blocker;
5. one or two physics-selected risk conditions;
6. the complete supplied public validation matrix;
7. numerical sensitivity only for tight or suspicious margins.

Choose risk conditions from the mechanism: slow/low-supply for speed and headroom, fast/high-supply for power and overshoot, hot for leakage and output resistance, cold for threshold and startup, and mixed corners for complementary or mirror imbalance.

Do not run the full matrix while nominal behavior is obviously broken. Conversely, do not keep polishing nominal performance after a credible candidate exists; move to the conditions likely to overturn it.

## 6. Triage failures before redesigning

Classify the evidence:

- **Legality/netlist:** syntax, pin order, primitive policy, geometry, include path.
- **Operating point:** wrong current, triode devices, floating node, missing startup state, headroom collapse.
- **Functional circuit:** wrong polarity, transfer, oscillation, regulation, conversion, reset, or enable behavior.
- **Metric circuit:** gain, bandwidth, stability, noise, linearity, settling, power, ripple, or matching miss.
- **Numerical:** timestep, integration, continuation branch, convergence, incomplete measurement.
- **Infrastructure:** tool service, container, filesystem, timeout wrapper, missing artifact transport.

Do not resize a circuit to fix an infrastructure failure. Do not blame infrastructure for a finite, reproducible electrical miss.

## 7. Preserve the best circuit

Before every risky topology or compensation change, preserve the current best artifact and its result identity. Prefer a verifier-backed or supplied-bench-backed candidate over a newer unmeasured edit.

If a new candidate worsens the worst hard margin without closing a more important blocker, revert immediately. If it reveals a useful mechanism, record the lesson without sacrificing the best deliverable.

Manage only processes you started. Bound long commands, keep output directories separate, and confirm that no owned background job can overwrite the frozen circuit.

## 8. Freeze and validate exactly

During the final reserve:

1. Stop editing and restore the best-known circuit.
2. Run the supplied legality command exactly as documented.
3. Run every available required public validation command verbatim from a clean output context.
4. Confirm return codes, expected row/check counts, finite values, timestamps, and artifact identity.
5. Inspect the delivered netlist for debug-only elements, stale experiments, wrong pins, or forbidden devices.

Report the result compactly:

```text
Status: ready / partial / blocked
Artifact: exact deliverable path
Topology: one-sentence architecture and bias strategy
Evidence: exact supplied checks completed
Worst margins: measured value versus requirement and condition
Residual risks: unmeasured or numerically sensitive items
```

Never replace a measured limitation with confident prose. The useful output is the circuit plus reproducible evidence.
