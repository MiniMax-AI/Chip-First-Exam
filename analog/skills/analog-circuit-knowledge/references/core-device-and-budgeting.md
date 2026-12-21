# Core Device Reasoning and First-Order Budgeting

Use this guide when a design problem is still too vague to choose a topology or when simulation results do not match the intended device operating regions.

## Working principles

A MOS stage converts a controlling voltage into current through transconductance and converts that current back into voltage through an impedance. Most analog trade-offs reduce to four resources: current, voltage headroom, capacitance, and device area. Allocate them explicitly before tuning dimensions.

For a saturated device, useful first-order relations are

```text
gm/ID       sets transconductance efficiency and inversion level
gm          approximately 2*ID/Vov in a square-law strong-inversion estimate
ro          approximately 1/(lambda*ID)
intrinsic gain approximately gm*ro
pole        approximately 1/(2*pi*Rnode*Cnode)
slew rate  approximately Icharging/Cnode
```

Use these as directional models, not as replacements for model-based operating-point data. Body effect, mobility reduction, velocity saturation, channel-length modulation, and capacitance partitioning often dominate short-channel behavior.

## Core budgets

- **Current:** begin with `Itotal <= Pavailable/Vsupply`; reserve explicit shares for bias, signal path, common-mode control, startup, and output drive.
- **Headroom:** walk every stacked conduction path and add required overdrives plus signal swing. Check both polarities and common-mode extremes.
- **Gain:** factor the path into transconductance and output resistance. Identify loading that appears in parallel with intrinsic resistance.
- **Speed:** identify the high-impedance nodes and the capacitance each one must move. The slowest internal node is often more important than the nominal output pole.
- **Noise:** refer each source to the input or output before summing. Thermal voltage-noise density commonly scales with `4*k*T*gamma/gm`; resistor noise scales with `4*k*T*R` in voltage form.
- **Mismatch:** a useful area trend is `sigma proportional to 1/sqrt(W*L)`. Matching layout, gradients, current density, and operating point remain important.

## Topology selection cues

- Favor high `gm/ID` when current efficiency and low-frequency noise dominate, while checking reduced speed and larger capacitance.
- Favor longer devices when output resistance or matching dominates, while checking headroom, area, and parasitic poles.
- Add cascoding only when gain or isolation justifies lost swing and new internal nodes.
- Add a stage only when one stage cannot simultaneously supply required gain and drive.
- Add degeneration when linearity, gain definition, or process stability matters more than raw transconductance.

## Design and simulation order

1. Translate power into branch-current limits.
2. Select an inversion region and overdrive range for each functional block.
3. Write a headroom stack for the worst expected signal state.
4. Estimate transconductance, node resistance, capacitance, and the dominant pole.
5. Build the smallest complete bias and signal path.
6. Inspect operating-point currents, `gm`, `gds`, region, and node voltages.
7. Replace hand estimates with measured small-signal parameters before optimizing.

## Typical failure modes

- A device marked “on” is actually in triode, destroying gain or mirror accuracy.
- A nominally high-impedance node carries an unbudgeted capacitance and creates a hidden pole.
- A current mirror has insufficient compliance at one signal extreme.
- Bulk connection or body effect shifts the intended threshold and common-mode range.
- A larger device improves mismatch but worsens speed or startup through capacitance.
- A branch that looks negligible in DC dominates noise after input referral.

## Transferable simplified example

Suppose a capacitive node must settle faster without changing its voltage excursion. First estimate whether the response is slew-limited with `t approximately C*DeltaV/I` or small-signal-limited with `t approximately R*C`. If slew dominates, increasing transconductance alone may not help; allocate more charging current or reduce capacitance. If the pole dominates, lower node resistance, increase transconductance in the driving stage, or relocate the dominant pole. One transient with saved branch currents can distinguish the two cases.
