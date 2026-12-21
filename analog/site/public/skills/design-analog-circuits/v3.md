---
name: design-analog-circuits
description: Design and debug transistor-level analog and mixed-signal circuits with SPICE and a PDK by routing each measured failure to the smallest useful next experiment. Use for amplifier, reference, regulator, sampled-data, oscillator, RF, converter, driver, PVT, mismatch, and electrical-signoff tasks.
---

# Analog Circuit Decision Policy

Deliver a legal circuit supported by the required electrical measurements. Work from the first decisive observation, not from the amount of text read or simulations launched. Keep the best measured circuit safe while testing one physical hypothesis at a time.

## Start with an artifact and a question

Inspect only the instruction, required deliverable, supplied checker, relevant public benches, and PDK/netlisting guide. Extract:

```text
interface and exact artifact path
allowed devices and forbidden constructs
hard metrics with operators, units, loads, and conditions
scored analyses and missing-result behavior
available public checks
```

Create a complete legal candidate early. It may be simple and noncompliant, but it must contain the intended signal, bias, output, feedback or control, and startup/reset paths. Run legality, one nominal operating point, and the cheapest functional measurement. End inspection when those three actions are possible.

Never repeat an unchanged listing, search, file read, or simulation. Do not scan outside the task workspace unless a concrete missing dependency requires it.

## Select the first physical question by circuit family

Use the task identity only to choose the first measurement; do not assume a topology is mandatory unless the contract says so.

| Circuit family | Establish first | First useful model |
|---|---|---|
| Amplifier or active filter | DC bias, polarity, output headroom | `Av ~ gm*Rout`, `UGB ~ gm/(2*pi*C)` |
| Reference, mirror, or regulator | branch currents, loop polarity, startup state | current ratios, dropout/headroom, loop gain |
| Switch, sampler, ADC, or DAC | clock states, DC paths, static transfer | `tau ~ Ron*C`, charge balance, threshold/code mapping |
| Oscillator or timing circuit | startup condition and observed period | delay or `1/(2*pi*sqrt(L*C))` |
| RF interface | port bias and complex impedance | matching transformation, `gm`, loss, stability |
| Driver or power converter | enabled/disabled current paths and load delivery | conduction, switching loss, charge per cycle |

Calculate only the two or three feasibility bounds that can reject a topology or initialize sizes. Replace rough estimates with operating-point quantities as soon as they are available.

## Route the first failure

Classify the earliest failed prerequisite and take the corresponding action.

### 1. The netlist is illegal or does not run

Check the exact subcircuit name, pin and device terminal order, model names, geometry units, bulk connections, directives, and artifact path. Make the smallest syntactic or connectivity repair and rerun the same cheap check. Do not resize a circuit before it parses and loads models.

### 2. The operating point is wrong

Measure important node voltages, branch currents, `gm`, `gds`, and device regions. Check reference direction, mirror ratios, floating controls, body connections, startup leakage, and headroom. Change the bias path or topology if a required device stack cannot remain in its intended region; do not compensate a structural headroom failure with random widths.

### 3. Bias is credible but function or polarity is wrong

Apply one small DC or transient stimulus and trace it through the internal signal path. Verify feedback sign, clock phase, switch state, code mapping, enable/reset behavior, and output direction. Repair connectivity or control logic before optimizing gain, noise, speed, or power.

### 4. A finite electrical metric misses its limit

Write one dependency before editing:

```text
measured miss -> dominant physical quantity -> chosen lever -> expected movement -> likely regression
```

Examples include gain to `gm*Rout`, bandwidth to `gm/C`, slew to `I/C`, settling to bandwidth plus nonlinear recovery, noise to input-stage `gm` and resistor noise, ripple to delivered charge and storage, and matching to area and symmetry. Change one concept, run the cheapest measurement that can falsify the prediction, and compare against the preserved best result.

### 5. A measurement is missing, non-finite, or inconsistent

First decide whether the circuit, simulator, parser, or execution layer failed. Reproduce the supplied measurement with aligned options, initialization, load, and timing window. Treat a finite reproducible miss as a circuit result. Treat absent rows, stale files, solver aborts, and transport failures as missing evidence rather than zero-performance physics.

### 6. Nominal works but corners fail

Predict the mechanism at the worst condition. Recheck bias region, headroom, current, poles, startup, leakage, and complementary-device imbalance at that condition. Improve the physical margin that moved; do not average a failed corner away or sweep every dimension blindly.

## Use a bounded experiment loop

For every useful iteration, keep this card:

```text
best measured artifact:
current failing prerequisite or worst hard margin:
physical hypothesis:
one change:
one discriminating simulation:
predicted result:
actual result:
keep or revert:
```

Stop after three consecutive changes that neither improve the worst hard margin nor reveal a new sensitivity. Restore the best circuit, reread the exact measurement definition, and reconsider topology or polarity. Do not respond by enlarging the sweep.

Run expensive PVT, mismatch, noise, FFT, or long transient matrices only after their cheaper prerequisite is credible. Time one representative case before launching a matrix. Keep outputs isolated and wait for an explicit completion marker or expected row count.

## Protect the deliverable

Keep the required deliverable at the best measured state. Perform risky experiments in a reversible copy or preserve the previous content before editing. A later unmeasured circuit must never replace an earlier verified candidate merely because more work was done on it.

If time becomes short, stop exploration, restore the best artifact, and spend the remaining budget on the exact required checks. A complete measured candidate is preferable to an unfinished elaborate topology.

## Close with authoritative evidence

Freeze the delivered file, rerun legality, and execute every supplied required validation command verbatim. Confirm finite values, expected checks or rows, completion status, and artifact identity. Report:

```text
status: pass, partial, or blocked
artifact and topology
checks actually completed
worst measured value versus its requirement and condition
unmeasured or numerically sensitive risks
```

Never edit tests, parsers, thresholds, models, fixtures, or result files to obtain a pass. Never claim hidden or unmeasured performance. Separate a real electrical miss from an infrastructure failure.
