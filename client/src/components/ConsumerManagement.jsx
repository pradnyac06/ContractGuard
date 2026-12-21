import { useMemo, useState } from 'react';
import ConfirmDialog from './ConfirmDialog.jsx';

export default function ConsumerManagement({
  apiId,
  versions,
  consumers,
  onCreate,
  onDelete,
  busy,
}) {
  const [name, setName] = useState('');
  const [selectedOperations, setSelectedOperations] = useState([]);
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(null);
  const operations = useMemo(
    () => [...new Set(versions.flatMap((version) => version.operations))].sort(),
    [versions],
  );

  async function submit(event) {
    event.preventDefault();
    setError('');
    try {
      await onCreate(name.trim(), selectedOperations);
      setName('');
      setSelectedOperations([]);
    } catch (createError) {
      setError(createError.message);
    }
  }

  function toggleOperation(operation) {
    setSelectedOperations((current) => (
      current.includes(operation)
        ? current.filter((value) => value !== operation)
        : [...current, operation]
    ));
  }

  return (
    <section className="panel" aria-labelledby="consumers-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Declared dependencies</p>
          <h2 id="consumers-title">Consumers</h2>
        </div>
        <span className="count-badge">{consumers.length}</span>
      </div>

      {consumers.length === 0 ? (
        <div className="empty-state empty-state--compact">
          <span className="empty-icon" aria-hidden="true">◎</span>
          <div>
            <h3>No consumers registered</h3>
            <p>Track which clients call operations on this API.</p>
          </div>
        </div>
      ) : (
        <ul className="consumer-list">
          {consumers.map((consumer) => (
            <li className="consumer-row" key={consumer.id}>
              <div className="consumer-avatar" aria-hidden="true">
                {consumer.name.slice(0, 1).toUpperCase()}
              </div>
              <div className="consumer-details">
                <strong>{consumer.name}</strong>
                <div className="operation-tags">
                  {consumer.operations.map((operation) => (
                    <span className="operation-tag mono" key={operation}>{operation}</span>
                  ))}
                </div>
              </div>
              <button
                aria-label={`Remove ${consumer.name}`}
                className="button button--quiet"
                type="button"
                onClick={() => setConfirming(consumer)}
                disabled={busy}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}

      <form className="consumer-form" onSubmit={submit}>
        <label className="field-label" htmlFor="consumer-name">Register a consumer</label>
        <input
          id="consumer-name"
          maxLength="80"
          onChange={(event) => setName(event.target.value)}
          placeholder="e.g. Checkout"
          value={name}
        />
        {operations.length > 0 ? (
          <fieldset className="operation-fieldset">
            <legend>Operations used by this consumer</legend>
            <div className="operation-options">
              {operations.map((operation) => (
                <label className="checkbox-option" key={operation}>
                  <input
                    checked={selectedOperations.includes(operation)}
                    onChange={() => toggleOperation(operation)}
                    type="checkbox"
                  />
                  <span className="mono">{operation}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ) : (
          <p className="muted selection-note">Save a version before registering operation dependencies.</p>
        )}
        <button
          className="button button--primary"
          type="submit"
          disabled={!apiId || busy || !name.trim() || selectedOperations.length === 0}
        >
          Add consumer
        </button>
      </form>
      {error && <p className="inline-error" role="alert">{error}</p>}
      <ConfirmDialog
        open={Boolean(confirming)}
        title={`Remove ${confirming?.name ?? 'consumer'}?`}
        description="This only removes the consumer from future workspace activity. Saved data is not changed."
        confirmLabel="Remove consumer"
        onCancel={() => setConfirming(null)}
        onConfirm={async () => {
          setError('');
          try {
            await onDelete(confirming);
            setConfirming(null);
          } catch (deleteError) {
            setError(deleteError.message);
          }
        }}
        busy={busy}
      />
    </section>
  );
}
