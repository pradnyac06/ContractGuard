# Reviewer interface

Design for a 90-second release review on a laptop, with a readable mobile layout. White canvas, deep navy headings, slate borders, indigo primary action. Use red for breaking, teal for additive, amber for unsupported. Always pair colour with text or a symbol. Use a system sans font and monospace for operations and field paths. Prefer generously spaced rows to nested cards.

## Main screen

- Compact top bar with ContractGuard, selected API, Compare and History. Put API creation and registration under a clear Manage API control.
- On first visit, offer Create API and Load sample workspace. The latter submits the provided examples through the live API. Handle partial failures and duplicates. Never silently delete or overwrite data.
- Present baseline and candidate selectors on one row with an arrow between, followed by Run comparison. Show the exact version labels and disable identical choices. Provide a file picker that reads JSON locally with a size check and error details.
- After a comparison, show the verdict first, with counts and a clear statement that only supported checks were evaluated. Put breaking changes first. Use Operation, Field, Before, After and Recommendation columns or a compact expandable equivalent.
- Provide keyboard-accessible filters for All, Breaking, Additive. Provide a direct route back to saved reports and a JSON download button.
- Show an impact panel with the API on the left and registered client names on the right. Highlight affected operations alongside their consumers. Use a responsive list on small screens and a text equivalent for visual relationships. Historical reports show the impacted snapshot and coverage count. Never infer that today's registry was the historical registry.
- Provide inline errors, loading, empty and retry states. Reset stale results when switching APIs. Use labelled inputs, visible focus, confirmation for deletion and aria-live for results. No fabricated charts, inactive controls or fake release activity.
