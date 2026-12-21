# Your build sequence

Each prompt requests a bounded implementation and a verification report. Start a new CodeZero conversation when one becomes too long. Keep the same repository open. Use the terminal in its root. On a Mac, copy the next complete prompt with the following command, replacing 1 with its number.

    node tools/prompt.mjs 1 | pbcopy

Without pbcopy, run the same command without the pipe and copy what it prints. Paste into CodeZero. Read its plan, approve the appropriate work, inspect the resulting diff and run your verification yourself. If the provider cannot edit, use an available supported coding agent or apply the suggested edits locally and record accurately how you used the extension.

| Chunk | Work | Independent check before moving on | Suggested commit message |
|---|---|---|---|
| 1 | Setup | npm test, npm run build, then curl -i http://127.0.0.1:4000/api/health with npm run dev running | chore: bootstrap MERN app |
| 2 | Persistence | npm run test:mongo, confirm 409 and 422 assertions and inspect the parser | feat: register and validate API versions |
| 3 | Compatibility | npm test, read the diff for total and verify both expected counts in the examples | feat: compare request and response contracts |
| 4 | Workspace | Load sample data, reload, inspect versions and three clients, try invalid upload | feat: add API workspace and imports |
| 5 | Impact | Compare 1.0.0 to 2.0.0 and verify two affected clients out of three | feat: snapshot consumer impact |
| 6 | Reports | node tools/verify-api.mjs, then download a report and refresh history | feat: review and export release reports |
| 7 | Quality | Run both test suites and build, confirm a real edge case independently | test: cover release and persistence workflows |
| 8 | Handoff | Follow setup in a clean copy and open the rendered README and screenshots | docs: explain setup, demo and CodeZero work |

Review git status, git diff, and staged files before committing. Never commit .env, database credentials, screenshots with personal data, or raw private chat transcripts.

## If a step fails

Keep the same chunk open. Paste the following into CodeZero with your redacted error, command and expected result. Remove any credentials and connection strings first.

> Trace this failure through the current chunk. Give me a short diagnosis, make the smallest relevant correction, and rerun the failing command. Preserve the contract and existing tests. Explain what I should verify myself. Stop before the next chunk.

If the database connection fails, confirm the development database is running and .env was created in the repository root. If the isolated test binary cannot download, check the network or use a dedicated local test instance. Never point tests at a shared development database. When the server is running, use another Terminal tab for commands.

## Handoff

1. Complete the CodeZero experience log with at least three real activities. Add actual screenshots to docs/screenshots before prompt 8.
2. Run npm ci, npm test, npm run test:mongo and npm run build. Start the app with npm start, run node tools/verify-api.mjs in another tab, then run the manual flows. Record real results.
3. Check git status --short and git ls-files. Verify no secret or private file is tracked. Create an empty public repository in GitHub, then run git remote add origin YOUR_REPOSITORY_URL and git push -u origin main. Replace the placeholder. If origin already exists, inspect git remote -v first.
4. Open the URL in a private browser window. Confirm anyone can view the README, source and demo images. Reply in the original internship email thread with the verified public URL and any working demo link. The assessment asks for screenshots or a demo, so hosting is optional.
