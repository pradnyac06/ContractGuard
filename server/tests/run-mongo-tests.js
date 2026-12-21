import { spawnSync } from 'node:child_process';

const result = spawnSync(
  process.execPath,
  ['--test', 'server/tests/registry.mongo.test.js'],
  {
    stdio: 'inherit',
    env: { ...process.env, CONTRACTGUARD_MONGO_TESTS: '1' },
  },
);

if (result.error) {
  console.error('Could not start the isolated MongoDB integration test process.');
  process.exitCode = 1;
} else {
  process.exitCode = result.status ?? 1;
}
