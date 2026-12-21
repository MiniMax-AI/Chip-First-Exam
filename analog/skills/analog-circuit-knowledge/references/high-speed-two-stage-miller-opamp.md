# High-Speed Two-Stage Miller Op Amp

Natural-language aliases: wideband two-stage op amp; Miller-compensated high-speed amplifier; fast voltage-feedback OTA.

## Working principle

A high-gain input stage drives a second voltage or output stage. Miller capacitance creates a dominant pole through feedback, while a controlled zero and sufficiently high secondary poles preserve phase margin at a high crossover frequency.

## Candidate topologies

- Differential pair plus common-source second stage
- Folded input stage followed by class-AB output
- Two-stage fully differential path with common-mode loop

## First-order equations and budgets

- Crossover frequency is approximately input-stage gm divided by two pi times compensation capacitance
- Slew rate is available compensation-node current divided by compensation capacitance
- Second-stage gm must place the output-related pole beyond crossover under load

## Implementation order

1. Allocate gain and current between the two stages
2. Choose compensation from crossover and slew budgets
3. Add zero control and verify second-stage output swing

## Simulation order

1. Check operating point and open-loop poles at nominal load
2. Run small and large closed-loop steps separately
3. Sweep load, common mode, supply, corners, noise, rejection, and distortion

## Common failures and diagnosis

- A feed-forward right-half-plane zero removes phase margin
- Large-signal settling is current-limited despite adequate small-signal bandwidth
- A high-impedance first-stage node clips and recovers slowly

## Transferable simplified example

If a small step is fast but a large step is slow, compare compensation-node current with required charge. Increase charging current or reduce compensation only after confirming phase margin remains adequate.
