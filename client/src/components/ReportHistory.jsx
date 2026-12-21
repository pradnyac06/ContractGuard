function formatTimestamp(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Unknown date' : date.toLocaleString();
}

export default function ReportHistory({
  reports,
  activeReportId,
  loading,
  error,
  onSelect,
  onRefresh,
}) {
  const newestFirst = [...reports].sort(
    (left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime(),
  );

  return (
    <section className="panel report-history" aria-labelledby="report-history-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Saved comparisons</p>
          <h2 id="report-history-title">Report history</h2>
        </div>
        <button className="button button--quiet" type="button" onClick={onRefresh} disabled={loading}>
          {loading ? <><span className="spinner" aria-hidden="true" /> Loading…</> : 'Refresh'}
        </button>
      </div>

      {error && (
        <div className="history-error" role="alert">
          <span>{error}</span>
          <button className="button button--quiet" type="button" onClick={onRefresh} disabled={loading}>
            Retry
          </button>
        </div>
      )}

      {loading && newestFirst.length === 0 ? (
        <div className="history-loading" role="status">
          <span className="spinner" aria-hidden="true" />
          Loading saved reports…
        </div>
      ) : newestFirst.length === 0 ? (
        <div className="empty-state empty-state--compact report-history-empty">
          <span className="empty-icon" aria-hidden="true">◷</span>
          <div>
            <h3>No saved reports</h3>
            <p>Run a comparison to create the first report for this API.</p>
          </div>
        </div>
      ) : (
        <ol className="report-history-list">
          {newestFirst.map((report) => (
            <li key={report.id}>
              <button
                className={`report-history-item${report.id === activeReportId ? ' report-history-item--active' : ''}`}
                type="button"
                onClick={() => onSelect(report.id)}
                aria-current={report.id === activeReportId ? 'true' : undefined}
                disabled={loading}
              >
                <span className={`report-verdict report-verdict--${report.verdict.toLowerCase()}`}>
                  {report.verdict}
                </span>
                <span className="report-history-details">
                  <strong>{report.baselineVersion} <span aria-hidden="true">→</span> {report.candidateVersion}</strong>
                  <time dateTime={report.createdAt}>{formatTimestamp(report.createdAt)}</time>
                </span>
                <span className="report-history-counts">
                  {report.counts.breaking} breaking · {report.counts.additive} additive
                </span>
              </button>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
