import { parseOpenApi } from './openapi.js';

function finding(code, severity, operation, field, before, after, fix) {
  return { code, severity, operation, field, before, after, fix };
}

function addFinding(findings, ...args) {
  findings.push(finding(...args));
}

function sortFindings(findings) {
  return findings.sort((left, right) => (
    left.operation.localeCompare(right.operation)
    || left.field.localeCompare(right.field)
    || left.code.localeCompare(right.code)
  ));
}

function compareFields(baselineFields, candidateFields, operation, prefix, findings) {
  const names = new Set([...Object.keys(baselineFields), ...Object.keys(candidateFields)]);

  for (const name of names) {
    const before = baselineFields[name];
    const after = candidateFields[name];
    const field = `${prefix}.${name}`;

    if (!before) {
      if (prefix === 'request') {
        if (after.required) {
          addFinding(
            findings,
            'REQ_REQUIRED',
            'breaking',
            operation,
            field,
            null,
            after.type,
            `Add "${name}" as an optional request field first, then migrate clients before making it required.`,
          );
        } else {
          addFinding(
            findings,
            'REQ_ADDED',
            'additive',
            operation,
            field,
            null,
            after.type,
            `Document the optional request field "${name}".`,
          );
        }
      } else {
        addFinding(
          findings,
          'RES_ADDED',
          'additive',
          operation,
          field,
          null,
          after.type,
          `Document the newly available response field "${name}".`,
        );
      }
      continue;
    }

    if (!after) {
      if (prefix === 'request') {
        addFinding(
          findings,
          'REQ_REMOVED',
          'breaking',
          operation,
          field,
          before.type,
          null,
          `Keep "${name}" in the request schema or introduce a separate version so strict servers do not reject existing clients.`,
        );
      } else {
        addFinding(
          findings,
          'RES_REMOVED',
          'breaking',
          operation,
          field,
          before.type,
          null,
          `Keep "${name}" in the response until clients have migrated, or return it in a separate compatibility payload.`,
        );
      }
      continue;
    }

    if (before.type !== after.type) {
      addFinding(
        findings,
        'TYPE_CHANGED',
        'breaking',
        operation,
        field,
        before.type,
        after.type,
        `Restore type "${before.type}" or coordinate a migration because "${name}" changed to "${after.type}".`,
      );
      continue;
    }

    if (before.required !== after.required) {
      if (prefix === 'request') {
        if (!before.required && after.required) {
          addFinding(
            findings,
            'REQ_REQUIRED',
            'breaking',
            operation,
            field,
            'optional',
            'required',
            `Make "${name}" optional again or migrate all clients before requiring it.`,
          );
        } else {
          addFinding(
            findings,
            'REQ_OPTIONAL',
            'additive',
            operation,
            field,
            'required',
            'optional',
            `Document that "${name}" is now optional and update client validation.`,
          );
        }
      } else if (!before.required && after.required) {
        addFinding(
          findings,
          'RES_REQUIRED',
          'additive',
          operation,
          field,
          'optional',
          'required',
          `Document that "${name}" is now required in responses and update client models.`,
        );
      } else {
        addFinding(
          findings,
          'RES_OPTIONAL',
          'breaking',
          operation,
          field,
          'required',
          'optional',
          `Keep "${name}" required in responses or update all clients to handle its absence.`,
        );
      }
    }
  }
}

export function compareContracts(baselineSpec, candidateSpec) {
  const baseline = parseOpenApi(baselineSpec);
  const candidate = parseOpenApi(candidateSpec);
  const findings = [];

  const operationNames = new Set([
    ...Object.keys(baseline.operations),
    ...Object.keys(candidate.operations),
  ]);

  for (const operation of operationNames) {
    const beforeOperation = baseline.operations[operation];
    const afterOperation = candidate.operations[operation];

    if (!beforeOperation) {
      addFinding(
        findings,
        'OP_ADDED',
        'additive',
        operation,
        '',
        null,
        'present',
        `Document the newly available operation "${operation}".`,
      );
      continue;
    }
    if (!afterOperation) {
      addFinding(
        findings,
        'OP_REMOVED',
        'breaking',
        operation,
        '',
        'present',
        null,
        `Restore operation "${operation}" or coordinate a release migration before removing it.`,
      );
      continue;
    }

    const beforeBody = beforeOperation.requestBody;
    const afterBody = afterOperation.requestBody;

    if (!beforeBody.exists && afterBody.exists) {
      if (afterBody.required) {
        addFinding(
          findings,
          'BODY_REQUIRED',
          'breaking',
          operation,
          '',
          null,
          'required',
          'Start with an optional request body or migrate all request callers before requiring it.',
        );
      } else {
        addFinding(
          findings,
          'BODY_OPTIONAL',
          'additive',
          operation,
          '',
          null,
          'optional',
          'Document that the optional request body is now accepted.',
        );
      }
    } else if (beforeBody.exists && !afterBody.exists) {
      addFinding(
        findings,
        'BODY_REMOVED',
        'breaking',
        operation,
        '',
        beforeBody.required ? 'required' : 'optional',
        null,
        'Keep the request body available or coordinate a migration before removing it.',
      );
    } else if (beforeBody.exists && afterBody.exists) {
      if (!beforeBody.required && afterBody.required) {
        addFinding(
          findings,
          'REQ_REQUIRED',
          'breaking',
          operation,
          '',
          'optional',
          'required',
          'Keep the request body optional or migrate all callers before requiring it.',
        );
      } else if (beforeBody.required && !afterBody.required) {
        addFinding(
          findings,
          'REQ_OPTIONAL',
          'additive',
          operation,
          '',
          'required',
          'optional',
          'Document that the request body is now optional.',
        );
      }

      compareFields(
        beforeBody.fields,
        afterBody.fields,
        operation,
        'request',
        findings,
      );
    }

    compareFields(
      beforeOperation.responseFields,
      afterOperation.responseFields,
      operation,
      'response',
      findings,
    );
  }

  const sortedFindings = sortFindings(findings);
  const breaking = sortedFindings.filter((item) => item.severity === 'breaking').length;
  const additive = sortedFindings.filter((item) => item.severity === 'additive').length;

  return {
    baselineVersion: baseline.version,
    candidateVersion: candidate.version,
    verdict: breaking > 0 ? 'BLOCK' : 'PASS',
    counts: { breaking, additive },
    findings: sortedFindings,
  };
}

export const compareCompatibility = compareContracts;
