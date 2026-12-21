# ContractGuard · CodeZero development kit

Build an API compatibility reviewer for a MERN internship assessment. Compare OpenAPI versions, detect breaking changes, identify potentially affected clients and keep a release history in MongoDB.

**Start here.** This repository is a development kit. It contains specifications, eight CodeZero prompts, sample data and independent checks. Chunk 1 creates the application and installs dependencies. There is no npm install step before that.

## First session on macOS

1. Extract the ZIP. Open the folder containing this README in VS Code using File → Open Folder. Open Terminal → New Terminal.
2. Run the following commands from that folder. Use Node 24 LTS or Node 22.12+ with npm. Install missing tools first.
   
       node -v
       npm -v
       git --version
       node tools/check-kit.mjs

   Expect "Kit OK". This checks the kit, not the future application.
3. Initialize Git once in this extracted folder so CodeZero can index the checkout. Check the staged list before committing.

       git init -b main
       git add .gitignore .env.example README.md docs examples prompts tools
       git diff --cached --stat
       git commit -m "docs: define ContractGuard scope and acceptance fixtures"

4. Install [CodeZero by Frigga](https://marketplace.visualstudio.com/items?itemName=frigga.code0) in VS Code. Sign in, select your own authorized workspace, connect an available chat provider in CodeZero settings, and add only this Git checkout from its Files view using +. Confirm indexing. If access is unavailable, consult the [setup guide](https://www.frigga.cloud/docs/code0/install-and-connect) or ask the recruiter for access. An ordinary chat outside CodeZero does not document extension usage.
5. If using local MongoDB, start the database at 127.0.0.1:27017. If using Atlas, create a development database user, allow your current IP and place its connection URI with the contractguard database name in your private .env. Do not paste credentials into prompts. You can start scaffolding before the database is ready.

       cp -n .env.example .env
       git check-ignore .env
       node tools/prompt.mjs 1 | pbcopy

6. Paste into the CodeZero chat with Cmd+V. Check the plan and let it implement **chunk 1 only**. Review changed files in Source Control. Run these after the agent finishes setup.

       npm test
       npm run build
       npm run dev

   With the dev server running, open http://localhost:5173 and in a second terminal run the following.

       curl -i http://127.0.0.1:4000/api/health

   Expect HTTP 200 and a connected database when MongoDB is available. Stop duplicate dev servers if the agent already started one. Fix any failure before moving forward.

## Continue

See the [eight-step plan](docs/DEVELOPMENT_PLAN.md) for the next prompt, verification and suggested commits. Run node tools/prompt.mjs 2 | pbcopy for chunk 2, and so on. For Windows or Linux, omit the pipe and pbcopy and copy the output manually.

Start [your CodeZero log](docs/CODEZERO_LOG.md) while working. Capture 3–5 real development activities with your own verification and observed outcomes. Record actual screenshots and use the [demo walkthrough](docs/DEMO.md). Chunk 8 replaces this starter README with the project submission README.

## Reference

- [Project and compatibility rules](docs/PROJECT_SPEC.md)
- [Architecture and commands](docs/ARCHITECTURE.md)
- [MongoDB schema](docs/DATABASE_SCHEMA.md)
- [HTTP contract](docs/API_CONTRACT.md)
- [Interface design](docs/DESIGN_SYSTEM.md)
- [Acceptance checks](docs/TEST_CASES.md)

The files in examples/ contain synthetic data. Upload only the three orders-*.json files as valid OpenAPI specifications. consumers.json contains registry data. invalid-missing-paths.json is deliberately invalid.
