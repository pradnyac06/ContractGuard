export function computeConsumerImpact(findings, consumers) {
  const breakingOperations = new Set(
    findings
      .filter((finding) => finding.severity === 'breaking')
      .map((finding) => finding.operation),
  );
  const impactedById = new Map();

  for (const consumer of consumers) {
    const id = String(consumer.id ?? consumer._id);
    const affectedOperations = [...new Set(consumer.operations)]
      .filter((operation) => breakingOperations.has(operation))
      .sort();
    if (affectedOperations.length === 0) continue;

    const existing = impactedById.get(id);
    if (existing) {
      existing.operations = [...new Set([...existing.operations, ...affectedOperations])].sort();
    } else {
      impactedById.set(id, {
        id,
        name: consumer.name,
        operations: affectedOperations,
      });
    }
  }

  return [...impactedById.values()].sort(
    (left, right) => left.name.localeCompare(right.name) || left.id.localeCompare(right.id),
  );
}
