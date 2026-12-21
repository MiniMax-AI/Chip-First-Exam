# Simulation, Robustness, and Evidence

Use this guide to turn a plausible schematic into reproducible evidence without wasting time on broad sweeps before nominal operation is credible.

## Evidence ladder

1. Parse and elaborate the netlist; confirm model and parameter resolution.
2. Solve the nominal operating point and audit branch currents and device regions.
3. Run one cheap functional experiment for polarity, transfer direction, startup, or switching sequence.
4. Run focused DC or small-signal analyses for the dominant specification.
5. Run noise, distortion, transient settling, startup, and clocked behavior as relevant.
6. Expand to physics-selected process, supply, temperature, and load conditions.
7. Add mismatch or statistical sampling only after deterministic corners are understood.
8. Repeat tight margins with stricter numerical controls and a clean initial state.

## Analysis choices

- **Operating point:** verify saturation, compliance, common-mode state, current balance, and loop bias.
- **DC sweep:** expose transfer range, hysteresis, regulation, compliance, monotonicity, and static nonlinearity.
- **AC or loop gain:** measure gain, poles, zeros, crossover, return ratio, and rejection around a valid bias state.
- **Noise:** define input referral, integration band, source impedances, and cyclostationary assumptions before integrating.
- **Transient:** separate slew, linear settling, switching feedthrough, recovery, startup, and steady-state windows.
- **Periodic or spectral analysis:** remove startup, choose coherent windows when possible, and state whether harmonics, spurs, or broadband noise are included.

## Selecting stress conditions

Choose corners from mechanisms rather than labels alone:

- low supply and slow devices for headroom and speed;
- high supply and fast devices for power, overshoot, and switching loss;
- high temperature for leakage and reduced output resistance;
- low temperature for threshold, startup, and timing shifts;
- mixed device corners for complementary-path imbalance;
- load extremes for loop crossover, settling, and current limit;
- mismatch for offset, current-ratio, latch, and common-mode sensitivity.

## Numerical discipline

Keep simulator settings fixed while comparing circuit changes. Tighten tolerances only after identifying a numerical symptom. Limit maximum timestep from the fastest relevant edge or oscillation, not the total run length. Use startup aids or initial conditions only when they represent a physical mechanism or a diagnostic experiment; then remove or justify them.

Treat missing measurements, non-finite values, incomplete sweeps, and parser failures as missing evidence. Do not reinterpret them as passing or as measured electrical failures.

## Typical failure modes

- AC analysis linearizes around an unintended operating state.
- A transient window includes startup and corrupts steady-state metrics.
- A timestep is too coarse to capture a narrow pulse or crossing.
- Noise is integrated with the wrong reference quantity or bandwidth.
- A loop is broken in a way that changes the operating point.
- Monte Carlo appears to improve because failed samples were silently discarded.
- Parallel jobs overwrite shared output files or reuse stale results.

## Transferable simplified example

If a feedback amplifier rings only in a long system transient, first reproduce the same operating point in a short loop-gain experiment. Then compare the predicted crossover and phase margin with the ringing frequency. If they align, compensation is implicated. If they do not, inspect slew recovery, common-mode saturation, current limiting, or a switched load. This sequence avoids tuning compensation to mask a nonlinear recovery problem.
