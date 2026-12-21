# Implementation map

Use one root npm package, Node 22.12+ or 24 LTS, ECMAScript modules, React with Vite, Express 5, MongoDB via Mongoose. Prefer built-in fetch, node:test and Supertest. Use plain CSS. One repository keeps the UI, engine, fixtures and tests available to CodeZero together.

    client/src/
      pages/           API workspace, comparison, report history
      components/      version upload, consumer form, findings, impact view
      api/             HTTP wrapper and normalized error handling
    server/
      app.js           Express app factory, no listen or connect on import
      index.js         load .env, connect, listen, close cleanly
      db/              Mongoose models and connection
      routes/          validate, call services, return status and JSON
      domain/          OpenAPI parser, normalize, diff and impact functions
      services/        load versions, compare, snapshot report
      tests/           unit and isolated database integration suites

Browser → /api via Vite proxy → Express → services → MongoDB. The engine takes plain objects and returns plain values, independent of React and Mongoose. The server owns validation, comparisons and all release decisions. Render uploaded strings as text.

## Stable commands to implement

- npm run dev launches both processes. Use Vite on 5173 with strictPort, proxy /api to 127.0.0.1:4000. Express listens on loopback by default. No credentials in client env.
- npm run build produces client/dist. npm start serves both the API and built client from port 4000. Keep JSON 404s under /api. Avoid an Express 5 wildcard route incompatible with its router.
- npm test runs unit tests offline. npm run test:mongo runs integration tests against a disposable database only. Pick an isolated ephemeral MongoDB such as mongodb-memory-server or a dedicated test container. Document first-run downloads.
- node tools/verify-api.mjs checks the running application using a temporary API record. Keep this independent of the implementation and run after chunk 6.

Read .env on the server only. Use a local MongoDB instance or an Atlas development database. Exclude credentials, build artifacts and dependency folders from Git. Use a 512 KiB import limit per file and a slightly larger HTTP JSON body limit for the wrapper. Do not log raw specs or URIs. Set sensible limits for collection results, properties and operations. Surface invalid JSON as 400, oversized bodies as 413 and unavailable database as 503. No fallback to fake data.

## Design decisions to explain in the interview

- Index both versions by operation and field for linear lookups. A sorted output adds O(k log k) for k findings.
- Consumer exposure is an operation-level estimate. No registered clients means coverage is unknown.
- Breaking, additive and unsupported are different outcomes. An unsupported spec cannot justify PASS.
- Frozen report snapshots keep release decisions reproducible when registry entries change.
