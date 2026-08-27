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

## Reporting a vulnerability

Do not publish exploitable details in a public issue. Use GitHub's private vulnerability reporting feature for `depallensm/eagle-eye` when available, or contact the repository owner privately. Include reproduction steps, affected versions, impact, and any suggested mitigation.
