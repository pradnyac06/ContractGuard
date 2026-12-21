import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from './api.js';
import ApiManagement from './components/ApiManagement.jsx';
import ComparisonPanel from './components/ComparisonPanel.jsx';
import ConsumerManagement from './components/ConsumerManagement.jsx';
import ReportHistory from './components/ReportHistory.jsx';
import VersionSelection from './components/VersionSelection.jsx';
import VersionUpload from './components/VersionUpload.jsx';
import { sampleApiName, sampleConsumers, sampleVersions } from './fixtures.js';

function messageOf(error) {
  return error?.message ?? 'Something went wrong. Retry the request.';
}

export default function App() {
  const [apis, setApis] = useState([]);
  const [apiId, setApiId] = useState('');
  const [versions, setVersions] = useState([]);
  const [consumers, setConsumers] = useState([]);
  const [baselineId, setBaselineId] = useState('');
  const [candidateId, setCandidateId] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [sampleResults, setSampleResults] = useState([]);
  const [comparing, setComparing] = useState(false);
  const [reports, setReports] = useState([]);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportsError, setReportsError] = useState('');
  const [activeReport, setActiveReport] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState('');
  const [findingFilter, setFindingFilter] = useState('all');
  const selectedApiRef = useRef('');
  const workspaceRequest = useRef(0);
  const historyRequest = useRef(0);
  const detailRequest = useRef(0);

  const selectedApi = useMemo(() => apis.find((item) => item.id === apiId), [apis, apiId]);

  const loadApis = useCallback(async (preferredId = apiId) => {
    const records = await api.listApis();
    setApis(records);
    const nextId = records.some((item) => item.id === preferredId)
      ? preferredId
      : records[0]?.id ?? '';
    selectedApiRef.current = nextId;
    setApiId(nextId);
    if (!nextId) {
      setVersions([]);
      setConsumers([]);
      setBaselineId('');
      setCandidateId('');
    }
    return { records, nextId };
  }, [apiId]);

  const loadApiData = useCallback(async (selectedId) => {
    if (!selectedId) {
      workspaceRequest.current += 1;
      setVersions([]);
      setConsumers([]);
      setBaselineId('');
      setCandidateId('');
      return;
    }
    const requestId = ++workspaceRequest.current;
    const [savedVersions, savedConsumers] = await Promise.all([
      api.listVersions(selectedId),
      api.listConsumers(selectedId),
    ]);
    if (requestId !== workspaceRequest.current || selectedApiRef.current !== selectedId) return;
    setVersions(savedVersions);
    setConsumers(savedConsumers);
    setBaselineId((current) => savedVersions.some((item) => item.id === current) ? current : '');
    setCandidateId((current) => savedVersions.some((item) => item.id === current) ? current : '');
  }, []);

  const refreshWorkspace = useCallback(async (preferredId = apiId) => {
    setError('');
    try {
      const { nextId } = await loadApis(preferredId);
      await loadApiData(nextId);
    } catch (loadError) {
      setError(messageOf(loadError));
      throw loadError;
    }
  }, [apiId, loadApis, loadApiData]);

  useEffect(() => {
    let active = true;
    async function initialize() {
      try {
        const records = await api.listApis();
        if (!active) return;
        setApis(records);
        const firstId = records[0]?.id ?? '';
        selectedApiRef.current = firstId;
        setApiId(firstId);
        if (firstId) {
          const [savedVersions, savedConsumers] = await Promise.all([
            api.listVersions(firstId),
            api.listConsumers(firstId),
          ]);
          if (!active) return;
          setVersions(savedVersions);
          setConsumers(savedConsumers);
        }
      } catch (loadError) {
        if (active) setError(messageOf(loadError));
      } finally {
        if (active) setLoading(false);
      }
    }
    void initialize();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const selectedId = apiId;
    const requestId = ++historyRequest.current;
    detailRequest.current += 1;
    setReports([]);
    setReportsError('');
    setActiveReport(null);
    setReportError('');
    setReportLoading(false);
    setFindingFilter('all');

    if (!selectedId) {
      setReportsLoading(false);
      return undefined;
    }

    let active = true;
    setReportsLoading(true);
    api.listReports(selectedId)
      .then((savedReports) => {
        if (active && selectedApiRef.current === selectedId && historyRequest.current === requestId) {
          setReports(savedReports);
        }
      })
      .catch((loadError) => {
        if (active && selectedApiRef.current === selectedId && historyRequest.current === requestId) {
          setReportsError(messageOf(loadError));
        }
      })
      .finally(() => {
        if (active && historyRequest.current === requestId) setReportsLoading(false);
      });

    return () => { active = false; };
  }, [apiId]);

  async function refreshReportHistory(selectedId = apiId) {
    const requestId = ++historyRequest.current;
    setReportsLoading(true);
    setReportsError('');
    try {
      const savedReports = await api.listReports(selectedId);
      if (requestId === historyRequest.current && selectedApiRef.current === selectedId) {
        setReports(savedReports);
      }
    } catch (loadError) {
      if (requestId === historyRequest.current && selectedApiRef.current === selectedId) {
        setReportsError(messageOf(loadError));
      }
    } finally {
      if (requestId === historyRequest.current && selectedApiRef.current === selectedId) {
        setReportsLoading(false);
      }
    }
  }

  async function openReport(reportId) {
    const selectedId = apiId;
    const requestId = ++detailRequest.current;
    setActiveReport(null);
    setFindingFilter('all');
    setReportError('');
    setReportLoading(true);
    try {
      const savedReport = await api.getReport(selectedId, reportId);
      if (requestId === detailRequest.current && selectedApiRef.current === selectedId) {
        setActiveReport(savedReport);
      }
    } catch (loadError) {
      if (requestId === detailRequest.current && selectedApiRef.current === selectedId) {
        setReportError(messageOf(loadError));
      }
    } finally {
      if (requestId === detailRequest.current && selectedApiRef.current === selectedId) {
        setReportLoading(false);
      }
    }
  }

  async function createApi(name) {
    setBusy(true);
    setError('');
    try {
      const created = await api.createApi(name);
      setNotice(`${created.name} created.`);
      await refreshWorkspace(created.id);
    } finally {
      setBusy(false);
    }
  }

  async function deleteApi(record) {
    setBusy(true);
    setError('');
    try {
      await api.deleteApi(record.id);
      setNotice(`${record.name} deleted.`);
      const remaining = apis.filter((item) => item.id !== record.id);
      setApis(remaining);
      const nextId = remaining[0]?.id ?? '';
      selectedApiRef.current = nextId;
      workspaceRequest.current += 1;
      historyRequest.current += 1;
      detailRequest.current += 1;
      setApiId(nextId);
      setVersions([]);
      setConsumers([]);
      setBaselineId('');
      setCandidateId('');
      setReports([]);
      setActiveReport(null);
      setFindingFilter('all');
      await loadApiData(nextId);
    } finally {
      setBusy(false);
    }
  }

  async function selectApi(nextId) {
    selectedApiRef.current = nextId;
    workspaceRequest.current += 1;
    historyRequest.current += 1;
    detailRequest.current += 1;
    setApiId(nextId);
    setVersions([]);
    setConsumers([]);
    setBaselineId('');
    setCandidateId('');
    setReports([]);
    setReportsError('');
    setActiveReport(null);
    setReportError('');
    setReportLoading(false);
    setFindingFilter('all');
    setNotice('');
    setError('');
    setBusy(true);
    try {
      await loadApiData(nextId);
    } catch (loadError) {
      setError(messageOf(loadError));
    } finally {
      setBusy(false);
    }
  }

  async function uploadVersion(spec) {
    setBusy(true);
    setError('');
    try {
      const created = await api.addVersion(apiId, spec);
      setNotice(`Version ${created.version} imported.`);
      await loadApiData(apiId);
    } finally {
      setBusy(false);
    }
  }

  async function addConsumer(name, operations) {
    setBusy(true);
    setError('');
    try {
      const created = await api.addConsumer(apiId, name, operations);
      setNotice(`${created.name} registered.`);
      await loadApiData(apiId);
    } finally {
      setBusy(false);
    }
  }

  async function deleteConsumer(consumer) {
    setBusy(true);
    try {
      await api.deleteConsumer(apiId, consumer.id);
      setNotice(`${consumer.name} removed.`);
      await loadApiData(apiId);
    } finally {
      setBusy(false);
    }
  }

  async function compareVersions() {
    const selectedId = apiId;
    const requestId = ++detailRequest.current;
    setComparing(true);
    setReportError('');
    try {
      const created = await api.createReport(selectedId, baselineId, candidateId);
      if (requestId !== detailRequest.current || selectedApiRef.current !== selectedId) return null;
      setActiveReport(created);
      setFindingFilter('all');
      await refreshReportHistory(selectedId);
      return created;
    } finally {
      setComparing(false);
    }
  }

  async function loadSamples() {
    if (busy) return;
    setBusy(true);
    setError('');
    setNotice('');
    const outcomes = [];

    try {
      let existingApis = await api.listApis();
      let sampleApi = existingApis.find(
        (record) => record.name.toLocaleLowerCase() === sampleApiName.toLocaleLowerCase(),
      );

      if (!sampleApi) {
        try {
          sampleApi = await api.createApi(sampleApiName);
          outcomes.push({ kind: 'success', text: `${sampleApiName}: created.` });
        } catch (createError) {
          if (createError.status !== 409) throw createError;
          existingApis = await api.listApis();
          sampleApi = existingApis.find(
            (record) => record.name.toLocaleLowerCase() === sampleApiName.toLocaleLowerCase(),
          );
          if (!sampleApi) throw createError;
          outcomes.push({ kind: 'info', text: `${sampleApiName}: already exists; using it.` });
        }
      } else {
        outcomes.push({ kind: 'info', text: `${sampleApiName}: already exists; using it.` });
      }

      setApis(existingApis.some((item) => item.id === sampleApi.id)
        ? existingApis
        : [...existingApis, sampleApi]);
      selectedApiRef.current = sampleApi.id;
      workspaceRequest.current += 1;
      detailRequest.current += 1;
      setApiId(sampleApi.id);
      setVersions([]);
      setConsumers([]);
      setBaselineId('');
      setCandidateId('');

      let savedVersions = await api.listVersions(sampleApi.id);
      for (const sample of sampleVersions) {
        const versionLabel = sample.spec.info?.version ?? sample.file;
        if (savedVersions.some((saved) => saved.version === versionLabel)) {
          outcomes.push({ kind: 'info', text: `${sample.file}: already saved.` });
          continue;
        }
        try {
          await api.addVersion(sampleApi.id, sample.spec);
          outcomes.push({ kind: 'success', text: `${sample.file}: imported.` });
        } catch (importError) {
          if (importError.status === 409) {
            outcomes.push({ kind: 'info', text: `${sample.file}: already saved.` });
          } else {
            outcomes.push({ kind: 'error', text: `${sample.file}: ${messageOf(importError)}` });
          }
        }
        savedVersions = await api.listVersions(sampleApi.id);
      }

      savedVersions = await api.listVersions(sampleApi.id);
      const savedOperations = new Set(savedVersions.flatMap((version) => version.operations));
      const savedConsumers = await api.listConsumers(sampleApi.id);

      for (const sampleConsumer of sampleConsumers) {
        const existing = savedConsumers.find(
          (consumer) => consumer.name.toLocaleLowerCase() === sampleConsumer.name.toLocaleLowerCase(),
        );
        if (existing) {
          outcomes.push({ kind: 'info', text: `${sampleConsumer.name}: already registered.` });
          continue;
        }

        const unknown = sampleConsumer.operations.filter((operation) => !savedOperations.has(operation));
        if (unknown.length) {
          outcomes.push({
            kind: 'error',
            text: `${sampleConsumer.name}: not registered; unavailable operation ${unknown.join(', ')}.`,
          });
          continue;
        }
        try {
          await api.addConsumer(sampleApi.id, sampleConsumer.name, sampleConsumer.operations);
          outcomes.push({ kind: 'success', text: `${sampleConsumer.name}: registered.` });
        } catch (consumerError) {
          if (consumerError.status === 409) {
            outcomes.push({ kind: 'info', text: `${sampleConsumer.name}: already registered.` });
          } else {
            outcomes.push({ kind: 'error', text: `${sampleConsumer.name}: ${messageOf(consumerError)}` });
          }
        }
      }

      await loadApis(sampleApi.id);
      await loadApiData(sampleApi.id);
      setNotice('Sample workspace load finished. Review each result below.');
      setSampleResults(outcomes);
    } catch (loadError) {
      setError(messageOf(loadError));
      setSampleResults(outcomes);
    } finally {
      setBusy(false);
    }
  }

  function chooseBaseline(value) {
    setBaselineId(value);
    if (value && value === candidateId) setCandidateId('');
  }

  function chooseCandidate(value) {
    setCandidateId(value);
    if (value && value === baselineId) setBaselineId('');
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#workspace" aria-label="ContractGuard workspace">
          <svg className="brand-mark" viewBox="0 0 32 32" aria-hidden="true">
            <path d="M16 2.5 27 6.7v8.8c0 6.7-4.5 11.6-11 14-6.5-2.4-11-7.3-11-14V6.7L16 2.5Z" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="m12.2 12.2-3 3.8 3 3.8m7.6-7.6 3 3.8-3 3.8M17.8 11l-3.6 10" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
          </svg>
          <span>Contract<span className="brand-accent">Guard</span></span>
        </a>
        <nav className="primary-nav" aria-label="Primary navigation">
          <a href="#manage-api">Workspace</a>
          <a href="#compare">Compare</a>
          <a href="#history">History</a>
        </nav>
        <div className="topbar-status" aria-live="polite">
          <span className="status-dot" aria-hidden="true" />
          Local workspace
        </div>
      </header>

      <main className="workspace" id="workspace">
        <section className="page-intro">
          <div>
            <p className="eyebrow">Contract review workspace</p>
            <h1>Manage your API contracts</h1>
            <p className="page-description">
              Organize versions and track the clients that depend on your API operations.
            </p>
          </div>
          <button className="button button--primary sample-button" type="button" onClick={loadSamples} disabled={busy || loading}>
            {busy ? <><span className="spinner" aria-hidden="true" /> Working…</> : 'Load sample workspace'}
          </button>
        </section>

        {(error || notice) && (
          <div className={`feedback-banner${error ? ' feedback-banner--error' : ' feedback-banner--success'}`} role={error ? 'alert' : 'status'}>
            <span className="feedback-icon" aria-hidden="true">{error ? '!' : '✓'}</span>
            <span>{error || notice}</span>
            {error && (
              <button
                className="button button--quiet"
                type="button"
                onClick={() => void refreshWorkspace().catch(() => {})}
                disabled={busy}
              >
                Retry
              </button>
            )}
            <button className="dismiss-button" type="button" aria-label="Dismiss message" onClick={() => { setError(''); setNotice(''); }}>×</button>
          </div>
        )}

        {loading ? (
          <div className="loading-state" role="status">
            <span className="spinner spinner--large" aria-hidden="true" />
            <p>Loading your API workspace…</p>
          </div>
        ) : (
          <>
            <ApiManagement
              id="manage-api"
              apis={apis}
              selectedApiId={apiId}
              onSelect={selectApi}
              onCreate={createApi}
              onDelete={deleteApi}
              onRefresh={() => void refreshWorkspace().catch(() => {})}
              busy={busy}
            />

            {apis.length === 0 && (
              <div className="welcome-panel">
                <span className="welcome-art" aria-hidden="true">⌘</span>
                <div>
                  <h2>Start with a contract</h2>
                  <p>Create an API above, or load the sample workspace to explore with synthetic contracts and registered clients.</p>
                </div>
              </div>
            )}

            {apiId && (
              <>
              <div className="workspace-grid" id="workspace-management">
                <div className="workspace-column">
                  <VersionUpload apiId={apiId} onUpload={uploadVersion} busy={busy} />
                  <VersionSelection
                    versions={versions}
                    baselineId={baselineId}
                    candidateId={candidateId}
                    onBaselineChange={chooseBaseline}
                    onCandidateChange={chooseCandidate}
                  />
                </div>
                <ConsumerManagement
                  apiId={apiId}
                  versions={versions}
                  consumers={consumers}
                  onCreate={addConsumer}
                  onDelete={deleteConsumer}
                  busy={busy}
                />
              </div>
              <div id="compare" className="review-section">
                <ComparisonPanel
                  apiId={apiId}
                  versions={versions}
                  baselineId={baselineId}
                  candidateId={candidateId}
                  onCompare={compareVersions}
                  busy={busy || comparing}
                  report={activeReport}
                  reportLoading={reportLoading}
                  reportError={reportError}
                  apiName={selectedApi?.name ?? 'API'}
                  filter={findingFilter}
                  onFilterChange={setFindingFilter}
                />
              </div>
              <div id="history" className="review-section">
                <ReportHistory
                  reports={reports}
                  activeReportId={activeReport?.id}
                  loading={reportsLoading}
                  error={reportsError}
                  onSelect={openReport}
                  onRefresh={() => void refreshReportHistory(apiId)}
                />
              </div>
              </>
            )}

            {sampleResults.length > 0 && (
              <details className="panel sample-results">
                <summary className="sample-results-summary">
                  <div className="section-heading">
                    <div>
                    <p className="eyebrow">Import report</p>
                      <h2>Sample workspace results</h2>
                    </div>
                    <span className="count-badge">{sampleResults.length}</span>
                  </div>
                </summary>
                <ul className="result-list" aria-live="polite">
                  {sampleResults.map((result, index) => (
                    <li className={`result-row result-row--${result.kind}`} key={`${result.text}-${index}`}>
                      <span className="result-indicator" aria-hidden="true">
                        {result.kind === 'success' ? '✓' : result.kind === 'error' ? '!' : '·'}
                      </span>
                      <span>{result.text}</span>
                    </li>
                  ))}
                </ul>
              </details>
            )}
            {selectedApi && <p className="workspace-footnote">Currently managing <strong>{selectedApi.name}</strong>. Consumer subscriptions are declared operation-level dependencies.</p>}
          </>
        )}
      </main>
      <footer className="footer">
        <span>ContractGuard</span>
        <span>Local development workspace</span>
      </footer>
    </div>
  );
}
