import { useMemo } from 'react';

const FILTERS = ['all', 'breaking', 'additive'];

function displayValue(value) {
  if (value === null || value === undefined) return '—';
  return typeof value === 'object' ? JSON.stringify(value) : String(value);
}

function safeFilenamePart(value) {
  return String(value ?? '')
    .trim()
    .replace(/[^a-z\d._-]+/gi, '-')
    .replace(/^-+|-+$/g, '') || 'unknown';
}

function downloadReport(report, apiName) {
  const contents = JSON.stringify(report, null, 2);
  const blob = new Blob([contents], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = [
    'contractguard',
    safeFilenamePart(apiName),
    safeFilenamePart(report.baselineVersion),
    'to',
    safeFilenamePart(report.candidateVersion),
  ].join('-') + '.json';
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

export default function ReportView({
  apiName,
  report,
  filter,
  onFilterChange,
}) {
  const filteredFindings = useMemo(() => {
    if (!report || filter === 'all') return report?.findings ?? [];
    return report.findings.filter((finding) => finding.severity === filter);
  }, [filter, report]);

  if (!report) return null;

  return (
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

      <div className="report-actions">
        <p className="report-timestamp">
          Saved <time dateTime={report.createdAt}>{new Date(report.createdAt).toLocaleString()}</time>
        </p>
        <button
          className="button button--secondary"
          type="button"
          onClick={() => downloadReport(report, apiName)}
        >
          Download JSON
        </button>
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
        <div className="impact-heading findings-heading">
          <div>
            <p className="eyebrow">Comparison details</p>
            <h3 id="findings-title">Findings</h3>
          </div>
          <div className="filter-group" role="group" aria-label="Filter findings">
            {FILTERS.map((value) => (
              <button
                className={`filter-button${filter === value ? ' filter-button--active' : ''}`}
                key={value}
                onClick={() => onFilterChange(value)}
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
          <div className="findings-table-wrap" role="region" aria-label="Report findings" tabIndex="0">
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
                    <td className="mono">{displayValue(finding.before)}</td>
                    <td className="mono">{displayValue(finding.after)}</td>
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
  );
}
