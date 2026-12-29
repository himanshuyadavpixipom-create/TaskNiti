# Security policy

TaskNiti handles workspace and user account data. Report suspected vulnerabilities privately to the repository owner; do not publish exploit details or credentials in public issues. Use GitHub private vulnerability reporting when enabled.

For deployments:
- Use a dedicated database and strong unique authentication secret.
- Keep environment files out of version control.
- Never enable fixed development OTPs on production.
- Use a verified sender and HTTPS application URL.
- Run integration tests only against a disposable, isolated test database.
- Review workspace isolation and role permissions before exposing an instance to real users.

This project is under active development. Passing automated checks is not a guarantee of production security.
