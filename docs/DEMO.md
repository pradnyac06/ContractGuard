# A 90-second demonstration

Use synthetic data. Hide private browser tabs and terminal history. Capture a screenshot of the real blocked release, another of the compatible candidate, and optionally the saved report view. Save the images under docs/screenshots and link them from the final README.

| Time | Action | What to explain |
|---|---|---|
| 0–15 s | Load the Orders API and its three registered clients. | A reviewer needs to know who depends on an API before changing it. |
| 15–35 s | Compare 1.0.0 with 2.0.0. Expand GET /orders. | Removing total may break a client. A similarly named totalAmount is a separate addition. |
| 35–50 s | Inspect consumer impact. | Billing worker uses two broken operations but counts once. Checkout needs a new input. Catalog search stays unaffected. |
| 50–65 s | Compare 1.0.0 with 1.1.0. | Keeping the original field allows a gradual migration. PASS applies only to supported checks. |
| 65–80 s | Refresh, reopen history and download the blocked report. | The stored decision and affected consumers remain available for review. |
| 80–90 s | Try the invalid file. | Unsupported or invalid input receives a clear error and cannot produce a passing verdict. |

Discuss how you verified one CodeZero suggestion. Use observed results. If something fails, address it before recording.
