# ContractGuard | What to build

A release reviewer wants to know whether a proposed API version will break existing clients and which teams should be notified. Build a small, local MERN application for one reviewer. Ship a working example without external service credentials, AI inference, or GitHub API access.

## One complete workflow

1. Create an API record such as Orders API. Import a baseline and a candidate from local JSON files. Keep each original document and its info.version.
2. Register each client by name and the HTTP operations it calls. The client picks these from an existing version. These are declared dependencies, so the app cannot prove the client actually reads a specific field.
3. Choose any two distinct versions of the same API, explicitly labelled Baseline and Candidate. Compare on the server. Display BLOCK when any breaking change exists, otherwise PASS for the supported rules. An unsupported comparison returns a validation error, never a PASS.
4. List every change, the precise operation, field, old/new value and a suggested fix. Show which registered clients could be affected, with at least one concrete reason per client. Explain that a release gate is advisory here.
5. Store report snapshots, reopen them after refresh and download the same JSON. Changing a client later must leave older reports intact.

## Scope of the first release

Support a documented subset of OpenAPI 3.0.x JSON. Accept path items with GET, POST, PUT, PATCH, DELETE operations, optional inline JSON request bodies, and a 200 JSON response. Object schemas have flat primitive fields of type string, boolean, integer or number. Treat absent required arrays as empty. Ignore descriptive metadata. Clearly reject unsupported behavior such as references, composition, query/path/header parameters, additional response status codes, non-JSON bodies, nested schemas, enums, formats, nullable, security policies and constraints. Reject duplicate required entries and names missing from properties. Treat inputs as untrusted data. Never dereference URLs or execute imported content. Return a useful path and message for unsupported input. Support all supplied positive examples.

## Comparison policy

Identify an operation by uppercase HTTP method plus a space and literal path. Resolve no dynamic path aliases. Compare baseline to candidate. For an added/removed operation emit one finding and skip its fields. For a whole added/removed request body emit one finding and skip its fields. For the same field, a type change takes priority over requiredness. Detect field removal/addition independently. Never guess a rename.

| Change | Classification | Code |
|---|---|---|
| Operation removed / added | breaking / additive | OP_REMOVED / OP_ADDED |
| Response field removed / added | breaking / additive | RES_REMOVED / RES_ADDED |
| Response field becomes optional / required | breaking / additive | RES_OPTIONAL / RES_REQUIRED |
| Any request or response field type changes | breaking, conservative policy | TYPE_CHANGED |
| New required request field or optional becomes required | breaking | REQ_REQUIRED |
| Optional request field added or required field becomes optional | additive | REQ_ADDED / REQ_OPTIONAL |
| Request field removed | breaking, assume strict servers | REQ_REMOVED |
| Request body newly required | breaking | BODY_REQUIRED |
| Optional body added or body becomes optional | additive | BODY_OPTIONAL |
| Request body removed | breaking, conservative policy | BODY_REMOVED |

For a newly added required body use BODY_REQUIRED. Compare body requiredness separately from individual fields when both bodies exist. Ignore property order and version labels. Sort findings deterministically by operation, field and code. Only breaking findings trigger consumer impact. Deduplicate each consumer by ID. A subscription to two broken operations is still one consumer.

## Acceptance demo

Compare 1.0.0 to 2.0.0. The existing total field disappears, a new totalAmount field appears, id changes type, warehouse becomes mandatory, and GET /receipts disappears. Expect four breaking and one additive change. Billing worker and Checkout are at risk. Catalog search stays unaffected. Compare 1.0.0 to 1.1.0 for the migration strategy of keeping total alongside totalAmount. Expect zero breaking changes, one addition and zero at-risk clients.

No accounts, remote repository scanning, actual deployments, full OpenAPI compliance or automatic field-level consumer discovery in this version. Keep it local and use synthetic contracts until access controls are implemented. Public source code is separate from a public writable deployment.
