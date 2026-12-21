async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(path, {
      ...options,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new Error('Could not reach the server. Check your connection and retry.');
  }

  if (response.status === 204) return null;

  let body;
  try {
    body = await response.json();
  } catch {
    throw new Error('The server returned an unreadable response. Retry the request.');
  }

  if (!response.ok) {
    const error = new Error(body.error?.message ?? 'The request could not be completed.');
    error.code = body.error?.code;
    error.path = body.error?.path;
    error.status = response.status;
    throw error;
  }
  return body;
}

function jsonBody(value) {
  return { method: 'POST', body: JSON.stringify(value) };
}

export const api = {
  health: () => request('/api/health'),
  listApis: () => request('/api/apis'),
  createApi: (name) => request('/api/apis', jsonBody({ name })),
  deleteApi: (apiId) => request(`/api/apis/${encodeURIComponent(apiId)}`, { method: 'DELETE' }),
  listVersions: (apiId) => request(`/api/apis/${encodeURIComponent(apiId)}/versions`),
  addVersion: (apiId, spec) => request(
    `/api/apis/${encodeURIComponent(apiId)}/versions`,
    jsonBody({ spec }),
  ),
  listConsumers: (apiId) => request(`/api/apis/${encodeURIComponent(apiId)}/consumers`),
  addConsumer: (apiId, name, operations) => request(
    `/api/apis/${encodeURIComponent(apiId)}/consumers`,
    jsonBody({ name, operations }),
  ),
  deleteConsumer: (apiId, consumerId) => request(
    `/api/apis/${encodeURIComponent(apiId)}/consumers/${encodeURIComponent(consumerId)}`,
    { method: 'DELETE' },
  ),
  createReport: (apiId, baselineId, candidateId) => request(
    `/api/apis/${encodeURIComponent(apiId)}/reports`,
    jsonBody({ baselineId, candidateId }),
  ),
  listReports: (apiId, options) => request(`/api/apis/${encodeURIComponent(apiId)}/reports`, options),
  getReport: (apiId, reportId, options) => request(
    `/api/apis/${encodeURIComponent(apiId)}/reports/${encodeURIComponent(reportId)}`,
    options,
  ),
};
