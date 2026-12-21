# Closure Routes by Circuit Family

Use only the section matching the active physical bottleneck. These are compact decision routes, not reference designs. The supplied interface, devices, stimulus, measurements, and limits remain authoritative.

## Bias, Reference, and Regulation

Start with DC feasibility:

1. Trace startup, bias generation, error sensing, actuation, load, and every DC return path.
2. Budget available current from the power limit and voltage headroom along the tightest stack.
3. Check the intended equilibrium and plausible unwanted equilibria, especially zero-current or saturated states.
4. Measure branch currents, device regions, output error, loop authority, and the control node's distance from its rails.

Useful first-order questions:

```text
Can the pass or control device supply the required load at the worst headroom?
Does the sensing path compare the intended quantity and polarity?
Does startup perturb the undesired equilibrium without corrupting the desired one?
Is DC loop gain sufficient before adding compensation?
Where does supply or bias variation enter the signal path?
```

If the output is pinned to a rail, first determine whether the cause is wrong feedback polarity, missing bias current, load infeasibility, or insufficient actuator range. Compensation cannot repair a nonexistent equilibrium. If nominal regulation works but line/load response fails, separate static loop gain, output resistance, current limit, and dynamic stability with the cheapest applicable DC, AC, and step tests.

When adjusting device size or current, predict the main trade: dropout/headroom, loop gain, pole location, drive, quiescent power, or startup reliability. Preserve a known-starting candidate before changing the loop structure.

## Switched, Sampled, Converter, and Power Circuits

Write the phase sequence before sizing devices. Identify which nodes are driven, floating, sampled, transferred, reset, or observed in each phase. Verify clock polarity, non-overlap assumptions, initial conditions, and a DC path for every node that requires one.

Build only the applicable budgets:

```text
settling:       Ron * C and available phase time
large-signal:   required charge / available current
ripple:         charge moved per cycle / storage capacitance
conversion:     expected state or residue after each phase
loss:           conduction, switching, and static-current components
sampling:       source impedance, aperture, charge injection, and kT/C direction
```

Begin with a short transient that proves correct phase ordering and signal direction. Inspect a few representative internal nodes rather than immediately running a long conversion or steady-state sequence. If the first cycles differ materially from later cycles, distinguish startup behavior from periodic behavior before measuring the metric.

When a dynamic check fails, classify it before resizing:

- wrong final value suggests topology, polarity, charge-sharing, or reference mapping;
- correct direction but incomplete settling suggests `Ron*C`, drive, or phase time;
- large edge error suggests feedthrough, injection, or clock overlap;
- accumulating drift suggests charge balance, leakage, common-mode control, or missing reset;
- excessive power with correct function suggests unnecessary static paths or oversized switching effort.

Do not measure a residue or output before its defined settling window. Do not hide an incorrect phase sequence by lengthening every transient.

## Oscillation, Timing, and Startup

Separate three questions: can oscillation start, does amplitude settle, and is the settled frequency or timing correct?

For a feedback oscillator, reason about loop gain and phase near startup. For a negative-resistance or resonant structure, compare available active negative conductance with loss. For a delay or relaxation structure, budget the controlling current, threshold span, capacitance, and stage delay.

Use a bounded transient long enough to distinguish slow startup from no startup, but first inspect bias and startup conditions. Track amplitude envelope and crossing intervals rather than relying on one late waveform point. A startup aid or initial condition is diagnostic unless the contract permits it as part of the circuit.

Patterns:

- no growth: missing bias, wrong feedback sign, insufficient startup gain, excessive loss, or symmetric equilibrium;
- growth followed by collapse: bias compression, control saturation, or incorrect amplitude limiting;
- sustained but wrong frequency: wrong effective delay, current, threshold span, capacitance, or resonant loading;
- irregular crossings: multiple modes, clipping, supply disturbance, numerical resolution, or a poor measurement window.

Change startup margin, steady-state amplitude control, and frequency-setting elements separately whenever possible. A larger device may improve startup while worsening loading and frequency; predict both effects.

## RF, Linearity, Mixing, and Noise

Confirm the bias point and port definitions before interpreting gain, impedance, noise, compression, or spectral results. Record source and load impedances, reference planes, signal amplitudes, frequencies, common-mode conditions, and whether a measurement is small-signal or large-signal.

Use the cheapest discriminating analysis:

- operating point for bias, region, transconductance, output conductance, and headroom;
- AC or impedance analysis for matching and small-signal transfer;
- noise analysis for referred density and source contributions;
- short large-signal transient with a defined spectral window for compression, distortion, or mixing when that is how the supplied check measures it.

Do not infer large-signal linearity from small-signal gain. Do not infer noise performance from transconductance alone when resistors, bias devices, source impedance, bandwidth, or conversion gain dominate.

When a spectral metric fails, inspect the time waveform, DC bias, fundamental amplitude, and measurement window before changing topology. Distinguish insufficient desired transfer from excessive unwanted products. Improve the identified mechanism: transconductance, switching completeness, symmetry, degeneration, headroom, matching, loading, or filtering. Each lever has a cost in noise, gain, power, capacitance, or bandwidth; name one guardrail before editing.

## Decide Whether to Resize or Change Topology

Stay with sizing when the topology has the correct function and a measured sensitivity points toward closure within legal current, voltage, capacitance, and device limits. Change topology when a first-order bound or repeated evidence shows a structural conflict, such as:

- required drive exceeding the legal current or available phase time;
- required gain or rejection exceeding credible loaded intrinsic gain;
- a headroom stack that cannot fit inside the supply range;
- startup or loop authority absent in the required condition;
- incompatible noise, linearity, bandwidth, or power budgets under the current signal path.

Before switching topology, preserve the best candidate and state which bound the new structure removes. After switching, return immediately to legality, operating point, and the cheapest functional measurement; do not continue using stale evidence from the old structure.
