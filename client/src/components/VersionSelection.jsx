export default function VersionSelection({
  versions,
  baselineId,
  candidateId,
  onBaselineChange,
  onCandidateChange,
}) {
  const candidatesForBaseline = versions.filter((version) => version.id !== baselineId);
  const baselinesForCandidate = versions.filter((version) => version.id !== candidateId);
  const canSelect = versions.length >= 2;

  return (
    <section className="panel" aria-labelledby="versions-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Saved contracts</p>
          <h2 id="versions-title">Versions</h2>
        </div>
        <span className="count-badge">{versions.length}</span>
      </div>
      {versions.length === 0 ? (
        <div className="empty-state empty-state--compact">
          <span className="empty-icon" aria-hidden="true">↗</span>
          <div>
            <h3>No versions saved</h3>
            <p>Import a JSON contract to add the first version.</p>
          </div>
        </div>
      ) : (
        <>
          <ul className="version-list">
            {versions.map((version) => (
              <li className="version-row" key={version.id}>
                <span className="version-mark" aria-hidden="true" />
                <div>
                  <strong>{version.version}</strong>
                  <p>{version.operations.length} operations</p>
                </div>
                <span className="mono version-operation-preview">
                  {version.operations.slice(0, 2).join(' · ')}
                  {version.operations.length > 2 ? ` · +${version.operations.length - 2}` : ''}
                </span>
              </li>
            ))}
          </ul>
          <div className="version-selectors">
            <label>
              <span className="field-label">Baseline</span>
              <select
                value={baselineId}
                onChange={(event) => onBaselineChange(event.target.value)}
                disabled={!canSelect}
              >
                <option value="">Choose version</option>
                {baselinesForCandidate.map((version) => (
                  <option key={version.id} value={version.id}>{version.version}</option>
                ))}
              </select>
            </label>
            <span className="version-arrow" aria-hidden="true">→</span>
            <label>
              <span className="field-label">Candidate</span>
              <select
                value={candidateId}
                onChange={(event) => onCandidateChange(event.target.value)}
                disabled={!canSelect}
              >
                <option value="">Choose version</option>
                {candidatesForBaseline.map((version) => (
                  <option key={version.id} value={version.id}>{version.version}</option>
                ))}
              </select>
            </label>
          </div>
          {!canSelect && <p className="muted selection-note">Import another distinct version to select a pair.</p>}
        </>
      )}
    </section>
  );
}
