---
name: analog-circuit-failure-tree
description: Diagnose SPICE-based analog and mixed-signal circuit failures and choose the next minimal test or edit. Use for parser and convergence errors, missing or non-finite measurements, invalid operating points, gain or stability failures, transient and startup problems, noise or robustness misses, spectral failures, inconsistent results, and regressions after circuit changes.
---

# Analog Circuit Failure Tree

## First Principle

Classify the layer before editing the circuit. Preserve the failing evidence and the last best circuit, then take the smallest action that separates competing causes.

This decision tree is distilled from paired full-pass and non-full trajectories. It emphasizes behaviors associated with successful closure while avoiding task-specific answers.

## Entry Triage

Ask in order:

1. Did the command and environment start correctly?
2. Did the netlist parse and elaborate?
3. Did the analysis converge and produce finite raw data?
4. Did the measurement definition find the intended event or range?
5. Is the finite measurement outside its threshold?
6. Does the delivered circuit match the tested circuit?

Stop at the first “no.” Do not diagnose a lower layer until the upper layer is sound.

## Branch A: Tool or Environment Failure

Symptoms:

- executable, model, include, file, or permission error;
- process killed, resource exhausted, or missing output directory;
- inconsistent behavior with identical circuit and conditions;
- expected artifact absent before simulation begins.

Actions:

1. preserve the full error and command metadata;
2. verify paths, files, model availability, permissions, resources, and versions;
3. reproduce with the smallest legal invocation;
4. rerun only after the external cause is corrected;
5. avoid circuit edits unless a circuit-generated resource explosion is proven.

Classify this as infrastructure or harness failure, not circuit failure.

## Branch B: Netlist or Structural Failure

Symptoms:

- parse, unknown model, pin-count, duplicate-name, or hierarchy error;
- floating node, singular matrix, illegal parameter, or impossible unit;
- required interface not found.

Actions:

1. compare the interface exactly with the contract;
2. check model names, terminal order, includes, units, and parameter syntax;
3. find floating nodes, missing returns, contradictory sources, and accidental shorts;
4. run preflight again before any performance simulation.

If preflight passes but the operating point is invalid, continue to Branch C.

## Branch C: No Valid Operating Point

Symptoms:

- convergence failure or non-finite node/current values;
- all branches off or a branch drawing implausible current;
- output pinned to a rail;
- feedback equilibrium absent or startup state stuck.

Actions:

1. simplify to the nominal operating condition;
2. inspect supplies, references, branch currents, and critical node voltages;
3. verify current-path continuity and polarity;
4. inspect device regions and available headroom;
5. isolate startup, common-mode, or feedback loops if present;
6. change one bias or connectivity hypothesis and rerun the operating point.

Do not optimize gain, noise, or settling until this branch is closed.

## Branch D: Operating Point Exists but Is Wrong

Symptoms:

- incorrect output common mode, quiescent current, transfer direction, or range;
- intended devices are weakly on, saturated incorrectly, or starved;
- finite measurements have the wrong sign or order of magnitude.

Actions:

1. verify stimulus polarity and measurement reference;
2. reconcile branch-current sums and voltage headroom;
3. identify the node controlling the wrong equilibrium;
4. correct bias ratios, common-mode feedback, reference direction, or loading;
5. rerun DC and one guardrail measurement.

If DC behavior is credible, continue by failing analysis type.

## Branch E: Gain, Bandwidth, or Stability Failure

### Low gain

Check insufficient transconductance or output resistance, heavy loading, common-mode error, unintended local feedback, and devices outside the intended region.

Use a focused operating-point and low-frequency AC test. Change the dominant gain mechanism, then recheck headroom and power.

### Low bandwidth

Check excessive capacitance, weak drive at high-impedance nodes, compensation placement, load assumptions, and bias current. Change the dominant pole or drive mechanism, then recheck noise, power, and stability.

### Missing crossing, peaking, or poor phase margin

Inspect the actual response rather than relying on a missing summary value. Identify dominant and nondominant poles, right-half-plane zeros, feedback polarity, and load sensitivity. Adjust compensation or node impedance with one hypothesis at a time. Recheck both nominal and fast-device conditions.

## Branch F: Transient, Settling, Slew, or Startup Failure

Symptoms:

- slow edge, asymmetric slew, ringing, nonsettling plateau, overshoot, wrong final value, or failed startup.

Actions:

1. separate small-signal settling from current-limited slew;
2. inspect internal saturation and recovery;
3. compare source and sink current paths;
4. check load, feedback, switching phase, and initial conditions;
5. inspect a waveform window long enough to distinguish slow settling from no settling;
6. adjust the responsible current, compensation, or startup mechanism;
7. rerun stability and static-power guardrails.

## Branch G: Noise, Distortion, or Mismatch Failure

### Noise

Find the dominant contributor and the bandwidth over which it matters. Adjust transconductance, device area, resistance, bias, or bandwidth only where it reduces referred noise. Recheck capacitance, speed, power, and stability.

### Distortion

Check signal headroom, device overdrive, switching discontinuities, common-mode movement, and output loading. Use degeneration, feedback, complementary operation, or segmentation as appropriate, then recheck gain and noise.

### Mismatch or spread

Check sensitivity to device area, current density, high-impedance nodes, startup state, and loop strength. Fix deterministic bias and headroom problems before increasing area or adding margin.

## Branch H: Spectral, Oscillator, or Sampled-System Failure

Symptoms:

- no tone, wrong frequency, low amplitude, excess spurs, poor spectral ratio, or inconsistent sampled measurement.

Actions:

1. confirm startup and steady-state windows separately;
2. verify sampling rate, observation length, coherent-window assumptions, and node selection;
3. distinguish no oscillation or conversion from a measurement-window failure;
4. inspect edge rate, duty cycle, settling between phases, charge transfer, and clock overlap;
5. change one energy, timing, loading, or regeneration mechanism;
6. rerun a short waveform before a long spectral analysis.

## Branch I: Missing or Non-Finite Measurement

Do not treat a missing measurement as zero or as a threshold miss.

Determine whether the required event never occurred, the measurement window excluded it, the waveform is non-finite, the analysis ended early, or the parser failed to extract a valid scalar.

Then:

- repair the circuit when the physical event is absent;
- repair the setup when the event exists but the measurement cannot see it;
- repair the tool flow when raw output exists but extraction fails.

Preserve the distinction in the final diagnosis.

## Branch J: A Change Caused Regression

Actions:

1. compare against the stored best circuit and measurements;
2. identify every parameter changed since that checkpoint;
3. revert the batch;
4. reapply one conceptual change at a time;
5. retest the target plus the most coupled guardrail;
6. keep only measured improvements.

Do not continue stacking compensating edits onto an unverified regression.

## Avoid Unproductive Loops

Stop and reframe when:

- an identical tool call is repeated without new information;
- the same simulation is rerun without circuit or analysis changes;
- several edits contradict their predicted direction;
- expensive sweeps are launched before nominal behavior works;
- raw measurements disagree with the summary and remain uninspected;
- the current circuit has drifted from the best checkpoint.

Return to the earliest branch with uncertain evidence and run one discriminating test.

## Close the Diagnosis

Report:

- failing layer and direct mechanism;
- evidence that distinguishes it from adjacent branches;
- smallest corrective action;
- measurements that must improve;
- guardrails that must be rechecked;
- whether the final artifact was actually tested.

Use “unknown” when the distinguishing evidence is absent. Never assign circuit blame from a tool failure or infer tool failure from a legitimate finite low score.
