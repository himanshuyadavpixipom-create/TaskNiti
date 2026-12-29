# Contributing

Thank you for helping improve TaskNiti.

1. Open an issue explaining the problem or proposed improvement.
2. Create a branch and keep changes focused.
3. Run `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build`.
4. Include tests for behavior changes and describe how you verified the pull request.

Database integration tests are opt-in: set `TASKNITI_TEST_DATABASE_URL` to a disposable database with migrations already applied, never your production database. See the README.

Please do not submit secrets, real customer data, or private company assets. Report security issues according to [SECURITY.md](SECURITY.md).
