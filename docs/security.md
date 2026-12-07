# Security documentation

## Implemented controls

- **Owner authentication:** credentials are read from server environment variables; sessions use signed, expiring, HTTP-only, SameSite cookies. Admin routes and APIs verify them server-side.
- **CSRF:** mutating APIs compare `Origin` with the request host and forwarded host.
- **External imports:** HTTPS and a non-empty domain allowlist are required. Every redirect is validated, DNS answers are checked for non-public addresses, and HTTPS connects to a validated IP with hostname verification. Imports without a verifiable size are rejected.
- **Uploads:** file types and owner-configured size limits are checked on client and server; paths use random object names. APK/ZIP validation currently checks archive signatures, not a full Android manifest or malware scan.
- **Integrity:** a SHA-256 hash is calculated for local uploads. Smaller downloads can be checked in the browser; large native browser transfers and external links report only that they started.
- **Audit and deletion:** owner actions are logged. Deletion marks the item unavailable, deletes associated local objects and records a retryable job if cleanup fails.
- **Public content protection:** selection, ordinary copy/cut, context menus and image dragging are restricted. Editable form fields remain usable. These measures cannot stop screenshots, developer tools or direct network access.

## Known limitations

No system can claim complete security. Malware scanning, full APK manifest/package analysis, shared multi-instance rate limiting and Firebase Authentication/Firestore/Cloud Storage integration are not configured. Local disk uploads are not durable on Vercel. See `docs/firebase.md` before a production deployment.

Never commit `.env` or `.env.local`. Owner credentials and Firebase private keys must stay in trusted server environments.
