import { useCallback, useEffect, useState } from 'react';

export default function App() {
  const [health, setHealth] = useState({ status: 'loading', message: 'Checking the server…' });

  const checkHealth = useCallback(async () => {
    setHealth({ status: 'loading', message: 'Checking the server…' });

    try {
      const response = await fetch('/api/health');
      const result = await response.json();

      if (!response.ok) {
        setHealth({
          status: 'unavailable',
          message: result.error?.message ?? 'The API is unavailable. Try again.',
        });
        return;
      }

      setHealth({ status: 'connected', message: 'API and database are connected.' });
    } catch {
      setHealth({
        status: 'unavailable',
        message: 'Could not reach the API. Check that the backend is running, then retry.',
      });
    }
  }, []);

  useEffect(() => {
    void checkHealth();
  }, [checkHealth]);

  return (
    <main className="page">
      <section className="health-card" aria-labelledby="page-title">
        <p className="eyebrow">Local API workspace</p>
        <h1 id="page-title">ContractGuard</h1>
        <p className="intro">API compatibility review starts here.</p>

        <div className={`health-status health-status--${health.status}`} aria-live="polite">
          <span className="status-indicator" aria-hidden="true" />
          <div>
            <h2>{health.status === 'connected' ? 'System ready' : health.status === 'loading' ? 'Connecting' : 'Connection unavailable'}</h2>
            <p>{health.message}</p>
          </div>
        </div>

        <button type="button" onClick={() => void checkHealth()} disabled={health.status === 'loading'}>
          {health.status === 'loading' ? 'Checking…' : 'Retry connection'}
        </button>
      </section>
    </main>
  );
}
