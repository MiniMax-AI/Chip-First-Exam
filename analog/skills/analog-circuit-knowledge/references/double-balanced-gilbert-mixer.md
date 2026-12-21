# Double-Balanced Gilbert Mixer

Natural-language aliases: active downconversion mixer; Gilbert cell; differential RF commutating mixer.

## Working principle

An RF transconductor converts voltage to current, and an LO-driven switching quad commutates that current into differential output components. Double balancing suppresses direct feedthrough and even-order products when device paths are symmetric.

## Candidate topologies

- Gilbert transconductor plus switching quad
- Folded mixer for lower supply headroom
- Gain-switched or current-bleeding active mixer

## First-order equations and budgets

- Conversion gain scales with RF transconductance, load impedance, and the LO switching fundamental
- Noise includes transconductor noise, switch noise, and load noise after frequency translation
- Linearity is limited by RF transconductor compression and incomplete LO switching

## Implementation order

1. Choose RF current and degeneration from noise and linearity
2. Give the LO quad enough overdrive for commutation
3. Set output load and common mode from gain, bandwidth, and headroom

## Simulation order

1. Verify DC bias and LO switching before applying RF
2. Measure conversion gain and port feedthrough spectrally
3. Run noise, compression, two-tone, isolation, mismatch, frequency, and corner analyses

## Common failures and diagnosis

- Weak LO drive leaves both switch branches partly on
- Tail or load compliance collapses during commutation
- Asymmetry converts LO or RF common mode directly to output

## Transferable simplified example

If conversion gain rises strongly with LO amplitude, inspect switching completeness. Once the quad fully commutates, further LO drive should offer little gain and mainly worsen feedthrough or stress.
