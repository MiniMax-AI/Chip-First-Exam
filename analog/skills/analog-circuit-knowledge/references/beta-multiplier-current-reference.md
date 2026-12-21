# Beta-Multiplier Current Reference

Natural-language aliases: self-biased current reference; resistor-degenerated mirror; constant-gm bias cell.

## Working principle

A ratioed device pair and source-degeneration element form a self-consistent current. Local feedback forces a voltage difference related to device overdrive across the resistor, while mirrors distribute the resulting bias.

## Candidate topologies

- Basic ratioed MOS beta multiplier
- Cascoded beta multiplier for supply isolation
- Replica-started beta multiplier with buffered output

## First-order equations and budgets

- Reference current scales with the squared ratio-dependent overdrive divided by resistance in a square-law estimate
- A related design target makes gm times resistance approximately constant
- Output error follows mirror mismatch, finite output resistance, and compliance

## Implementation order

1. Solve the intended current from ratio and resistance
2. Check voltage headroom around the self-bias loop
3. Add a weak startup path and isolate the output mirror

## Simulation order

1. Test zero-current and intended equilibria with supply ramps
2. Sweep output voltage for compliance and supply for line sensitivity
3. Run temperature, passive spread, mismatch, and startup repetition

## Common failures and diagnosis

- The circuit remains at zero current
- Startup never turns off and raises the reference
- Output loading changes core current through an inadequately isolated mirror

## Transferable simplified example

If supply sensitivity is poor while core branch current is stable, the output mirror rather than the self-bias loop is limiting. Improve mirror compliance or buffering without retuning the core ratio.
