# General-Purpose Two-Stage Miller Op Amp

Natural-language aliases: two-stage CMOS op amp; Miller-compensated voltage amplifier; moderate-bandwidth OTA.

## Working principle

A differential input stage provides transconductance and first-stage gain; a common-source second stage adds voltage gain and output drive. A Miller capacitor establishes a dominant pole and separates it from the output pole.

## Candidate topologies

- Differential pair with mirror load and common-source second stage
- Folded front end with single-ended output stage
- Class-AB second stage with Miller compensation

## First-order equations and budgets

- DC gain is approximately first-stage gain times second-stage gain
- Crossover is approximately input gm divided by two pi times compensation capacitance
- Slew rate is compensation charging current divided by compensation capacitance

## Implementation order

1. Choose input pair and current from noise and common mode
2. Allocate gain and headroom to both stages
3. Select compensation and zero control from load and phase-margin needs

## Simulation order

1. Check bias and open-loop poles
2. Run small and large closed-loop steps
3. Measure noise, rejection, output range, load variation, mismatch, and corners

## Common failures and diagnosis

- A right-half-plane compensation zero reduces phase margin
- The second stage cannot recover from saturation
- Mirror loading lowers first-stage gain more than expected

## Transferable simplified example

If increasing compensation removes ringing but makes settling too slow, estimate the output pole and second-stage gm. Strengthening the second stage or controlling the zero may restore separation without simply adding capacitance.
