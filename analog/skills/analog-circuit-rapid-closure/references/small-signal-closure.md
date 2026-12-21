# Small-Signal Closure

Use this reference when a required result depends on linearized gain, bandwidth, stability, impedance, rejection, or noise. The goal is not a complete textbook derivation. Build the smallest physical model that predicts the next useful experiment, then replace estimates with simulator operating-point data.

## Start From the Actual Bias Point

Small-signal analysis is valid only around the operating state that the supplied bench intends to linearize. Before trusting AC or noise results:

1. Confirm supply and branch currents, internal node voltages, output common mode, and feedback equilibrium.
2. Check every signal-path, load, mirror, cascode, and control device for compliance and credible saturation margin.
3. Extract model-reported `gm`, `gmb`, `gds`, and relevant capacitances where available. Use `ro = 1/gds`.
4. Identify which impedances and capacitances load each high-impedance node. Include the next stage, feedback network, source resistance, and explicit load.
5. If a device is near triode, cutoff, or current limit, fix or understand that state before tuning poles or noise.

Square-law relations are directional estimates, not evidence. Short-channel output resistance, body effect, loading, and capacitance can make hand estimates wrong by orders of magnitude.

## Write a Five-Line Budget

Before a substantial edit, write only the applicable lines:

```text
bias/headroom: intended branch currents and tightest compliance path
gain:          each stage's effective Gm and loaded Rout; total gain estimate
speed:         dominant and next important Rnode*Cnode; expected crossover
stability:     feedback factor, crossover slope, nearby poles/zeros and other loops
noise:         dominant input-referred sources and required density/integrated budget
```

Useful first-order relations are:

```text
ro            = 1/gds
Astage        approximately Gm * Rout
Atotal_dB     approximately sum of stage gains in dB, only after loading is included
fp            approximately 1/(2*pi*Rnode*Cnode)
fu            approximately Gm/(2*pi*Cdom) for a dominant-pole transconductor
t_linear      approximately -ln(error_fraction)/(2*pi*closed_loop_bandwidth)
t_slew        approximately C*DeltaV/Iavailable
MOS input noise density squared approximately 4*k*T*gamma/gm, before other sources
resistor voltage-noise density squared = 4*k*T*R
```

Use these equations to predict direction and scale. Use the supplied measurement to determine the accepted definition and final value.

## Map the Budget to Evidence

Choose one analysis that distinguishes the active hypothesis:

- `.op`: branch current, region, `gm`, `gmb`, `gds`, capacitance, headroom, and common-mode state.
- `.tf` or a small DC perturbation: low-frequency gain and input/output resistance when supported by the bench.
- `.ac`: differential or common-mode gain, poles, zeros, crossover, rejection, and impedance around the intended bias point.
- supplied return-ratio or loop-gain bench: loop crossover and phase margin without changing the loop's DC state or loading.
- `.noise`: input/output reference, source contributions, spectral density, and integration band.
- small-step transient: linear settling and ringing; compare its time constant or ringing frequency with the AC prediction.
- large-step transient: slew, current limit, saturation recovery, or common-mode recovery. Do not label these small-signal failures merely because AC is also imperfect.

Do not invent a loop break, source reference, integration bandwidth, or phase-margin convention when the public bench already defines one. A familiar textbook setup can measure a different contract.

## Diagnose by Pattern

### Gain low, bandwidth adequate

Suspect low loaded `Rout`, a device outside saturation, weak intrinsic gain, or unexpected stage loading. Compare measured `gm/gds` and stage-by-stage gain with the budget. Longer devices, cascoding, gain boosting, or less loading can improve gain, but each can consume headroom or add a pole.

### Bandwidth low, DC gain adequate

Suspect insufficient signal-path `gm`, excess capacitance, or an unbudgeted high-impedance node. Locate the first measured roll-off and vary one driver strength or node capacitance coherently. More current may improve `gm` and slew while reducing `ro` and increasing power.

### Phase margin low, peaking or ringing present

Find the pole or zero nearest crossover and determine which physical node creates it. Also inspect common-mode and gain-boost loops; a secondary loop can destabilize an otherwise plausible differential loop. Compensation is justified only after the operating point and loop measurement are credible. Increasing compensation capacitance usually lowers crossover and slew; a series element can move a zero but must not mask a broken bias state.

### AC passes, transient settling fails

Compare a small step with the failing large step. If the small step follows the AC time constant but the large step does not, inspect `C*DeltaV/I`, saturation recovery, current limiting, common-mode excursion, and switched loading rather than adding small-signal gain blindly.

### CMRR or PSRR low

Separate differential gain from the unwanted common-mode or supply transfer. Inspect tail/source impedance, mirror compliance and ratio error, bias-node feedthrough, output common-mode loop gain, and asymmetrical loading. Compute rejection using the exact bench convention; do not infer it from differential gain alone.

### Noise high

Convert an integrated limit into a rough allowable spectral-density budget using the actual band, then inspect the simulator's contribution breakdown. Improve the dominant referred source: input-stage `gm`, resistor value, bias-source noise, device area for flicker noise or mismatch, or bandwidth shaping. Larger devices can reduce some low-frequency noise while adding capacitance; extra current helps only where it raises useful `gm`.

## Make One Interpretable Change

Select a lever whose main effect is understood:

- increasing current tends to raise `gm` and slew capability, but costs power and can lower `ro`;
- increasing width at fixed current tends toward higher `gm/ID` and lower overdrive, but adds capacitance;
- increasing channel length often raises `ro` and improves matching, but costs area, capacitance, and speed;
- adding cascoding or gain boosting raises output resistance, but consumes headroom and introduces internal poles or loops;
- changing compensation moves crossover, pole splitting, and zeros, but also changes settling and slew.

Predict the target and one guardrail before editing. Measure the focused result, compare it with the prediction, and keep or revert. If the direction or order of magnitude disagrees, inspect the operating point, loading, or measurement semantics before trying another size.

## Select Representative Stress

After nominal closure, choose stress from the suspected mechanism:

- slow devices, low supply, heavy load, or high temperature for `gm`, headroom, bandwidth, and slew risk;
- fast devices, high supply, or light load for excess crossover, peaking, power, or secondary-loop instability;
- input/output common-mode extremes for compliance and loop-authority loss;
- mismatch for offset, mirror-ratio, differential balance, and common-mode-control sensitivity.

The exact worst condition is topology-dependent. Test one likely worst condition and one orthogonal stress before the complete required sweep.

## Preserve the Plan-and-Measure Rhythm

Before the experiment, form a compact physical budget, identify the likely limiting node or device, and predict the tradeoff. Then establish a runnable measurement early, make a minimal edit, rerun the cheapest discriminating check, and stop when the contract is covered. Do not turn the budget into prolonged analysis or turn rapid iteration into blind parameter search.
