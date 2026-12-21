import { useState } from 'react';
import ConfirmDialog from './ConfirmDialog.jsx';

export default function ApiManagement({
  id,
  apis,
  selectedApiId,
  onSelect,
  onCreate,
  onDelete,
  onRefresh,
  busy,
}) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(null);

  async function submit(event) {
    event.preventDefault();
    setError('');
    try {
      await onCreate(name);
      setName('');
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function confirmDelete() {
    try {
      await onDelete(confirming);
      setConfirming(null);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  const selectedApi = apis.find((api) => api.id === selectedApiId);

  return (
    <section id={id} className="panel" aria-labelledby="api-panel-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Workspace</p>
          <h2 id="api-panel-title">API registry</h2>
        </div>
        <button className="button button--quiet" type="button" onClick={onRefresh} disabled={busy}>
          Refresh
        </button>
      </div>

      {apis.length > 0 ? (
        <div className="api-picker-row">
          <label className="field-label" htmlFor="api-select">Selected API</label>
          <select
            id="api-select"
            value={selectedApiId}
            onChange={(event) => onSelect(event.target.value)}
            disabled={busy}
          >
            {apis.map((api) => <option key={api.id} value={api.id}>{api.name}</option>)}
          </select>
          {selectedApi && (
            <button
              aria-label={`Delete ${selectedApi.name}`}
              className="button button--quiet button--icon"
              type="button"
              onClick={() => setConfirming(selectedApi)}
              disabled={busy}
            >
              Delete
            </button>
          )}
        </div>
      ) : (
        <div className="empty-state empty-state--compact">
          <span className="empty-icon" aria-hidden="true">+</span>
          <div>
            <h3>No APIs yet</h3>
            <p>Create an API or load the sample workspace to get started.</p>
          </div>
        </div>
      )}

      <form className="inline-form create-api-form" onSubmit={submit}>
        <label className="field-label" htmlFor="new-api-name">Create API</label>
        <div className="input-row">
          <input
            id="new-api-name"
            maxLength="80"
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Payments API"
            value={name}
          />
          <button className="button button--primary" type="submit" disabled={busy || !name.trim()}>
            Create API
          </button>
        </div>
      </form>

      {error && <p className="inline-error" role="alert">{error}</p>}

      <ConfirmDialog
        open={Boolean(confirming)}
        title={`Delete ${confirming?.name ?? 'API'}?`}
        description="This also removes its saved versions, registered consumers, and reports. This cannot be undone."
        confirmLabel="Delete API"
        onCancel={() => setConfirming(null)}
        onConfirm={confirmDelete}
        busy={busy}
      />
    </section>
  );
}
