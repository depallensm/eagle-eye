# Security policy

## Responsible use

Eagle Eye provides open-source intelligence, situational-awareness, and network-reconnaissance capabilities. Use it only for defensive, educational, and authorized monitoring.

1. Do not scan, probe, or interact with systems you do not own or have explicit authorization to assess.
2. Follow applicable laws, provider terms, privacy requirements, and data licenses.
3. Do not use the project for malicious activity, offensive cyber operations, stalking, or unauthorized data harvesting.
4. Treat public-source reporting as unverified until corroborated.

The maintainers are not responsible for misuse or damage caused by deployments of this software.

## Deployment guidance

- Set a strong `EAGLE_EYE_ADMIN_PASSWORD` and a unique random `EAGLE_EYE_ADMIN_SESSION_SECRET`.
- Keep `.env` and `.env.local` out of version control.
- Terminate public deployments behind HTTPS.
- Configure `SCANNER_URL` only for an authorized scanner backend.
- Leave optional integrations disabled when they are not required.
- Keep analytics disabled unless operators have a clear privacy policy and lawful basis.
- Keep `EAGLE_EYE_EXPOSURE_ENABLED=false` until the database is migrated and an operator has reviewed the first staged collection.
- Use a dedicated random `EAGLE_EYE_COLLECTOR_SECRET`; do not reuse the admin password or session secret.

## Public Exposure Atlas safeguards

- Store metadata and original-source links only. Do not upload, mirror, or retain document bodies, attachments, credentials, raw leak files, personal contact details, or residential addresses.
- Map organizations, public agencies, facilities, and document mentions only at city or regional precision. Never map individuals or homes.
- Treat archive-reported material as independently unverified and require manual entry plus explicit approval.
- Review sanitized summaries for residual identifying information, unsupported allegations, and misleading location associations before approval.
- Use sector categories, provenance, and location-basis labels—not accusatory risk scores. Publicly discoverable does not mean compromised or wrongdoing.
- Restrict outbound collection to the supplied official adapters and validated HTTPS source links. Do not turn curated archive support into a bulk crawler.
- Use suppression rather than deletion when a previously approved record should leave the public map; this preserves the audit trail.

## Reporting a vulnerability

Do not publish exploitable details in a public issue. Use GitHub's private vulnerability reporting feature for `depallensm/eagle-eye` when available, or contact the repository owner privately. Include reproduction steps, affected versions, impact, and any suggested mitigation.
