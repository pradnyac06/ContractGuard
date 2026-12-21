import { useEffect, useState } from 'react';
import ReportView from './ReportView.jsx';

export default function ComparisonPanel({
  apiId,
  versions,
  baselineId,
  candidateId,
  onCompare,
  busy,
  report,
  reportLoading,
  reportError,
  apiName,
  filter,
  onFilterChange,
}) {
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
  }, [apiId, report?.id]);

  async function submit(event) {
    event.preventDefault();
    setError('');
    try {
      await onCompare();
    } catch (compareError) {
      setError(compareError.message);
    }
  }

  return (
    <section className="panel comparison-panel" aria-labelledby="comparison-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Compatibility review</p>
          <h2 id="comparison-title">Compare versions</h2>
        </div>
      </div>
      <form className="comparison-form" onSubmit={submit}>
        <div className="comparison-summary" aria-live="polite">
          <div>
            <span className="field-label">Baseline</span>
            <strong>{versions.find((version) => version.id === baselineId)?.version ?? 'Select a version'}</strong>
          </div>
          <span className="version-arrow" aria-hidden="true">→</span>
          <div>
            <span className="field-label">Candidate</span>
            <strong>{versions.find((version) => version.id === candidateId)?.version ?? 'Select a version'}</strong>
          </div>
        </div>
        <button
          className="button button--primary"
          type="submit"
          disabled={!apiId || !baselineId || !candidateId || baselineId === candidateId || busy}
        >
          {busy ? <><span className="spinner" aria-hidden="true" /> Comparing…</> : 'Run comparison'}
        </button>
      </form>

      {error && <p className="inline-error" role="alert">{error}</p>}

      {reportLoading ? (
        <div className="report-loading" role="status">
          <span className="spinner spinner--large" aria-hidden="true" />
          <p>Loading saved report…</p>
        </div>
      ) : reportError ? (
        <p className="inline-error" role="alert">{reportError}</p>
      ) : report ? (
        <ReportView
          apiName={apiName}
          report={report}
          filter={filter}
          onFilterChange={onFilterChange}
        />
      ) : (
        <div className="report-placeholder">
          <p>Select a saved report or run a comparison to review its findings.</p>
        </div>
      )}
    </section>
  );
}
