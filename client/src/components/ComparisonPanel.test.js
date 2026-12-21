import assert from 'node:assert/strict';
import { rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { JSDOM } from 'jsdom';
import { build } from 'esbuild';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import test from 'node:test';

const rootPath = fileURLToPath(new URL('../../../', import.meta.url));

test('comparison failure is announced in the UI', async () => {
  const outputFile = path.join(rootPath, 'client', 'src', `.comparison-panel-test-${process.pid}.mjs`);
  const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', {
    url: 'http://localhost/',
  });
  const previousGlobals = {
    window: globalThis.window,
    document: globalThis.document,
    navigator: Object.getOwnPropertyDescriptor(globalThis, 'navigator'),
    HTMLElement: globalThis.HTMLElement,
    IS_REACT_ACT_ENVIRONMENT: globalThis.IS_REACT_ACT_ENVIRONMENT,
  };
  let reactRoot;

  try {
    globalThis.window = dom.window;
    globalThis.document = dom.window.document;
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: dom.window.navigator,
    });
    globalThis.HTMLElement = dom.window.HTMLElement;
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;

    await build({
      entryPoints: [path.join(rootPath, 'client', 'src', 'components', 'ComparisonPanel.jsx')],
      outfile: outputFile,
      bundle: true,
      format: 'esm',
      platform: 'node',
      packages: 'external',
      jsx: 'automatic',
    });
    const { default: ComparisonPanel } = await import(
      `${pathToFileURL(outputFile).href}?test=${Date.now()}`
    );
    reactRoot = createRoot(document.getElementById('root'));

    await act(async () => {
      reactRoot.render(React.createElement(ComparisonPanel, {
        apiId: 'api-1',
        versions: [
          { id: 'version-1', version: '1.0.0' },
          { id: 'version-2', version: '2.0.0' },
        ],
        baselineId: 'version-1',
        candidateId: 'version-2',
        onCompare: async () => { throw new Error('Versions must be different.'); },
        busy: false,
        report: null,
        reportLoading: false,
        reportError: '',
        apiName: 'Test API',
        filter: 'all',
        onFilterChange() {},
      }));
    });

    await act(async () => {
      document.querySelector('form').dispatchEvent(
        new window.Event('submit', { bubbles: true, cancelable: true }),
      );
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    assert.equal(document.querySelector('[role="alert"]')?.textContent, 'Versions must be different.');
  } finally {
    if (reactRoot) {
      await act(async () => reactRoot.unmount());
    }
    dom.window.close();
    globalThis.window = previousGlobals.window;
    globalThis.document = previousGlobals.document;
    if (previousGlobals.navigator) {
      Object.defineProperty(globalThis, 'navigator', previousGlobals.navigator);
    } else {
      delete globalThis.navigator;
    }
    globalThis.HTMLElement = previousGlobals.HTMLElement;
    globalThis.IS_REACT_ACT_ENVIRONMENT = previousGlobals.IS_REACT_ACT_ENVIRONMENT;
    await rm(outputFile, { force: true });
  }
});
