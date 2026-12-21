# ContractGuard

**Review an API change before releasing it.** ContractGuard compares two OpenAPI contracts, explains what changed and identifies registered clients that may need to migrate. Each comparison saves a report that can be reopened or downloaded as JSON.

Consider a change from `total` to `totalAmount` in the response to `GET /orders`. A client that still reads `total` loses a field it depends on. ContractGuard flags the removal and records the addition separately. Keeping both fields during migration lets existing clients continue to use the old name.

## Try the Orders API

Start the app using the [local setup](#local-setup) below. Choose **Load sample workspace** to register three versions and three consumers. Select **Orders API**, keep **1.0.0** as the baseline and run both comparisons.

| Candidate | Verdict | Breaking | Additive | Possible impact |
| --- | --- | ---: | ---: | --- |
| [2.0.0](examples/orders-breaking.json) | **BLOCK** | 4 | 1 | Billing worker and Checkout |
| [1.1.0](examples/orders-compatible.json) | **PASS** | 0 | 1 | None of the three registered consumers |

In 2.0.0, `GET /orders` changes the type of `id` and drops `total`. The release also removes `GET /receipts` and requires `warehouse` on `POST /orders`. The new `totalAmount` field accounts for the one additive finding.

**Why two consumers?** Billing worker subscribes to both affected GET operations and counts once. Checkout subscribes to the affected POST operation. Catalog search uses only `GET /catalog`. These are [declared subscriptions](examples/consumers.json). They give a reviewer a list of teams to contact, without establishing which fields a client reads.

Open **History**, select the saved comparison and try the **Breaking** filter. **Download JSON** exports the entire saved report, including the additive finding. A historical report keeps the consumer names, affected operations and registration count captured when it was created.

## Screenshots

Captured during development with the bundled Orders API. The final layout uses a wider report area.

![Orders API versions and declared consumer operations](docs/screenshots/cg-versions.webp)

<details>
<summary>API registry and sample import</summary>

![Selected Orders API after loading the sample workspace](docs/screenshots/cg-workspace.webp)

</details>

<details>
<summary>Blocked release and possible consumer impact</summary>

![BLOCK verdict with four breaking changes and possible impact on Billing worker and Checkout](docs/screenshots/cg-impact.webp)

</details>

<details>
<summary>Findings and saved report history</summary>

![Individual changes and time-stamped PASS and BLOCK reports](docs/screenshots/cg-history.webp)

</details>

## Local setup

Use Node.js 24 with npm and a running local MongoDB instance. Run these commands from the repository root. The example configuration points to `127.0.0.1:27017/contractguard` and API port `4000`.

**Windows PowerShell**

```powershell
npm.cmd ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm.cmd run dev
```

**macOS or Linux**

```sh
npm ci
test -f .env || cp .env.example .env
npm run dev
```

Open [the workspace](http://localhost:5173). [The health endpoint](http://127.0.0.1:4000/api/health) should return HTTP 200 with `database` set to `connected`. If the connection fails, check that MongoDB is running and that the server's private `MONGODB_URI` points to your development database. Keep credentials out of the client and Git.

## Architecture

```mermaid
flowchart TD
    UI["React workspace and report history"] --> API["Express API"]
    API --> Import["Validate and normalize OpenAPI"]
    Import --> DB[("MongoDB via Mongoose")]
    API --> Review["Load two versions and registered consumers"]
    DB --> Review
    Review --> Diff["Compare baseline with candidate"]
    Diff --> Impact["Match breaking operations to consumers"]
    Impact --> Save["Save report snapshot"]
    Save --> DB
    Save --> UI
```

| Layer | Responsibility |
| --- | --- |
| [React and Vite](client/src/) | Manage APIs, import JSON, select versions, filter findings and export reports |
| [Node.js and Express](server/routes/) | Validate requests, enforce API ownership and serve registry and report endpoints |
| [Domain logic](server/domain/) | Parse contracts, classify changes and deduplicate impacted consumers by ID |
| [Mongoose and MongoDB](server/models/) | Store APIs, versioned specifications, consumer subscriptions and report snapshots |

## Compatibility policy

The comparison is directional. An operation is identified by its HTTP method and literal path. The engine ignores ordering and descriptive metadata.

| Change from baseline to candidate | Classification |
| --- | --- |
| Remove an operation, request field, response field or request body | Breaking |
| Change a field's primitive type | Breaking |
| Require a new or previously optional request field or request body | Breaking |
| Make a required response field optional | Breaking |
| Add an operation, response field, optional request field or optional request body | Additive |
| Make a request field or body optional, or a response field required | Additive |

Removing a whole operation produces one finding. The same rule applies to whole request bodies. If a field changes both type and requiredness, the type change takes precedence. See the [complete policy](docs/PROJECT_SPEC.md).

### Scope and limits

- Import OpenAPI 3.0.x JSON files up to **512 KiB** each. The supported subset covers GET, POST, PUT, PATCH and DELETE, inline JSON request bodies, a 200 JSON response and flat object fields of type string, number, integer or boolean.
- References, composition, parameters, nested schemas, additional response codes and unsupported constraints cause validation errors. Try [the invalid example](examples/invalid-missing-paths.json) to see a rejected import.
- **BLOCK** means at least one supported breaking change was found. **PASS** applies only to the rules evaluated. The verdict is advisory. With no registered consumers, impact coverage is unknown.
- The app is designed for local review with synthetic data. Deleting an API removes its versions, consumers and saved reports. Removing one consumer preserves past reports.

## Verification

Run from the repository root. On Windows PowerShell, substitute `npm.cmd` for `npm` if needed.

| Command | What it checks |
| --- | --- |
| `npm test` | Offline parser, comparison, impact, API and UI tests. The MongoDB suite runs separately. |
| `npm run test:mongo` | Registry, ownership, duplicate handling, report persistence and cleanup with a disposable MongoDB instance. The first run may download a binary. |
| `npm run build` | Production frontend bundle |
| `node tools/verify-api.mjs` | Live API behavior, both verdicts and preservation of historical impact. Run in a second terminal while the local development server is running. |

The live verifier creates a temporary API named `CG-check-…` and attempts to delete it after the checks. Use a local development database. The [Node 24 CI workflow](.github/workflows/ci.yml) defines a clean install, offline tests, isolated MongoDB tests and a production build.

## Development with CodeZero

I used the CodeZero extension in VS Code to work on the application in stages. ChatGPT helped prepare the initial development kit, review plans and organize the documentation.

| Task | CodeZero contribution | Check and outcome |
| --- | --- | --- |
| Database connectivity | Implemented a health endpoint and connection feedback | I checked the running API and confirmed HTTP 200 with MongoDB connected. |
| Dependency review | Traced the MongoDB driver dependency and proposed a targeted Mongoose update | I inspected the installed versions and reran the audit. It reported zero vulnerabilities at that stage. |
| Registry and imports | Built the OpenAPI parser, registry and sample loader | I loaded the Orders API, checked the three versions and three consumers, and tested duplicate and invalid uploads. |
| Comparison and impact | Implemented compatibility rules, subscription matching and report snapshots | I compared both sample candidates. The blocked release showed four breaking changes and two potentially affected consumers. The compatible release passed. |
| Report review and testing | Added history, JSON export and regression tests | I reviewed the saved results and identified a narrow findings table. The subsequent UI work moved results into a full-width section. |

More detail is available in the [CodeZero activity log](docs/CODEZERO_LOG.md), [development plan](docs/DEVELOPMENT_PLAN.md), [API contract](docs/API_CONTRACT.md), [database schema](docs/DATABASE_SCHEMA.md) and [test scenarios](docs/TEST_CASES.md).
