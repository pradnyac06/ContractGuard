# Code0 development log

This is a blank evidence template. There are no completed CodeZero activities yet. The kit, fixtures and verification scripts were prepared with ChatGPT. Describe that assistance accurately and separately from your use of the VS Code extension. Replace these instructions with your actual entries before submission.

Pick 3–5 substantive activities while developing. Good candidates include the import parser (2), comparison rules (3), consumer matching (5), saved report integration (6), and testing or a reproducible fix (7). Keep short notes as you work. Record what the extension helped you do, your own verification and the observed outcome. Screenshots of the app are useful for the README. Redacted screenshots of CodeZero are optional supporting evidence.

## Entry template — copy for each activity

- Date, chunk, commit and files changed —
- Goal and short prompt excerpt —
- CodeZero mode/provider used, suggestions or changes it produced —
- What I accepted, edited or rejected and why —
- What I personally inspected or ran, with expected and actual output —
- Outcome, remaining limitation and optional evidence link —

## Independent verification ideas

| Area | A check you can perform yourself |
|---|---|
| Import | Inspect an invalid upload's HTTP response and confirm the stored version count did not increase. |
| Diff | Read the two JSON responses by hand. Verify total is removed only in 2.0.0 and that a new name is treated as a separate addition. |
| Impact | Trace both Billing worker subscriptions. Verify it is counted once and Catalog search stays unaffected. |
| Persistence | Save a report, change a client registration, reload, and compare the old report to a new one. |
| Tests | Add a new input variation you chose. Predict the outcome, then run the test and inspect the output. |

Record failed checks and corrections honestly. The agent reporting a passing test is distinct from you running it independently.
