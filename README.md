<div align="center">

<img src="public/eagle-eye-mark.svg" alt="Eagle Eye" width="150" />

# EAGLE EYE

### Open Source Global Intelligence & Situational Awareness

[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://typescriptlang.org)
[![License](https://img.shields.io/badge/License-MIT-D4AF37?style=for-the-badge)](LICENSE)

**A public, real-time intelligence dashboard that combines aviation, maritime, CCTV, natural-hazard, news, cyber, market, and OSINT feeds in one GPU-accelerated map.**

[Source](https://github.com/depallensm/eagle-eye) · [Issues](https://github.com/depallensm/eagle-eye/issues) · [Upstream OSIRIS](https://github.com/simplifaisoul/osiris)

</div>

## What Eagle Eye is

Eagle Eye is an independent, open-source fork of OSIRIS. It preserves the upstream platform's current map, feeds, API routes, OSINT tools, Docker support, responsive interface, and URL-based layer sharing while establishing a separate product identity and an extension point for additional intelligence layers.

The public map stays open. A separate protected `/admin` area gives operators a safe foundation for deployment readiness, source configuration, system health, and future role-based controls.

## Current capabilities

| Domain | Coverage |
| --- | --- |
| Aviation | Commercial, private, military, and route intelligence |
| Maritime | AIS vessels, ports, chokepoints, naval and SDK overlays |
| Surveillance | Worldwide public CCTV and live camera feeds |
| Natural hazards | Earthquakes, fires, severe weather, air quality, and space weather |
| Global events | News, GDELT/GDACS events, conflicts, frontlines, and live alerts |
| Space | Satellites, orbital tracks, ground stations, and live space video |
| Cyber & network | CVEs, malware, attack events, outages, DNS, WHOIS, BGP, IP and certificate intelligence |
| Public exposure | Reviewed organization-level public-record metadata from official and curated sources, shown at city or regional precision |
| Financial | Markets, commodities, crypto forensics, sanctions, and supply-chain risk |
| Geospatial tools | 2D/3D maps, satellite view, drawing, AOI analysis, routing, search, ArcGIS import, and shareable views |
| AI analysis | Heuristic analysis by default, optional Gemini-enhanced briefings |

Most core map feeds are keyless. Optional services deepen specific features; see [`.env.example`](.env.example).

## Admin operations

The admin area uses server-side, signed, HTTP-only sessions. It has no default password and remains disabled until the deployment provides:

```env
EAGLE_EYE_ADMIN_USERNAME=admin
EAGLE_EYE_ADMIN_PASSWORD=choose-a-password-with-12-or-more-characters
EAGLE_EYE_ADMIN_SESSION_SECRET=generate-at-least-32-random-characters
```

Generate a session secret with `openssl rand -hex 32`. Never commit a populated environment file.

The admin area provides:

- protected login and logout;
- live system status and uptime;
- data-source and integration readiness;
- deployment URL and runtime visibility;
- safe links to health, API documentation, and source code.
- source health and collection history for the Public Exposure Atlas;
- a staged review queue, record and city-level location editor, duplicate-safe ingestion, suppression, and immutable audit history;
- curated metadata entry for transparency archives and company reports without downloading or mirroring source documents.

Secrets are never returned to the browser.

## Public Exposure Atlas

The optional `public_exposure` layer is labeled **SENSITIVE DATA CAPTURE — PUBLIC EXPOSURE ATLAS**. It is off by default and remains hidden until PostgreSQL is migrated, the feature flag is enabled, and at least one record has been reviewed and approved.

The atlas stores metadata, short sanitized summaries, provenance, original-source links, and city-level coordinates. It does not retain document bodies, attachments, credentials, personal contact details, residential addresses, or raw leak files. Inclusion means publicly discoverable—not compromised, illegal, classified, or verified wrongdoing.

Initial automated adapters cover SEC EDGAR, Federal Register, Data.gov catalog metadata, CISA KEV, and optionally CourtListener. Transparency archives and company reports are curated links only. Every new record starts in `staged` state and requires an operator decision.

For Docker setup and migration instructions, see [DOCKER.md](DOCKER.md).

## Quick start

```bash
git clone https://github.com/depallensm/eagle-eye.git
cd eagle-eye
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The public dashboard works without enabling the admin area.

## Docker

```bash
cp .env.example .env
docker compose up -d --build
```

The container listens on port `3000`; set `EAGLE_EYE_PORT` to change the published host port. See [DOCKER.md](DOCKER.md) for deployment details.

## Development checks

```bash
npm test
npm run lint
npm run build
```

## Upstream compatibility

The `upstream` remote should continue to point to `simplifaisoul/osiris`. Some internal names, storage keys, SDK fields, and scanner contracts intentionally retain `osiris` identifiers so existing shared views, data adapters, and upstream merges remain compatible. Public-facing identity belongs to Eagle Eye.

## Responsible use

Use network reconnaissance and intelligence tools only on systems and data you are authorized to access. Review [SECURITY.md](SECURITY.md) before deployment.

## License and attribution

Eagle Eye is available under the MIT License. The original OSIRIS copyright and license notice are retained as required. See [LICENSE](LICENSE).
