# First external evaluation failure analysis

The fixed ContractNLI test sample contains twelve distinct NDA documents and original human labels. The initial result was 9/12. All three label errors involve hypothesis nda-1, which requires confidential information to be expressly identified by the disclosing party.

| Document | Original human label | Model prediction | Observed error |
|---|---|---|---|
| 1 | Contradiction | NotMentioned | The model did not identify contradictory evidence. |
| 5 | NotMentioned | Contradiction | The model interpreted contract text as a contradiction where the benchmark marks the hypothesis unmentioned. |
| 6 | NotMentioned | Contradiction | The model repeated the same neutral-versus-contradiction confusion. |

These are observed classification errors relative to the published annotations. They require a separate legal-language review before attributing a precise linguistic cause. An exact source excerpt or a valid span index establishes provenance, not semantic correctness.

Keep the initial sample and outputs fixed. Prompt development should use the official development split. Re-evaluating the inspected test cases can measure regression behavior, but subsequent improvements require a fresh, disclosed evaluation sample. Potential overlap with the model's training data is unknown.

The application should continue routing uncertain or unsupported findings to human review. NDA classification and full financial reconciliation have different acceptance criteria. A real invoice benchmark also needs its own ground-truth transaction linkage, numeric fields, contract applicability, and original source permissions.
