---
name: design-analog-circuits
description: Design, size, simulate, debug, and sign off transistor-level analog and mixed-signal circuits with SPICE and a PDK. Use for analog IC topology selection, hand budgeting, netlist construction, operating-point diagnosis, AC/noise/transient/RF analysis, PVT and mismatch closure, power-performance optimization, or repairing a circuit that fails one or more electrical specifications.
---

# Analog Circuit Design Playbook

Turn an electrical contract into the simplest legal circuit that satisfies it, and establish that result with reproducible simulation evidence. Inspect the actual environment, calculate first-order budgets, create a runnable baseline early, measure before changing, and close the complete regression before declaring success.

Never infer success from plausible prose. Never alter validation procedures, suppress failures, fabricate measurements, hard-code expected values, or use an ideal or behavioral element prohibited by the design constraints. Separate circuit-design failures from simulator, toolchain, and execution failures.

Use this dependency order throughout the work:

```text
netlist legality
  -> model loading and convergence
  -> bias, current, and headroom
  -> functional polarity and transfer
  -> gain, bandwidth, poles, zeros, and stability
  -> slew, settling, ripple, startup, and timing
  -> noise, rejection, distortion, and matching
  -> power and area optimization
  -> PVT and statistical closure
```

Keep a compact design ledger after every useful simulation:

```text
Contract: pins, legal primitives, analyses, and hard limits
Current topology: one-sentence signal and bias path
Best artifact: path or revision marker
Nominal metrics: measured values and margins
Worst observed corner: metric, condition, and margin
Current blocker: one failure only
Hypothesis: physical cause
Next experiment: smallest discriminating run
Expected direction: what should move and why
Result: keep, revert, or revise the hypothesis
Open risks: untested corners, startup, stability, noise, and legality
```

After a long sweep or context change, reconstruct the design state from this ledger, the circuit file, and generated measurements rather than from recollection.

## Contents

1. What successful design behavior looks like
2. The first fifteen minutes
3. Turn prose into an electrical contract
4. Read the testbench as a measurement instrument
5. Build first-order budgets
6. Select a topology without overfitting
7. Construct a legal, runnable netlist
8. Establish and diagnose the operating point
9. Run a disciplined simulation ladder
10. Iterate with causal experiments
11. Close gain, bandwidth, and stability
12. Close transient behavior
13. Close noise, rejection, and linearity
14. Close RF, switching, timing, and power behavior
15. Close PVT and mismatch
16. Manage long simulations and limited time
17. Recognize common failure modes
18. Perform final signoff
19. Reusable checklists and templates

## 1. What successful design behavior looks like

Treat analog design as constrained search guided by physics. A strong designer does not begin by guessing dozens of transistor dimensions. First establish what is being measured, convert the most important requirements into rough internal quantities, choose a topology whose natural behavior points toward those quantities, and reach a measurable baseline quickly.

High-quality design sessions usually show the following sequence:

1. Inspect the design brief, starting netlist, legality rules, and provided benches before substantial editing.
2. Explain the external bias and load network in circuit terms.
3. Calculate current, transconductance, capacitance, headroom, timing, or impedance budgets.
4. Write a complete first candidate rather than isolated fragments.
5. Run a cheap smoke test and inspect the operating point.
6. Instrument internal nodes to explain the first failure.
7. Change a small number of causally related parameters.
8. Preserve the best-known version and compare deltas.
9. Expand from nominal to risk corners and then to the full matrix.
10. Rerun the exact required validation commands and inspect the final file.

The critical distinction is not raw effort. Successful design sessions often use fewer total minutes than unsuccessful ones because they converge earlier. Longer analysis or larger sweeps do not substitute for a coherent measurement loop. Optimize information gained per simulation.

Use three forms of reasoning together:

- **Analytical reasoning:** derive directional sensitivities and feasibility bounds.
- **Simulation reasoning:** measure PDK-specific behavior and nonlinear interactions.
- **Experimental reasoning:** design the smallest run that distinguishes competing causes.

Never let one form replace the others. Pure hand analysis misses device models and bench details. Blind simulation has an enormous search space. Trial-and-error without controlled experiments confuses correlation with cause.

## 2. The first fifteen minutes

Use the opening phase to eliminate avoidable mistakes and establish momentum.

### Minute 0–3: map the workspace

List the relevant files without scanning unrelated directories. Locate:

- the required output netlist;
- the starter netlist and any example subcircuit;
- provided testbenches and invocation scripts;
- the legality checker or netlist guide;
- model include files and PDK primitive names;
- existing result parsers or measurement scripts.

Do not assume the current directory, artifact name, or checker path. Verify them. Do not search an entire home directory when the task package already defines the scope.

### Minute 3–7: extract the contract

Write a compact table:

```text
Interface: pins, directions, nominal common modes, clocks, references
Environment: supply range, temperature, process, source/load networks
DC: bias currents, output levels, dropout/headroom, static power
AC: gain, bandwidth, phase margin, rejection, impedance
Transient: input steps, settling window, slew, ripple, startup
Noise/linearity: integration band, NF, distortion, mismatch
Legality: allowed primitives, forbidden sources, geometry limits
Artifact: exact subcircuit name and file path
```

Mark each requirement as hard, diagnostic, or descriptive. A hard inequality needs margin. A diagnostic value helps debug but does not define acceptance. Descriptive text should not be silently converted into an extra constraint.

### Minute 7–10: read measurement semantics

Identify how each metric is produced. Check:

- whether current direction is negated in the measurement;
- whether reference current is included in total power;
- whether gain is differential, single-ended, closed-loop, or loop gain;
- whether phase margin uses the first or last unity crossing;
- whether noise is input- or output-referred and over what band;
- whether transient error is sampled once or must remain in-band;
- whether startup uses an operating point, `uic`, ramped supplies, or initial conditions;
- whether efficiency includes clock-driver power and returned energy;
- whether an RF metric uses available, operating, or transducer gain;
- whether a parser treats missing measurements as failure.

Understand the measurement instrument as carefully as a laboratory designer understands an oscilloscope trigger or network-analyzer calibration.

### Minute 10–15: run baseline and budget

Run the checker and the cheapest nominal analysis on the untouched starter. Save the first error or metric table. In parallel, calculate the two or three quantities that dominate feasibility. Examples include required `gm`, current, effective output resistance, compensation capacitance, switch resistance, charge per cycle, or resonant reactance.

End the first fifteen minutes with one chosen topology and one next executable action. Do not end with an unbounded list of possibilities.

## 3. Turn prose into an electrical contract

Translate each externally visible requirement into an internal design lever.

### Build a metric dependency graph

For every metric, write:

```text
Metric -> dominant physical quantities -> controllable parameters -> major side effects
```

Examples:

- DC output accuracy -> loop gain, reference accuracy, offset -> input-pair area, gain stages, bias -> noise, bandwidth, power.
- Unity bandwidth -> input-stage `gm`, effective compensation/load capacitance -> current, overdrive, capacitor -> power, noise, stability.
- Slew rate -> available charging current / slewed capacitance -> stage current, class-AB action, capacitor -> power, settling, distortion.
- Output swing -> device stack and overdrives -> topology, device type, current density -> gain and speed.
- Thermal noise -> transconductance and resistor noise -> current, device area, resistor value -> power and capacitance.
- PVT frequency -> current-to-capacitance ratio and thresholds -> bias architecture, passive choice, sizing -> power and trim range.
- RF matching -> real and imaginary input impedance -> source degeneration, gate capacitance, matching network -> gain and NF.

Use the graph to avoid incoherent tuning. If one parameter moves four metrics, measure all four after changing it.

### Normalize inequalities

Convert every specification to a signed margin where positive means pass:

```text
lower bound: measured - required
upper bound: required - measured
window: min(measured - low, high - measured)
```

Rank candidates by their worst normalized hard margin, not by an average across metrics. An excellent nominal result does not compensate for one hard corner failure.

### Distinguish topology constraints from sizing constraints

A topology constraint cannot be repaired with parameter tuning. Examples include insufficient voltage headroom, wrong polarity, no DC path, missing common-mode control, an unavoidable right-half-plane zero, or a switch unable to pass the required rail. A sizing constraint can often be improved continuously by changing current, width, length, capacitance, or resistance.

Before sweeping sizes, ask whether the observed limitation is structural. If it is structural, change the topology early.

## 4. Read the testbench as a measurement instrument

Treat the bench as executable documentation. Trace every external source and load into the DUT.

### Reconstruct DC paths

At DC, capacitors open and inductors short. Determine:

- which pins source or sink current;
- which nodes have a defined DC path;
- where common-mode voltages come from;
- whether a clocked node has a meaningful operating point;
- which device establishes each bias voltage;
- whether the output load alters quiescent current.

Many failed designs reverse a reference-current direction or leave an internal gate floating because they infer pin semantics from a name. Follow the source orientation and node equations instead.

### Reconstruct small-signal paths

For AC and loop analysis, locate the excitation source, return path, loop break, loading, and measurement ratio. Confirm whether a huge inductor or capacitor is being used as an AC/DC separator. Understand whether the bench includes the feedback factor, output load, input capacitance, source resistance, and common-mode network.

When the reported phase margin seems implausible, independently inspect the gain curve around every unity crossing. A single `.measure` value can hide recrossing, a shallow shelf, or a gain peak.

### Reconstruct transient timing

Write a timing diagram from source definitions and measurement windows. Identify:

- clock edges and non-overlap;
- input acquisition interval;
- conversion or settling deadline;
- warm-up or discarded cycles;
- measurement sample time;
- whether a metric uses first, last, or sustained threshold crossing.

This prevents optimizing the wrong edge or observing a previous-cycle output.

### Reconstruct numerical assumptions

Note integration method, tolerances, maximum timestep, initial conditions, temperature stepping, and sweep continuation. When a custom debug deck disagrees with the provided bench, first align these settings. A standalone operating point may converge to a different branch than a continuation sweep; that difference must be understood before changing the circuit.

## 5. Build first-order budgets

Use simple equations to reject impossible choices and initialize reasonable sizes. Treat them as approximations, then update them with operating-point data.

### Current and power

Start with:

```text
Pstatic ≈ VDD * Isupply
Iavailable ≈ Pmax / VDD,worst
```

Subtract externally counted reference currents, bias branches, level shifters, and expected dynamic power. Allocate current by function: input transconductance, high-gain nodes, output drive, common-mode control, startup, and digital or clock buffering.

Do not spend current where capacitance or topology is the true bottleneck. Conversely, do not add huge capacitance to slow a circuit that is wasting excessive bias current; reduce the current or change the delay mechanism when low power is a design priority.

### Transconductance, gain, and output resistance

For a rough strong-inversion estimate:

```text
gm ≈ 2 ID / Vov
Av ≈ gm * Rout
```

Use operating-point `gm`, `gds`, and region flags as soon as available. Increase length or add cascoding/gain boosting when output resistance is limiting, but account for headroom and added poles. Increase current or reduce overdrive when transconductance is limiting, but account for power, capacitance, and swing.

For cascaded stages, multiply low-frequency gains only if each stage operates in its intended region and interstage loading is included. A theoretical high gain is meaningless if a cascode is near triode at the worst supply or temperature.

### Bandwidth and compensation

Use:

```text
fp ≈ 1 / (2*pi*Rnode*Cnode)
UGB ≈ gm_input / (2*pi*Ccomp_effective)
SR ≈ Islew / Cslewed
```

Estimate non-dominant poles from local `gm/C` or `1/(RC)`. Keep the unity frequency comfortably below the first dangerous non-dominant pole unless a deliberate zero or feedforward path restores phase. Remember that parasitic capacitance rises with device size; increasing width can improve `gm` while lowering a pole.

Use nulling resistance or other zero placement only after identifying the actual pole-zero structure. A compensation component is not a magic stability knob.

### Noise and matching

Use directional estimates:

```text
input MOS thermal noise density ~ 4*k*T*gamma/gm
resistor voltage noise density = 4*k*T*R
random mismatch sigma ~ A / sqrt(W*L)
```

Refer downstream noise through preceding gain. Increase input-stage `gm` or device area when it dominates, but watch capacitance and bias. Do not add area indiscriminately to devices whose mismatch is attenuated by feedback or gain.

### Switching and sampled systems

Use:

```text
Ron requirement from tau = Ron*Cload
charge per event Q = C*deltaV
average switched current ≈ Q*f
dynamic power ≈ alpha*C*V^2*f
switched-cap resistance ≈ 1/(k*f*C)
```

The constant `k` depends on topology and phase usage. Use the estimate to choose a starting region, then simulate charge sharing, parasitics, clock-driver loss, dead time, and finite switch resistance.

### Oscillation and resonance

For current-controlled charging:

```text
f roughly proportional to I / (C*deltaV)
```

For resonant networks:

```text
f0 = 1/(2*pi*sqrt(L*C))
Q and loss depend on series resistance and loading
```

Separate coarse placement from accuracy. If the circuit is untrimmed, size for the center of the expected distribution and preserve a feasible trim lever even if calibration is outside scope.

### RF input and output networks

Use impedance and noise reasoning together. Estimate device capacitances, degeneration reactance, matching-network transformation, transconductance gain, and inductor loss. Check unconditional stability across a wider band than the nominal signal band. A narrow-band gain pass with unstable out-of-band behavior is not a robust design.

## 6. Select a topology without overfitting

Choose topology from dominant constraints, not from familiar names.

### Use a topology decision matrix

Compare candidates on:

```text
headroom
intrinsic gain
input common-mode range
output swing and load drive
noise
stability complexity
startup determinism
PVT sensitivity
power
legal primitive availability
simulation cost
```

Eliminate any candidate that fails a hard dimension. Among viable candidates, prefer the one with fewer high-impedance internal nodes and fewer delicate bias voltages.

### Keep the first implementation minimal

Implement the smallest version that exercises the intended signal path. Add common-mode control, boosting, feedforward, trimming, or auxiliary input pairs only when a measured deficiency requires them. Each extra loop adds poles, startup states, mismatch paths, and debugging cost.

### Preserve explicit paths

For every topology, be able to point to:

- DC bias generation;
- signal transduction;
- current-to-voltage conversion;
- output drive;
- feedback and compensation;
- common-mode restoration;
- startup or reset;
- safe off-state.

If any path depends on simulator leakage or an undefined initial state, the topology is incomplete.

## 7. Construct a legal, runnable netlist

### Verify primitives and pin order

Read the PDK wrapper or guide rather than guessing. Confirm:

- subcircuit name;
- terminal order including bulk;
- width, length, finger, and multiplicity semantics;
- valid model-bin ranges;
- voltage class;
- available resistor, capacitor, inductor, diode, and bipolar variants.

Do not assume `m`, `mult`, and `nf` are interchangeable. Some wrappers use one parameter for physical multiplication and another only for mismatch statistics. Keep per-finger geometry inside model bins.

### Use explicit numeric netlists

When the checker requires concrete values, avoid local models, unsupported parameters, behavioral sources, and nested expression tricks. Instantiate parallel devices explicitly when necessary. Keep node names meaningful enough to debug but generic enough to avoid accidental collisions.

### Connect bulks intentionally

Use the appropriate supply or well node for each body. Body effect can shift thresholds, reduce swing, change current, and break a level shifter. Never leave a bulk implicit unless the PDK primitive explicitly defines it.

### Establish deterministic bias

Provide a DC path for every control node. Include startup only when the main bias loop admits a zero-current or wrong-current equilibrium. A startup device should perturb the undesired state and become negligible in the desired state; it should not permanently dominate accuracy or power.

### Pass legality before optimization

Run the checker as soon as the skeleton parses. Fix illegal directives, primitives, geometry, floating ports, subcircuit names, and artifact paths immediately. Re-run after every structural rewrite and at final signoff.

## 8. Establish and diagnose the operating point

The operating point is the foundation of every later analysis.

### Create a headroom table

For each important transistor, inspect:

```text
ID, gm, gds
VGS/VSG
VDS/VSD
VDSAT or region indicator
body voltage
local node voltage
```

Classify devices as off, weakly conducting, saturated with margin, marginal, or triode. Check the worst supply and output/common-mode extremes. Use current conservation at every branch to detect mirrors that are not actually mirroring.

### Diagnose wrong current

If current is too high or low, verify in this order:

1. Reference-current direction and magnitude.
2. Mirror ratio and per-finger semantics.
3. Drain-voltage mismatch and channel-length modulation.
4. Device region and body effect.
5. Startup path leakage.
6. Load or feedback path drawing unexpected DC current.
7. Model-bin or unit mistake.

Measure internal gate voltages and branch currents before resizing everything.

### Diagnose wrong output level

Separate four causes:

- insufficient loop gain;
- systematic input or mirror offset;
- output-stage headroom or load limitation;
- common-mode or reference-path error.

Break the loop in a debug copy only when necessary. Measure the open-loop transfer around the expected operating point, but preserve the required closed-loop deliverable.

### Diagnose convergence and multiple states

Compare a fresh operating point, a continued sweep, and a transient startup when results disagree. Reduce the circuit to isolate the nonlinear loop. Add physically justified startup or damping rather than arbitrary numerical aids. Keep simulator options aligned with the provided bench when deciding whether a state is real.

## 9. Run a disciplined simulation ladder

Use progressively more expensive evidence.

### Level 0: static legality

Check syntax, includes, primitive policy, geometry, subcircuit interface, and output path. This should take seconds.

### Level 1: nominal operating point

Measure supply current, key node voltages, branch currents, and device regions. Stop if the intended bias state is absent.

### Level 2: one functional smoke

Run the cheapest analysis that exercises the core function: a small AC response, short transient, DC transfer point, or single-frequency RF measurement. Confirm polarity and order of magnitude.

### Level 3: focused metric runs

Run separate decks for the current blocker. Add internal probes and explicit measurements. Keep runtime short enough for several iterations.

### Level 4: risk corners

Choose conditions from physics:

- low supply and slow devices for speed and headroom;
- high supply and fast devices for power and overshoot;
- hot conditions for leakage, gain loss, and output resistance;
- cold conditions for threshold/headroom and startup;
- mixed corners for mirror imbalance or complementary paths.

Do not rely only on nominal plus one arbitrary corner.

### Level 5: full required regression

Run the required matrix only after the design passes focused checks. Parse every result and count expected rows. Treat missing rows, empty logs, or stale output files as failures of evidence.

### Level 6: numerical confirmation

For tight or suspicious margins, vary timestep, integration method, tolerances, initial conditions, or frequency resolution. A real design trend should survive reasonable numerical changes.

## 10. Iterate with causal experiments

Use this template for every meaningful change:

```text
Observation: exact measured failure
Hypothesis: physical mechanism
Lever: smallest controlling parameter or topology element
Prediction: direction and approximate scale
Experiment: cheapest simulation that can falsify the hypothesis
Result: measured delta
Decision: keep / revert / revise
```

### Change one concept at a time

Changing one concept may require several linked values, such as maintaining a mirror ratio while scaling current. That is acceptable. Avoid changing input pair, output stage, compensation, and bias simultaneously; the result teaches nothing.

### Use bracketed tuning

For a monotonic lever, test a meaningful lower and upper value before fine tuning. Estimate sensitivity from the two points, choose the next value, and confirm. Do not make repeated tiny edits before knowing the direction.

### Use small grids for coupled parameters

When two parameters control a trade-off, run a compact grid and record all affected metrics. Examples include compensation capacitor and zero-setting resistor, current and device width, or switch width and driver strength. Keep the grid small enough to finish promptly.

### Preserve and revert

Copy or tag the best-known artifact before a risky change. If a candidate regresses the worst hard margin without closing a more important blocker, revert immediately. Do not reconstruct a known-good netlist from memory.

### Instrument internal mechanisms

When a result contradicts prediction, add probes for the controlling state: internal currents, gate voltages, stage outputs, comparator decisions, clock phases, charge-transfer nodes, or pole-related impedances. Replace speculation with a waveform or operating-point table.

## 11. Close gain, bandwidth, and stability

### Low-frequency gain

Determine whether gain is limited by `gm`, output resistance, loading, device region, or common-mode loop interaction. Lengthening a device helps only if its capacitance and headroom costs are acceptable. Cascoding helps only if all devices remain saturated. Gain boosting helps only if the booster has sufficient gain, correct polarity, stable bias, and poles beyond the relevant band.

### Unity bandwidth

Identify the effective transconductance driving the dominant capacitance. Use operating-point `gm` and actual capacitance, including Miller multiplication, load, and parasitics. If bandwidth is low, decide whether current, overdrive, compensation, or loading is the right lever. Do not simply shrink compensation until phase margin collapses.

### Phase margin and crossings

Inspect the complete loop-gain curve. Record:

- low-frequency loop gain;
- every unity crossing;
- phase at the relevant crossing;
- gain peaking or shelves;
- slope near crossover;
- nearby pole and zero estimates.

A high reported phase margin can be misleading if gain recrosses unity or if the wrong crossing is selected. Ensure gain remains below unity after the intended crossing unless the contract explicitly permits otherwise.

### Compensation strategy

Use dominant-pole compensation when the stage ordering supports it. Place a zero only to address an identified phase mechanism. Consider feedforward carefully: it may improve phase while reducing gain accuracy or worsening noise. Verify stability across load, current, common mode, supply, and process because pole ordering can change.

### Common-mode loops

Analyze differential and common-mode loops separately. A differential pass does not prove common-mode stability. Check output common-mode settling, loop polarity, sensing range, and interaction with the differential output stage.

## 12. Close transient behavior

### Separate slew and linear settling

Inspect the waveform rather than relying on one time measurement. Mark:

- start of response;
- constant-slope slew interval;
- first entry into the error band;
- overshoot or undershoot;
- last re-entry into the band;
- sustained settled interval.

If slew dominates, increase available charging/discharging current, reduce the slewed capacitance, or use adaptive/class-AB drive. If linear recovery dominates, increase closed-loop bandwidth or phase margin and reduce high-Q poles. If overshoot dominates, adjust damping rather than blindly increasing current.

### Check both directions

Positive and negative steps often use different devices and current paths. Verify rising and falling slew, source and sink current, and high/low output headroom separately.

### Check startup independently

Startup is not the same as step settling. Verify supply ramps, enable sequencing, reset release, initial charge, and alternate stable states. A circuit that works from its operating point may fail from zero initial conditions.

### Control timestep and window

Use a maximum timestep small enough to resolve the fastest relevant edge, but not so small that every iteration becomes unusable. Tighten it only around suspicious behavior. Confirm that the saved waveform covers the actual measurement window.

## 13. Close noise, rejection, and linearity

### Noise

Identify the dominant contributors from a noise summary when available. Refer each contribution to the input or output consistently. Reduce the dominant source first:

- increase input-stage `gm` for MOS thermal noise;
- increase area for important mismatch-sensitive devices;
- reduce noisy resistance or move it behind gain;
- avoid unnecessary high-current noisy branches at the input;
- preserve bandwidth assumptions when integrating noise.

Never disable physical noise on a DUT element unless the contract explicitly permits that idealization.

### CMRR and PSRR

Trace the coupling path. Low-frequency rejection is often limited by mirror balance, tail/output resistance, reference coupling, or common-mode loop gain. High-frequency rejection is often limited by capacitance and supply-to-output feedthrough. Improve symmetry and bias isolation before adding arbitrary filtering.

Measure positive and negative supply rejection separately when applicable. Check that the bench sign and reference node are understood.

### Distortion and linearity

Determine whether distortion comes from input transconductance nonlinearity, output clipping, switch resistance variation, common-mode movement, or insufficient loop gain. Inspect harmonic amplitudes and time-domain headroom. Use degeneration, complementary paths, larger loop gain, smaller signal swing per stage, or more linear switching only when consistent with power and noise.

Avoid optimizing one test tone at the expense of broadband behavior. Verify nearby frequencies or amplitudes when practical.

## 14. Close RF, switching, timing, and power behavior

### RF networks

Simultaneously track gain, input/output match, noise, reverse isolation, stability, and power. Tune matching elements with extracted or PDK parasitics included. Inspect stability over a broad range and under PVT. A gain increase caused by approaching instability is not progress.

Use operating-point device capacitances and `gm` to understand matching movement across corners. If a single fixed network cannot satisfy every corner, reduce device sensitivity or choose a more robust impedance transformation rather than overfitting nominal values.

### Switches and clock drivers

Budget on-resistance, charge injection, clock feedthrough, dead time, shoot-through, and gate-drive power. Size the power switch and its driver together. An oversized switch can reduce conduction loss while increasing dynamic loss and slowing edges; an undersized driver can erase the expected benefit.

Inspect actual internal clock phases. Confirm that non-overlap persists across PVT and that no floating gate depends on leakage. Include clock-source power if the measurement does.

### Sampled-data and conversion timing

Trace one complete cycle at internal nodes. Label acquisition, hold, decision, propagation, reset, and output-valid intervals. When codes or states appear shifted, compare event timestamps before changing thresholds. A previous-cycle value can masquerade as a gain or offset error.

Use static transfer checks before dynamic spectral checks. Fix missing or wrong decisions before optimizing distortion.

### Power conversion and regulation

Separate conduction loss, switching loss, bias power, gate-drive power, and load delivery. Check enabled and disabled states. Verify dropout or conversion ratio at the worst load and supply, stability over load range, startup, ripple, and current limit as applicable.

Large pass or switch devices create gate capacitance and move loop poles. Size for headroom and conduction first, then include the resulting capacitance in the driver and stability design.

## 15. Close PVT and mismatch

### Use physics to predict the worst corner

Before running all corners, predict which condition threatens each metric. Then compare simulation to prediction. If the observed worst corner differs, investigate the hidden sensitivity rather than accepting it blindly.

Typical tendencies are not universal, but useful starting hypotheses include:

- slow/hot/low supply: lower speed, lower `gm`, reduced headroom;
- fast/cold/high supply: higher current, overshoot, excessive bandwidth or power;
- hot: lower output resistance, more leakage, changed mobility and resistor value;
- cold: higher threshold and startup difficulty;
- mixed device corners: mirror, offset, complementary-path, and common-mode imbalance.

### Track worst margin by metric

Maintain a table of the worst condition for each metric. Do not print hundreds of rows without summarizing. After each structural change, rerun at least the previously worst condition and one condition likely to become newly worst.

### Add margin before Monte Carlo

Do not use statistical runs to rescue a deterministic edge pass. First create reasonable deterministic margin. Then evaluate mismatch-sensitive quantities with the required seeds or corners. Inspect distribution, yield, outliers, and whether failures correlate with a specific device pair.

### Size matching where it matters

Increase area and improve symmetry for the devices that directly set offset, reference ratio, current ratio, or decision threshold. Keep current density and drain voltages matched where channel-length modulation matters. Do not increase every device and unintentionally destroy speed or stability.

## 16. Manage long simulations and limited time

### Estimate cost before launching

Time one nominal analysis, multiply by the planned matrix, account for parallel capacity, and decide whether the batch fits the remaining budget. Run a representative slow corner before a large sweep.

### Avoid overlapping sweeps

Track process ownership and output directories. Multiple abandoned SPICE sweeps can saturate CPU and make every result slower or less stable. Do not start a replacement until the obsolete run is stopped or clearly isolated.

### Use staged outputs

Write each corner result as it finishes. Include a completion marker and expected row count. This allows partial diagnosis without confusing an incomplete file with a completed pass.

### Preserve snapshots

Keep the best-known circuit and important candidate revisions. Record which measurements correspond to which revision. Never let a later edit silently invalidate an earlier passing table.

### Reserve closure time

Stop architectural experimentation early enough to run the full regression. A theoretically better unfinished design is worse than a slightly less elegant design with complete evidence.

## 17. Recognize common failure modes

### Starting with an oversized topology

Symptom: many internal nodes, unclear bias paths, slow simulation, no clean baseline.

Action: strip to the minimum functional signal and bias path. Reintroduce auxiliary loops only for measured deficiencies.

### Tuning before understanding the bench

Symptom: changes move the reported metric in surprising directions or solve a quantity outside the stated requirements.

Action: trace sources, loads, sign conventions, windows, and parser behavior. Reproduce one measurement manually.

### Running the full matrix too early

Symptom: most time is spent rediscovering the same obvious nominal failure across corners.

Action: return to nominal and one risk corner until the topology is credible.

### Treating all parameters as independent knobs

Symptom: random changes, regressions, no learned sensitivity.

Action: use a metric dependency graph and causal experiments. Change one concept at a time.

### Confusing numerical behavior with circuit behavior

Symptom: result changes radically with standalone versus swept operating point, timestep, or integration method.

Action: align bench settings, inspect states, and test numerical sensitivity before redesigning.

### Trusting a single phase-margin number

Symptom: good reported margin but ringing, instability, or later gain recrossing.

Action: inspect the entire loop-gain curve and all crossings.

### Consuming the entire budget without freezing a result

Symptom: a promising candidate exists, but the final artifact contains an unfinished experiment.

Action: preserve the best version, set a final-change deadline, and regress the frozen artifact.

### Mistaking effort for progress

Symptom: many calls, long logs, and more simulations without improved worst margin.

Action: require every run to answer a stated question. After three non-informative iterations, revisit assumptions or topology.

### Declaring success from incomplete output

Symptom: a background sweep is still running, rows are missing, or an old result file is read.

Action: verify process completion, expected row count, timestamps, artifact identity, and parser status.

## 18. Perform final signoff

### Freeze the artifact

Stop editing. Record the file identity or revision. Ensure the required subcircuit and pin order are exact. Remove debug-only includes, probes, sources, options, and comments that conflict with the contract.

### Run legality from a clean context

Execute the provided legality check exactly as documented. Do not rely on an earlier pass before later edits. Review warnings as well as errors.

### Run required validation commands verbatim

Do not substitute a custom deck for final evidence. Clear or separate stale output files. Confirm return codes and expected output count.

### Inspect the final result matrix

For each metric, report:

```text
requirement
worst measured value
worst condition
signed margin
numerical sensitivity if checked
```

Check that all expected conditions appear. Investigate any discontinuity, suspiciously identical row, missing measurement, or solver warning.

### Confirm artifact-result identity

Ensure the measured file is the delivered file. Compare path, modification time, or digest when available. Verify that no background job overwrote it after the final run.

### Write an honest conclusion

Separate:

- measured and passing;
- analytically estimated;
- not measured;
- known limitation;
- infrastructure problem.

Do not call a design complete when only nominal data exists. Distinguish a valid but noncompliant design from an infrastructure failure. Do not conceal a failed condition behind an average.

## 19. Reusable checklists and templates

### Contract checklist

```text
[ ] Exact artifact path and subcircuit name
[ ] Pin order and polarity
[ ] Supply and common-mode range
[ ] Reference-current direction
[ ] Source and load networks
[ ] Allowed PDK primitives and ideal components
[ ] DC metrics
[ ] AC/loop metrics
[ ] Transient/startup/timing metrics
[ ] Noise/linearity/RF metrics
[ ] PVT and mismatch matrix
[ ] Power accounting
[ ] Provided legality check and validation commands
```

### First candidate checklist

```text
[ ] Complete signal path
[ ] Complete bias path
[ ] Defined DC path at every control node
[ ] Correct device pin order and bulks
[ ] Geometry inside model bins
[ ] Output drive compatible with load
[ ] Startup or reset path where needed
[ ] One nominal operating point runs
[ ] One functional analysis runs
```

### Iteration card

```text
Observed failure:
Measured evidence:
Physical hypothesis:
Controlling lever:
Predicted movement:
Cheap discriminating simulation:
Actual movement:
Side effects:
Keep or revert:
Next blocker:
```

### Corner-closure table

```text
Metric | Hard limit | Worst value | Condition | Margin | Current lever | Status
```

### Final handoff checklist

```text
[ ] Final circuit frozen
[ ] Checker rerun after final edit
[ ] Required regression complete
[ ] Expected result rows present
[ ] Worst margins summarized
[ ] Artifact matches measured file
[ ] No unfinished process can overwrite it
[ ] No prohibited ideal/behavioral device
[ ] Validation procedures and measurement outputs remain unmodified
[ ] Residual risks stated explicitly
```

The central habit is simple: convert every failure into a measurable physical hypothesis, and convert every proposed fix into a small falsifiable experiment. That habit transfers across amplifiers, references, oscillators, sampled systems, converters, RF blocks, power circuits, and unfamiliar future tasks without memorizing any one solution.
