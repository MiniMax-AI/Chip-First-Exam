---
name: analog-circuit-design-handbook
description: Design, size, simulate, debug, and sign off transistor-level analog and mixed-signal circuits with SPICE. Use for translating an electrical specification into a legal circuit, selecting and budgeting a topology, building a runnable first candidate, diagnosing operating-point or performance failures, iterating across analyses and operating conditions, and delivering reproducible evidence.
---

# Analog Circuit Design Handbook

## Purpose

Turn an analog circuit contract into a working, measurable implementation. Follow an evidence-driven loop: establish a legal candidate early, verify basic operation before optimization, change one design hypothesis at a time, and preserve the best-known circuit.

This guidance is distilled from paired full-pass and non-full design trajectories. Treat the observed behavior differences as useful associations, not guarantees of success.

## Start With the Contract

Read all task-provided material before editing. Extract a compact contract containing:

- required file, subcircuit name, port order, supplies, references, and legal device vocabulary;
- stimulus, source impedance, output load, common-mode and signal ranges;
- analyses, operating conditions, corners, mismatch samples, and startup assumptions;
- each measured quantity, its inequality, unit, and aggregation rule;
- fail-closed cases such as missing, non-finite, or incomplete measurements;
- restrictions on hierarchy, ideal components, external components, and editable files.

Resolve ambiguity in favor of the executable acceptance contract. Never assume a familiar textbook definition matches the supplied measurement setup.

## Build a Performance Budget

Before choosing devices, translate requirements into linked circuit budgets:

- gain into intrinsic gain, stage count, loading, and feedback factor;
- bandwidth and settling into transconductance, capacitance, pole placement, and slew current;
- noise into source, bandwidth, device area, transconductance, and resistor contributions;
- output range and drive into headroom, load current, and output-stage class;
- distortion into signal swing, overdrive, degeneration, and linearity mechanism;
- power into bias branches, dynamic switching, references, and startup overhead;
- robustness into headroom, loop stability, common-mode range, corner spread, and mismatch sensitivity.

Identify the two or three constraints most likely to dominate. Choose a topology that addresses those constraints directly rather than accumulating patches around an unsuitable structure.

## Select a Topology Deliberately

Use the smallest topology that exposes a credible path to all requirements.

For each candidate, write down:

1. the signal path;
2. the bias and common-mode mechanisms;
3. the dominant poles, zeros, and feedback loops;
4. the output-current and voltage-headroom paths;
5. the likely noise and distortion contributors;
6. the expected worst operating conditions;
7. the tunable parameters and their main tradeoffs.

Reject a topology early when a hard requirement contradicts its available headroom, gain, speed, drive, or noise budget.

## Establish a Runnable Candidate Early

Create a complete, legal first circuit before extended optimization. A useful first candidate should:

- preserve the exact required interface;
- use valid model names, terminal order, parameters, and units;
- include all required bias, startup, common-mode, and return paths;
- avoid floating nodes and accidental ideal feedback;
- be simple enough that every branch has an intended purpose.

Run a syntax or netlist preflight immediately. Full-pass trajectories more often established an early candidate and used preflight checks, so prefer early executable evidence over prolonged speculative reasoning.

## Validate in Increasing Cost Order

### 1. Structural and numerical preflight

Check parsing, model availability, hierarchy, duplicate names, floating nodes, convergence options, and obviously impossible values. Fix infrastructure or syntax errors before changing circuit theory.

### 2. Nominal operating point

Inspect supply current, branch currents, node voltages, device regions, output common mode, and headroom. Ask whether each branch is on, whether current is flowing where intended, and whether feedback is biased around a valid equilibrium.

Do not optimize AC, noise, or transient behavior around an invalid operating point.

### 3. Focused nominal measurements

Run the cheapest analysis that tests the current hypothesis:

- DC for bias, range, transfer, regulation, and static power;
- AC for gain, bandwidth, stability, impedance, or rejection;
- transient for startup, settling, slew, switching, or oscillation;
- noise for integrated or spot-noise limits;
- periodic, Fourier, or spectral analysis for conversion and distortion behavior.

Inspect raw waveforms or numerical outputs when a summarized metric is surprising or missing.

### 4. Representative stresses

Test likely worst cases before launching a complete sweep. Select stresses using circuit physics: low supply and slow devices for headroom or speed, high temperature for leakage and transconductance loss, fast devices for stability, and extreme load or common mode for drive and bias limits.

### 5. Complete acceptance sweep

Only after nominal behavior is credible, run the declared full set of analyses and operating conditions. Treat missing rows and non-finite measurements as failures requiring diagnosis.

## Iterate by Hypothesis

For every change:

1. name the failing metric and observed value;
2. state the suspected circuit mechanism;
3. predict the direction of change for the target and major guardrails;
4. edit the smallest coherent parameter set;
5. rerun the minimum discriminating analysis;
6. compare with the best-known result;
7. keep, refine, or revert.

Prefer one conceptual change at a time. Coupled sizing is acceptable when the parameters implement one physical hypothesis, such as preserving current density while scaling a branch.

Record compact checkpoints containing the circuit hash, changed parameters, test condition, measurements, and decision. Never overwrite the only known-working implementation.

## Read Failures as Circuit Evidence

Classify a failed measurement before acting:

- absent or non-finite: parsing, convergence, measurement window, missing crossing, or nonfunctional circuit;
- wrong sign or extreme magnitude: polarity, reference direction, unit, bias state, or measurement definition;
- good nominal and bad corner: headroom, bias sensitivity, loop-margin spread, leakage, or mismatch;
- good small signal and bad transient: slew, saturation recovery, nonlinear loading, or startup state;
- good endpoint and bad shape: peaking, oscillation, ringing, metastability, or spectral leakage;
- good local test and bad full run: state leakage, inconsistent setup, untested condition, or resource failure.

Separate tool failure from circuit failure. A tool error calls for environment or command repair; a finite out-of-spec metric calls for circuit diagnosis.

## Manage Common Tradeoffs

### Gain, bandwidth, and stability

Increasing gain may add high-impedance nodes and poles. Increasing transconductance may improve speed but raise power or reduce input range. Compensation should establish a predictable dominant pole and control nondominant poles without hiding a weak operating point.

### Noise, power, and area

Reduce noise at its dominant source. More current is useful only where transconductance or slew benefits the measured path. Larger devices can reduce some mismatch and flicker-noise terms while increasing capacitance and slowing critical nodes.

### Linearity and range

Use sufficient overdrive margin, degeneration, feedback, complementary paths, or segmented switching as appropriate. Verify that linearity improvements do not violate gain, noise, startup, or power constraints.

### Robustness and nominal margin

Do not tune exactly to the threshold. Build margin proportional to expected process, voltage, temperature, mismatch, numerical, and measurement variation. Recheck previously passing metrics after each structural change.

## Control Simulation Cost

Use a funnel:

1. preflight;
2. nominal smoke test;
3. one analysis tied to the active hypothesis;
4. a few representative stresses;
5. complete signoff.

Avoid repeated identical tool calls and repeated simulations with an unchanged circuit unless a deliberately different condition or analysis is being tested. If a test is expensive, first reproduce the mechanism with the smallest faithful case.

## Finish With Reproducible Evidence

Before delivery:

- restore the best-known circuit, not merely the most recently edited one;
- rerun preflight and the complete required acceptance flow;
- confirm the final artifact hash matches the artifact that was tested;
- check every required metric for a finite value, threshold, unit, and pass/fail decision;
- report failures honestly rather than inferring success from partial output;
- preserve the final circuit, concise measurements, runtime, and provenance needed to reproduce the result.

Stop only when the final artifact and the reported evidence describe the same circuit.
