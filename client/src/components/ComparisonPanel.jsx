import { useMemo, useState } from 'react';

const FILTERS = ['all', 'breaking', 'additive'];

export default function ComparisonPanel({
  apiId,
  versions,
  baselineId,
  candidateId,
  onCompare,
  busy,
}) {
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');

  const filteredFindings = useMemo(() => {
    if (!report || filter === 'all') return report?.findings ?? [];
    return report.findings.filter((finding) => finding.severity === filter);
  }, [filter, report]);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setReport(null);
    try {
      const savedReport = await onCompare();
      setReport(savedReport);
      setFilter('all');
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

      {report && (
        <div className="comparison-result" aria-live="polite">
          <div className={`verdict-banner verdict-banner--${report.verdict.toLowerCase()}`}>
            <div className="verdict-symbol" aria-hidden="true">{report.verdict === 'BLOCK' ? '!' : '✓'}</div>
            <div>
              <p className="eyebrow">Release assessment</p>
              <h3>{report.verdict}</h3>
              <p>Supported compatibility checks only · {report.baselineVersion} → {report.candidateVersion}</p>
            </div>
            <div className="verdict-counts">
              <span><strong>{report.counts.breaking}</strong> breaking</span>
              <span><strong>{report.counts.additive}</strong> additive</span>
            </div>
          </div>

          <section className="impact-section" aria-labelledby="impact-title">
            <div className="impact-heading">
              <div>
                <p className="eyebrow">Declared operation dependencies</p>
                <h3 id="impact-title">Possible consumer impact</h3>
              </div>
              <span className="coverage-count">{report.registeredCount} registered</span>
            </div>
            <p className="impact-disclaimer">
              Estimated from registered operation subscriptions only; it does not prove a client reads affected fields.
            </p>
            {report.registeredCount === 0 ? (
              <div className="coverage-unknown">
                <span className="empty-icon" aria-hidden="true">?</span>
                <p><strong>Coverage unknown.</strong> No consumers were registered for this snapshot, so impact could not be estimated.</p>
              </div>
            ) : report.impacted.length === 0 ? (
              <div className="coverage-clear">
                No registered consumers subscribe to operations with breaking findings.
              </div>
            ) : (
              <ul className="impact-list">
                {report.impacted.map((consumer) => (
                  <li className="impact-row" key={consumer.id}>
                    <span className="impact-client-mark" aria-hidden="true">{consumer.name.slice(0, 1).toUpperCase()}</span>
                    <div className="impact-client-details">
                      <strong>{consumer.name}</strong>
                      <p>Potentially affected through:</p>
                      <ul className="affected-operations">
                        {consumer.operations.map((operation) => (
                          <li className="mono" key={operation}>{operation}</li>
                        ))}
                      </ul>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="findings-section" aria-labelledby="findings-title">
            <div className="impact-heading">
              <div>
                <p className="eyebrow">Comparison details</p>
                <h3 id="findings-title">Findings</h3>
              </div>
              <div className="filter-group" role="group" aria-label="Filter findings">
                {FILTERS.map((value) => (
                  <button
                    className={`filter-button${filter === value ? ' filter-button--active' : ''}`}
                    key={value}
                    onClick={() => setFilter(value)}
                    type="button"
                    aria-pressed={filter === value}
                  >
                    {value[0].toUpperCase() + value.slice(1)}
                  </button>
                ))}
              </div>
            </div>
            {filteredFindings.length === 0 ? (
              <div className="coverage-clear">{filter === 'all' ? 'No findings for this comparison.' : `No ${filter} findings.`}</div>
            ) : (
              <div className="findings-table-wrap">
                <table className="findings-table">
                  <thead>
                    <tr>
                      <th scope="col">Severity</th>
                      <th scope="col">Operation</th>
                      <th scope="col">Field</th>
                      <th scope="col">Before</th>
                      <th scope="col">After</th>
                      <th scope="col">Recommendation</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredFindings.map((finding, index) => (
                      <tr key={`${finding.code}-${finding.operation}-${finding.field}-${index}`}>
                        <td>
                          <span className={`severity-badge severity-badge--${finding.severity}`}>
                            {finding.severity}
                          </span>
                        </td>
                        <td className="mono">{finding.operation}</td>
                        <td className="mono">{finding.field || '—'}</td>
                        <td className="mono">{finding.before ?? '—'}</td>
                        <td className="mono">{finding.after ?? '—'}</td>
                        <td>{finding.fix}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          <p className="advisory-note">This release assessment is advisory and evaluates only the documented supported contract subset.</p>
        </div>
      )}
    </section>
  );
}
