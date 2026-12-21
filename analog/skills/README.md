# Analog circuit experiment skills

This directory archives the eight original Skills numbered in the paper's
six-hour studies. The three Design Skill V1–V3 bodies are byte-for-byte copies
of the website's original static files. **Paper Skills 4–7 correspond to website
Design Skill V1–V4; they are not paper Skills 1–4.** Website V4 is an alias for
the circuit-specific knowledge package, not another original text. The separate
rapid-closure study remains archived below but is not numbered as paper Skill 8.

The reference-topology Skill 8 is an explicit task-matched ablation, not ordinary
hidden-test-blind benchmark guidance. Its non-runnable blueprints disclose circuit
structure but replace numerical component values with invalid placeholders.

## Eight original texts

| Paper Skill | Original text | Source and experimental scope |
| --- | --- | --- |
| 1 | [General handbook](analog-circuit-design-handbook/SKILL.md) | Successful and unsuccessful trajectories from the first 30 tasks; tested on the held-out 20 |
| 2 | [Compact workflow](analog-circuit-compact-workflow/SKILL.md) | The same first-30 evidence; tested on the held-out 20 |
| 3 | [Decision tree](analog-circuit-failure-tree/SKILL.md) | The same first-30 evidence; tested on the held-out 20 |
| 4 | [Design Skill V1](design-analog-circuits-v1/SKILL.md) | Broad analog-design playbook; full 50-task study |
| 5 | [Design Skill V2](design-analog-circuits-v2/SKILL.md) | Compact measured-iteration playbook; full 50-task study |
| 6 | [Design Skill V3](design-analog-circuits-v3/SKILL.md) | Task-adaptive decision policy; full 50-task study |
| 7 | [Circuit-specific knowledge / website V4](analog-circuit-knowledge/SKILL.md) | All 50 task instructions; 50 topic guides and cross-cutting references |
| 8 | [Reference topologies](analog-circuit-reference-topologies/SKILL.md) | One task-matched, value-free structural blueprint per task; full 50-task study |

The [rapid-closure Skill](analog-circuit-rapid-closure/SKILL.md) is an additional
general workflow archive based on GPT-6 Astra and Claude Fable success-pattern
audits. It is not one of the paper's numbered eight treatments.

## First-30 and all-50 experimental scope

| Package | Source material | Evaluation scope |
| --- | --- | --- |
| [General handbook](analog-circuit-design-handbook/SKILL.md) | Successful and unsuccessful trajectories from the first 30 tasks; broad design and verification workflow | Held-out last 20 tasks, three rollouts each |
| [Compact workflow](analog-circuit-compact-workflow/SKILL.md) | The same first-30 trajectory evidence; concise iteration and stopping rules | The same held-out 20 tasks, three rollouts each |
| [Decision tree](analog-circuit-failure-tree/SKILL.md) | The same first-30 trajectory evidence; failure diagnosis and next-action selection | The same held-out 20 tasks, three rollouts each |
| [Circuit-specific knowledge](analog-circuit-knowledge/SKILL.md) | All 50 task instructions, used to identify circuit topics and synthesize domain guidance | All 50 tasks, three rollouts each |

The four treatments in the table above evaluated DeepSeek V4 Pro with a six-hour
agent budget. Each run used only its corresponding Skill package, not all four
packages together. The first three studies have 60 logical results per treatment;
the fourth has 150. These counts do not describe the V1–V3 or rapid-closure
experiments.

### First-30 trajectory-derived guidance

The source population contains 1,260 trajectories: 30 tasks, 14 model
configurations, and three rollouts. It includes 497 full-pass and 763 non-full
results. The synthesis uses general process observations from both outcomes,
not task-specific answer circuits. Those observational associations do not
establish that a particular workflow causes higher scores.

The split follows the original ordered study manifest: slots 1 through 30 supply
the source trajectories and slots 31 through 50 are held out. It is neither a
random split nor a difficulty-ranked split. The exact frozen task lists are in
[task-partition.json](task-partition.json); do not reconstruct them from a later
ordering of the benchmark. The first-30 extraction did not read the held-out
tasks' trajectories, instructions, solutions, or verifier implementation.

### All-50 circuit knowledge

This package was organized from all 50 task instructions, not distilled from the
first-30 trajectories or from successful solution netlists. Its source audit
records no access to solutions, tests, trajectories, scores, or artifacts.
It provides a [topic index](analog-circuit-knowledge/references/topic-index.md),
50 circuit-topic guides, and two cross-cutting device/simulation guides. The
guides describe operating principles, topology trade-offs, first-order budgets,
and diagnosis without reproducing task-specific answer circuits.

Because its topic selection uses the evaluation tasks' instructions, this is a
task-informed knowledge-augmentation study, not a held-out generalization test.
It must not be described as learning from 30 tasks and generalizing to all 50.

## Use and reproduce

Read one package's `SKILL.md`. When using circuit-specific knowledge, rapid
closure, or reference topologies, preserve its `references/` directory and
follow the relative links; Skill 8 also requires its `topologies/` directory.
The `agents/openai.yaml` files are optional display and invocation metadata; the
package contents do not imply any particular harness configuration. The rapid-
closure source audit is kept in the private experiment workspace; only the
public, general-purpose Skill body and its references are archived here.

Verify the archived package bytes and frozen partition from the repository root:

```sh
cd skills
sha256sum --check SHA256SUMS
```

The associated [five-minute score samples](../reports/analog-design-bench-v2/timecourse/skill_knowledge_timecourse_samples.csv)
retain task, rollout, elapsed time, and binary pass. The
[figure data](../reports/analog-design-bench-v2/timecourse/publication/)
contains the corresponding no-Skill comparisons. Binary full pass, not the
cross-task sum or mean of partial rewards, is the comparison metric. This package
publication does not change any experiment score or trajectory selection.
