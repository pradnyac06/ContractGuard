# Independent verification

These are expected outcomes. Record actual results only after running the app.

| Check | Expected result |
|---|---|
| Import orders-v1, orders-compatible and orders-breaking | Three saved versions, preserved after restart |
| Import invalid-missing-paths | 422 with helpful message, no stored version |
| Upload the same version again | 409, no duplicate |
| Compare 1.0.0 → 2.0.0 | BLOCK, 4 breaking + 1 additive, Billing worker and Checkout impacted once each |
| Compare 1.0.0 → 1.1.0 | PASS, 0 breaking + 1 additive, no impacted consumers |
| Compare 1.0.0 to itself | Disabled in UI, API returns 422 |
| Candidate belongs to another API | 422, no report saved |
| Register a client for GET /unknown | 422, no client saved |
| Remove Billing worker, reopen first report | Still records Billing worker. A fresh comparison reflects the new registry |
| Reorder keys or change description only | No compatibility findings |
| Give a nested object, query parameter or external reference | Reject unsupported input clearly, no outgoing request |
| Upload invalid JSON or oversized file | Clear error and retry path, no application crash |
| Shut down server while client is running | Error feedback and working retry after restart |
| Open at 390 px width and navigate by keyboard | No clipped controls, visible focus and readable findings |

## Run the independent checks

After chunk 6 start npm run dev with an isolated development DB. In a second terminal run node tools/verify-api.mjs. It calls only 127.0.0.1:4000 and deletes only the newly created test API by ID. If the test is interrupted, delete its CG-check-* record in the UI. Read the printed status of each request. A failed assertion indicates a mismatch to investigate. Never change the expected results just to make a test pass.

Manually upload the files and verify one field without relying on the script. In orders-v1.json trace paths → /orders → get → responses → 200 → content → application/json → schema → properties → total. Confirm that total disappears from orders-breaking.json but remains in orders-compatible.json. Inspect the two other affected operations. Capture the actual report and history screens using synthetic data. Check a downloaded report against its saved API response.
