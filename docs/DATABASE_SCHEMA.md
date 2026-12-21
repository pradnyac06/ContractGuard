# MongoDB persistence

Use Mongoose timestamps, ObjectId references and explicit public serializers. Return string id instead of _id. Keep data in four collections.

| Collection | Fields | Indexes and constraints |
|---|---|---|
| apis | name, nameKey | trim name, 1–80 chars, unique lowercase nameKey |
| versions | apiId, version, specJson | unique (apiId, version), immutable version from spec.info.version, 1–40 chars |
| consumers | apiId, name, nameKey, operations[] | unique (apiId, nameKey), unique nonempty operations, trim names |
| reports | apiId, baselineId, candidateId, baselineVersion, candidateVersion, verdict, counts, findings[], impacted[], registeredCount | index (apiId, createdAt descending), immutable after creation |

Store validated spec as JSON text so paths and field names with special characters survive persistence. Validate the parsed object before saving and never build database queries from user-supplied JSON. Reparse just the selected versions for comparisons. Return version summaries without raw contracts in list views. Expose the sorted operations array with each version summary.

A consumer operation must exist in at least one saved version of that API at registration. A removed operation remains a valid historical dependency. Deleting a consumer affects future comparisons only. API deletion removes its versions, consumers and reports. Confirm it in the UI and await all cleanup. Document any lack of transactional guarantees on standalone MongoDB. Never empty an entire collection as part of normal app logic.

Validate foreign record ownership on every comparison and report lookup, including syntactically valid IDs from another API. Convert database duplicate key errors to HTTP 409 and await index initialization in integration tests. Use 24-character hexadecimal ObjectId strings at route boundaries.
