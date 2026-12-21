# Development evidence

[Project overview](../README.md) · [CodeZero activity log](CODEZERO_LOG.md)

These screenshots show how I reviewed CodeZero's suggestions and checked the application during development.

## 1. Checking the repository inventory

CodeZero identified the main features and proposed a MERN stack. When I checked the initial project directory, I found four subdirectories although the initial inventory listed six. I asked CodeZero to recount them without editing files. It had counted the repository root and Git metadata. The corrected list was `docs`, `examples`, `prompts` and `tools`.

![Initial review of the application scope and proposed stack](codezero/cz-analysis.webp)

![My request to recheck the count and CodeZero's correction to four project subdirectories](codezero/cz-correction.webp)

## 2. Reviewing the startup and database plan

I asked for commands that work in Windows PowerShell and a clear distinction between two failure cases. If MongoDB is unavailable at startup, the server should stop before listening. If a running server loses the database connection, its health endpoint should return HTTP 503. The revised plan separated these checks.

![Requested changes to Windows setup and database failure handling](codezero/cz-feedback.webp)

![Revised MERN setup plan with startup behavior and health checks](codezero/cz-planning.webp)

## 3. Investigating a dependency warning

I asked CodeZero to trace the installed Mongoose and MongoDB driver versions, check Node.js compatibility and propose a targeted update. I also asked it to investigate the esbuild warning separately so that the two issues could be reviewed independently.

![Request for a dependency review, targeted upgrade and verification plan](codezero/cz-security.webp)

## 4. Planning a test for historical reports

The proposed test saved a report, removed Billing worker from the registry and reopened the original report. Its findings, verdict and consumer snapshot should stay the same. A fresh comparison should then identify only Checkout as potentially affected. The saved report preserves the subscriptions recorded at comparison time.

![CodeZero plan for consumer impact, snapshot preservation and cross-API validation](codezero/cz-impact.webp)

## 5. Checking the sample comparisons and production build

The breaking sample produced four breaking changes and one addition. The compatible sample produced one addition and no breaking changes. This intermediate run recorded **15 passed, 1 skipped and 0 failed**. The registry integration test was skipped in this run. The production build succeeded and the audit reported zero vulnerabilities at that time.

![Intermediate test totals, Vite production build and dependency audit output](codezero/cz-testing.png)
