# Floating Charge-Transfer Residue Amplifier

Natural-language aliases: FCT residue stage; flying-capacitor amplifier; sampled residue transfer.

## Working principle

Flying capacitors first store a differential residue and then reconfigure so charge moves into amplifier output nodes. Capacitor ratios and charge conservation define ideal gain, while device headroom, switch sequencing, finite output impedance, and common-mode motion determine the settled result.

## Candidate topologies

- Differential floating-capacitor transfer core
- Charge-steering residue stage with reset
- Amplifier-assisted flying-capacitor transfer

## First-order equations and budgets

- Transferred charge is capacitance times voltage change
- Ideal gain follows the relevant capacitor ratio
- Settling time separates charge-limited slew from output-resistance-capacitance decay

## Implementation order

1. Draw sampling, transfer, and hold connectivity
2. Solve ideal differential and common-mode charge balance
3. Size switches and drive devices from charge and headroom

## Simulation order

1. Verify reset and stored charge before transfer
2. Inspect one transfer for current direction, common-mode movement, and endpoint
3. Check repeated cycles, parasitics, mismatch, clock skew, and corners

## Common failures and diagnosis

- A floating plate has no deterministic reset state
- Differential gain is right but common mode saturates the next stage
- Charge reverses through a body diode or unintended switch path

## Transferable simplified example

If the residue has correct polarity but wrong magnitude, compare capacitor-node charge immediately before and after reconfiguration. A discontinuity identifies switch or parasitic charge rather than amplifier settling.
