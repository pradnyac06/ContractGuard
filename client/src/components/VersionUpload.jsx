import { useRef, useState } from 'react';

const MAX_FILE_BYTES = 512 * 1024;

export default function VersionUpload({ apiId, onUpload, busy }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const [filename, setFilename] = useState('');
  const [uploading, setUploading] = useState(false);

  async function handleFile(file) {
    if (!file) return;
    setError('');
    setFilename(file.name);
    if (file.size > MAX_FILE_BYTES) {
      setError('File exceeds the 512 KiB limit. Choose a smaller OpenAPI JSON file.');
      return;
    }

    let spec;
    try {
      const text = await file.text();
      spec = JSON.parse(text);
    } catch {
      setError('This file is not valid JSON. Check its syntax and select it again.');
      return;
    }
    if (!spec || typeof spec !== 'object' || Array.isArray(spec)) {
      setError('The JSON document must have an object at its root.');
      return;
    }
    if (!apiId) {
      setError('Create or select an API before importing a version.');
      return;
    }

    setUploading(true);
    try {
      await onUpload(spec);
      setError('');
      setFilename('');
      if (inputRef.current) inputRef.current.value = '';
    } catch (uploadError) {
      const path = uploadError.path ? ` (${uploadError.path})` : '';
      setError(`${uploadError.message}${path}`);
    } finally {
      setUploading(false);
    }
  }

  return (
    <section className="panel" aria-labelledby="upload-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Contract versions</p>
          <h2 id="upload-title">Import a version</h2>
        </div>
        <span className="section-index">01</span>
      </div>
      <div
        className={`drop-zone${dragging ? ' drop-zone--active' : ''}`}
        onDragEnter={(event) => { event.preventDefault(); setDragging(true); }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          void handleFile(event.dataTransfer.files[0]);
        }}
      >
        <span className="upload-icon" aria-hidden="true">↑</span>
        <p><strong>Drop an OpenAPI JSON file here</strong></p>
        <p className="muted">or choose a file from your device · max 512 KiB</p>
        <input
          ref={inputRef}
          accept=".json,application/json"
          className="visually-hidden"
          id="contract-file"
          onChange={(event) => void handleFile(event.target.files[0])}
          type="file"
        />
        <button
          className="button button--secondary"
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={!apiId || busy || uploading}
        >
          Choose JSON file
        </button>
      </div>
      {filename && !error && (
        <p className="file-feedback" aria-live="polite">
          {uploading ? 'Importing' : 'Selected'}: <span className="mono">{filename}</span>
        </p>
      )}
      {error && <p className="inline-error" role="alert">{error}</p>}
    </section>
  );
}
