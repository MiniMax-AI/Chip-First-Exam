---
name: analog-circuit-rapid-closure
description: Rapidly close SPICE-based analog and mixed-signal circuit tasks with a runnable baseline, a bounded physical budget, short evidence-driven iterations, and protected final signoff. Use when a task supplies a circuit deliverable and public development checks, especially when long exploration or repeated simulation would waste the design budget.
---

# Analog Circuit Rapid Closure

Reach a legal, measured candidate early. Think deeply only where the next physical decision depends on it, then let the smallest relevant simulation decide.

## Protect the Time Budget

Scale these gates to the available wall time and the cost of the required simulations:

- **0–10% — understand:** extract the executable contract, measurement semantics, and the two or three first-order budgets that choose the topology.
- **By 15% — make it real:** leave a complete legal candidate in the deliverable and obtain one finite nominal functional measurement.
- **15–70% — close:** attack the dominant blocker with short causal experiments. Change topology early when a first-order bound or measured mechanism says sizing cannot close it.
- **70–90% — broaden:** run the remaining required checks and the conditions most likely to overturn the nominal result.
- **Final 10% — freeze:** stop open-ended exploration, restore the best candidate, run exact signoff, and inspect the delivered file.

Adapt a gate when one required simulation is intrinsically long, but never spend the final reserve on a new topology, a broad sweep, or unbounded research.

## Choose the Opening Mode

Make one bounded pass over the instruction, deliverable, starter material, and public development checks. Extract the required interface, legal elements, operating conditions, measured quantities, limits, and failure semantics.

Then choose exactly one path:

- If the starter is runnable, run the cheapest public check immediately and use its measurements as the baseline.
- If the deliverable is missing or only a placeholder, choose the simplest credible topology from short headroom, current, transconductance, pole, load, and timing budgets; create a complete legal candidate, then run one public check.
- If a concrete syntax, model, tool, or execution error blocks either path, investigate only that error and return to the deliverable as soon as it is resolved.

Do not inventory the PDK, survey unrelated tools, or search broadly before an observed error requires it. If the preferred editing helper is unavailable, probe once, select one permitted fallback, and continue; tool discovery must not become the task.

## Maintain a Small Closure State

Create a compact scratch worksheet after the first credible run and update it only after meaningful evidence:

```text
Best tested candidate:
Prerequisite blocker:
Worst normalized hard margin:
Observed physical bottleneck:
Current hypothesis:
Next experiment and predicted direction:
Stop, keep, or revert condition:
```

Do not accumulate a long narrative or repeatedly reread unchanged material. The worksheet is a decision aid, not an additional deliverable unless the task asks for it.

Represent the acceptance contract as one row per hard check:

```text
check | dependency tier | measured value | requirement | normalized margin | evidence state | candidate
```

Use four evidence states:

- **PASS:** a finite, credible measurement satisfies the requirement.
- **ELECTRICAL_FAIL:** a finite, reproducible measurement misses the requirement.
- **UNKNOWN:** the required condition was not measured or no result was produced.
- **INVALID:** syntax, convergence, parsing, stale output, infrastructure, or configuration identity makes the result unusable.

`UNKNOWN` and `INVALID` block a claim of closure, but they are not electrical zeroes and must not trigger blind circuit sizing. Repair or replace the evidence path first.

Do not compare raw margins expressed in unlike units. For a lower bound, use `(value - limit) / scale`; for an upper bound, use `(limit - value) / scale`; for an interval, use the smaller normalized distance to either boundary. Choose one physically meaningful scale for each check from its tolerance or engineering range and keep it fixed. If no defensible scale exists, preserve priority tiers instead of inventing a cross-metric ranking.

Work in dependency order: evidence integrity; interface and legality; operating point and basic function; measured hard failures; uncovered required conditions; then fragile passing margins. Within the active tier, attack the worst normalized negative margin. Never optimize a sum or average while a prerequisite or required row remains unresolved.

## Route by the Dominant Mechanism

Classify the present blocker by physical mechanism, not merely by the task's name:

- For incremental gain, bandwidth, stability, impedance, CMRR, PSRR, or noise, read [references/small-signal-closure.md](references/small-signal-closure.md).
- For bias, reference, regulation, switching, sampling, conversion, power delivery, oscillation, timing, RF, or large-signal linearity, read only the applicable section of [references/family-closure.md](references/family-closure.md).

References provide topology-selection questions, first-order bounds, and diagnostic routes. They do not replace the supplied measurement definitions. Read only the section needed for the active bottleneck.

## Close Small-Signal Questions Physically

When acceptance depends on incremental gain, bandwidth, stability, impedance, CMRR, PSRR, or noise, read [references/small-signal-closure.md](references/small-signal-closure.md). Use its compact operating-point-to-small-signal workflow before making a topology or compensation change.

Use a bounded physical budget followed by a rapid measurement loop: predict the controlling `gm`, `gds`, node resistance, capacitance, pole, or noise source; then use the cheapest supplied `.op`, `.tf`, `.ac`, loop-gain, impedance, or `.noise` experiment that can confirm or reject that prediction. Never optimize an AC or noise result around an invalid operating point.

## Run the Evidence Loop

For each iteration:

1. Read the raw result and identify the worst required check.
2. State one physical explanation for that result.
3. Predict how one coherent change should move the target and its main tradeoff.
4. Change the smallest useful set of topology, bias, compensation, or dimensions.
5. Run the cheapest analysis that can distinguish whether the explanation was right.
6. Compare against the best candidate; keep the change only if the evidence supports it, otherwise revert.

If three consecutive experiments neither improve the active hard margin nor reveal a new sensitivity, stop that tuning direction. Recheck the measurement and operating point, then change the hypothesis or topology. More trials without new information are not progress.

Before launching a custom diagnostic, state four things: the question, the result that would distinguish the competing explanations, the maximum candidate or runtime budget, and the keep/revert/stop decision for each outcome. End the branch when that decision is available. A sweep without a decision rule is not progress.

Use independent lightweight tool calls in parallel when they answer independent questions. Do not launch concurrent expensive simulations unless an explicit job budget permits it. Keep dependent edit-and-measure steps sequential so each result has a clear cause.

When variants or corners do run concurrently, give each one an immutable candidate netlist, generated bench, output file, and log path. Never let parallel jobs share a writable temporary netlist or result file. Accept a row only after checking that job's return code, expected finite measurements, and configuration identity.

If the supplied checks produce unwieldy raw output or do not expose a compact diagnostic view, create a temporary measurement driver outside the deliverable only when it answers the current hypothesis. Preserve the supplied stimulus, operating conditions, measurement definitions, and failure semantics. Capture the simulator return code and enough stdout/stderr to diagnose failure; treat missing or non-finite measurements as failures. A temporary driver is diagnostic evidence, never a substitute for the untouched authoritative public checks at final signoff.

Do not:

- repeat an unchanged simulation without a new question;
- change several unrelated mechanisms at once;
- optimize a proxy while an authoritative public measurement is available;
- continue model-card or device-bin research without a measured device-behavior question and a bounded experiment;
- replace, edit, or weaken the supplied benches, verifier, or task contract.

## Triage Before Redesigning

Assign every blocker to one primary class before changing the circuit:

- **Legality or netlist:** syntax, interface, pin order, primitive policy, geometry, model, include, or unit error.
- **Operating point:** wrong current, cutoff or triode operation, floating node, missing startup state, or headroom collapse.
- **Functional:** wrong polarity, transfer, regulation, conversion, oscillation, reset, enable, or phase sequence.
- **Metric:** finite credible behavior that misses gain, speed, stability, noise, linearity, power, ripple, settling, or matching.
- **Numerical or measurement:** convergence branch, timestep, incomplete window, parser, missing row, or non-finite result.
- **Infrastructure:** simulator service, container, filesystem, timeout wrapper, or artifact transport.

Do not resize a circuit to fix an infrastructure or parsing failure. Do not blame infrastructure for a finite, reproducible electrical miss. If a custom test disagrees with a supplied test, first compare stimulus, loading, initialization, measurement window, and metric definition; the supplied contract remains authoritative.

## Escalate Deliberately

Use the lowest-cost validation that matches the current uncertainty:

1. syntax, interface, and legality;
2. nominal operating point or static function;
3. the focused metric currently limiting acceptance;
4. one likely worst condition and one orthogonal stress;
5. the complete public regression.

Stay at a level until it produces finite, credible measurements. A missing or non-finite measurement is a failure to diagnose, not a value to tune around.

Map every stated hard requirement to evidence. Mark a requirement `UNKNOWN` when the supplied checks do not exercise it; use a faithful bounded diagnostic when possible, but never turn a custom result into an authoritative pass.

Escalate from sizing to topology only when measured evidence shows that the present structure cannot provide the required headroom, gain, drive, bandwidth, stability, timing, noise, or robustness. Conversely, do not spend many sizing iterations rescuing a topology that violates a first-order physical bound.

## Protect Progress

Before a risky topology or large parameter change, preserve the current best circuit and its result. If a change regresses an accepted metric without a deliberate trade, restore the best version rather than stacking compensating edits on an unproven branch.

When a public check passes, protect it as a guardrail rather than spending effort on unnecessary margin. Move to uncovered acceptance conditions or final signoff, and recheck protected metrics after changes that can affect them. A known passing circuit is more valuable than a speculative last improvement.

Once one exact candidate passes every required public check, freeze it as the submission candidate. Attempt a post-pass margin improvement only when the acceptance vector names a genuinely fragile margin, one bounded change has a physical prediction, and enough time remains to run the complete affected regression and restore the frozen candidate. Otherwise stop editing.

## Finish on Evidence

Reserve enough time to restore the best candidate and run, in order:

1. the supplied legality or structural check;
2. the complete required public regression;
3. any explicitly required representative corner or robustness check;
4. a final confirmation that the tested deliverable is the file being submitted.

Never finish immediately after an untested edit. The exact submitted bytes, after the last edit or restore, must be the bytes that passed final signoff; testing a nearby temporary variant is not sufficient. Report the final topology at a high level, the decisive measured changes, remaining limitations, and the exact checks that were run.
