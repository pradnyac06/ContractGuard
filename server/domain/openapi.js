const HTTP_METHODS = new Set(['get', 'post', 'put', 'patch', 'delete']);
const PRIMITIVE_TYPES = new Set(['string', 'boolean', 'integer', 'number']);
const MAX_OPERATIONS = 500;
const MAX_PROPERTIES = 500;
const MAX_NAME_LENGTH = 512;

export class OpenApiValidationError extends Error {
  constructor(message, path) {
    super(message);
    this.name = 'OpenApiValidationError';
    this.path = path;
  }
}

function invalid(message, path) {
  throw new OpenApiValidationError(message, path);
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function assertRecord(value, path) {
  if (!isRecord(value)) invalid('Expected an object.', path);
}

function assertOnlyKeys(object, allowed, path) {
  for (const key of Object.keys(object)) {
    if (!allowed.has(key)) {
      invalid(`Unsupported property "${key}".`, `${path}.${key}`);
    }
  }
}

function normalizeSchema(schema, path) {
  assertRecord(schema, path);
  assertOnlyKeys(schema, new Set(['type', 'properties', 'required', 'description', 'title']), path);
  if (schema.type !== 'object') {
    invalid('Schema must have type "object".', `${path}.type`);
  }
  if (!isRecord(schema.properties)) {
    invalid('Expected an object of flat primitive properties.', `${path}.properties`);
  }

  const propertyNames = Object.keys(schema.properties);
  if (propertyNames.length > MAX_PROPERTIES) {
    invalid(`Schemas may contain at most ${MAX_PROPERTIES} properties.`, `${path}.properties`);
  }

  const fields = Object.create(null);
  for (const name of propertyNames) {
    if (!name || name.length > MAX_NAME_LENGTH) {
      invalid(`Property names must be 1-${MAX_NAME_LENGTH} characters.`, `${path}.properties`);
    }
    const propertyPath = `${path}.properties.${name}`;
    const property = schema.properties[name];
    assertRecord(property, propertyPath);
    assertOnlyKeys(property, new Set(['type', 'description', 'title']), propertyPath);
    if (!PRIMITIVE_TYPES.has(property.type)) {
      invalid(
        `Property type must be one of ${[...PRIMITIVE_TYPES].join(', ')}.`,
        `${propertyPath}.type`,
      );
    }
    fields[name] = { type: property.type, required: false };
  }

  const required = schema.required ?? [];
  if (!Array.isArray(required)) {
    invalid('Required must be an array of property names.', `${path}.required`);
  }
  const seenRequired = new Set();
  for (const name of required) {
    if (typeof name !== 'string' || name.length === 0) {
      invalid('Required entries must be nonempty property names.', `${path}.required`);
    }
    if (seenRequired.has(name)) {
      invalid(`Duplicate required property "${name}".`, `${path}.required`);
    }
    if (!Object.hasOwn(fields, name)) {
      invalid(`Required property "${name}" is not defined in properties.`, `${path}.required`);
    }
    seenRequired.add(name);
    fields[name].required = true;
  }
  return fields;
}

function normalizeRequestBody(body, path) {
  if (body === undefined) return { exists: false, required: false, fields: {} };
  assertRecord(body, path);
  assertOnlyKeys(body, new Set(['required', 'content', 'description']), path);
  if (body.required !== undefined && typeof body.required !== 'boolean') {
    invalid('Request body required must be a boolean.', `${path}.required`);
  }
  assertRecord(body.content, `${path}.content`);
  assertOnlyKeys(body.content, new Set(['application/json']), `${path}.content`);
  const media = body.content['application/json'];
  assertRecord(media, `${path}.content.application/json`);
  assertOnlyKeys(media, new Set(['schema', 'description']), `${path}.content.application/json`);
  const fields = normalizeSchema(
    media.schema,
    `${path}.content.application/json.schema`,
  );
  return { exists: true, required: body.required === true, fields };
}

function normalizeResponse(operation, operationPath) {
  assertRecord(operation.responses, `${operationPath}.responses`);
  assertOnlyKeys(operation.responses, new Set(['200']), `${operationPath}.responses`);
  const response = operation.responses['200'];
  assertRecord(response, `${operationPath}.responses.200`);
  assertOnlyKeys(response, new Set(['description', 'content']), `${operationPath}.responses.200`);
  assertRecord(response.content, `${operationPath}.responses.200.content`);
  assertOnlyKeys(
    response.content,
    new Set(['application/json']),
    `${operationPath}.responses.200.content`,
  );
  const media = response.content['application/json'];
  assertRecord(media, `${operationPath}.responses.200.content.application/json`);
  assertOnlyKeys(media, new Set(['schema']), `${operationPath}.responses.200.content.application/json`);
  return normalizeSchema(
    media.schema,
    `${operationPath}.responses.200.content.application/json.schema`,
  );
}

export function parseOpenApi(spec) {
  assertRecord(spec, '$');
  assertOnlyKeys(spec, new Set(['openapi', 'info', 'paths']), '$');
  if (typeof spec.openapi !== 'string' || !/^3\.0\.\d+(?:[-+].*)?$/.test(spec.openapi)) {
    invalid('Only OpenAPI 3.0.x documents are supported.', '$.openapi');
  }
  assertRecord(spec.info, '$.info');
  assertOnlyKeys(
    spec.info,
    new Set(['title', 'version', 'description', 'termsOfService', 'contact', 'license']),
    '$.info',
  );
  if (typeof spec.info.version !== 'string' || spec.info.version.trim().length === 0) {
    invalid('A nonempty info.version string is required.', '$.info.version');
  }
  if (spec.info.version.length > 40) {
    invalid('Version labels must be at most 40 characters.', '$.info.version');
  }
  if (!isRecord(spec.paths) || Object.keys(spec.paths).length === 0) {
    invalid('At least one path with a supported operation is required.', '$.paths');
  }

  const operations = Object.create(null);
  let operationCount = 0;
  for (const [pathName, pathItem] of Object.entries(spec.paths)) {
    const path = `$.paths.${pathName}`;
    assertRecord(pathItem, path);
    for (const key of Object.keys(pathItem)) {
      if (!HTTP_METHODS.has(key) && !['summary', 'description'].includes(key)) {
        invalid(`Unsupported path item property "${key}".`, `${path}.${key}`);
      }
    }

    for (const [method, operation] of Object.entries(pathItem)) {
      if (!HTTP_METHODS.has(method)) continue;
      const operationPath = `${path}.${method}`;
      assertRecord(operation, operationPath);
      assertOnlyKeys(
        operation,
        new Set(['requestBody', 'responses', 'summary', 'description', 'operationId', 'tags']),
        operationPath,
      );
      if (
        operation.tags !== undefined
        && (!Array.isArray(operation.tags) || operation.tags.some((tag) => typeof tag !== 'string'))
      ) {
        invalid('Tags must be an array of strings.', `${operationPath}.tags`);
      }
      const id = `${method.toUpperCase()} ${pathName}`;
      operations[id] = {
        requestBody: normalizeRequestBody(operation.requestBody, `${operationPath}.requestBody`),
        responseFields: normalizeResponse(operation, operationPath),
      };
      operationCount += 1;
      if (operationCount > MAX_OPERATIONS) {
        invalid(`Documents may contain at most ${MAX_OPERATIONS} operations.`, '$.paths');
      }
    }
  }

  if (operationCount === 0) {
    invalid('At least one supported operation is required.', '$.paths');
  }

  const sortedOperations = Object.fromEntries(
    Object.entries(operations).sort(([left], [right]) => left.localeCompare(right)),
  );
  return {
    version: spec.info.version,
    operations: sortedOperations,
  };
}
