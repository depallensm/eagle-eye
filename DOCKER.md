# Self-hosting Eagle Eye with Docker

Eagle Eye ships as a multi-stage Next.js standalone image based on Node 22 Alpine. It runs as a non-root user and exposes port `3000` inside the container.

## Docker Compose

```bash
git clone https://github.com/depallensm/eagle-eye.git
cd eagle-eye
cp .env.example .env
docker compose up -d --build
```

Open <http://localhost:3000>. To use another host port, set `EAGLE_EYE_PORT=3005`.
Set `NEXT_PUBLIC_SITE_URL` to the final HTTPS origin before building so canonical metadata and social previews use the deployed domain.

The compose stack contains:

- `eagle-eye`: the public Next.js dashboard and protected admin routes;
- `eagle-eye-cache`: an optional Nginx cache/front door on port `8080`;
- `eagle-eye-intel`: the entity-resolution service on port `4000`.

The optional `exposure` profile adds:

- `eagle-eye-db`: PostgreSQL 17 with a persistent `exposure-db` volume;
- `eagle-eye-migrate`: a one-shot Drizzle migration job;
- `eagle-eye-exposure-collector`: a secret-authenticated scheduler that checks due sources every 15 minutes. Individual source cadences and capped backoff are enforced by the application.

No external Docker network is required. Analytics are off unless explicitly configured.

## Admin configuration

The public dashboard does not require admin credentials. To enable `/admin`, configure all three values:

```env
EAGLE_EYE_ADMIN_USERNAME=admin
EAGLE_EYE_ADMIN_PASSWORD=
EAGLE_EYE_ADMIN_SESSION_SECRET=
```

The password must have at least 12 characters and the session secret at least 32. Generate the latter with `openssl rand -hex 32`.

## Public Exposure Atlas

The atlas is deliberately disabled by default. Configure these values in `.env`:

```env
EAGLE_EYE_EXPOSURE_ENABLED=true
EAGLE_EYE_DB_PASSWORD=choose-a-unique-database-password
DATABASE_URL=postgresql://eagle_eye:choose-a-unique-database-password@eagle-eye-db:5432/eagle_eye
EAGLE_EYE_COLLECTOR_SECRET=generate-at-least-32-random-characters
EAGLE_EYE_SOURCE_CONTACT=ops@example.org
COURTLISTENER_API_TOKEN=
```

`EAGLE_EYE_SOURCE_CONTACT` identifies the operator in SEC requests. CourtListener remains disabled unless its optional token is provided.

Start the dashboard and the exposure services with:

```bash
docker compose --profile exposure up -d --build
```

The migration job must complete before collection starts. Sign in to `/admin`, inspect the source health and staged queue, edit summaries or city-level location associations as needed, and approve records individually. The public toggle only appears after approved records exist.

For a non-Docker database, set `DATABASE_URL` and run `npm run db:migrate` before enabling the feature.

## Optional integrations

| Variable | Purpose |
| --- | --- |
| `SCANNER_URL` / `SCANNER_KEY` | Separate RECON scanner backend; its shared-key contract remains `OSIRIS_KEY` for upstream compatibility |
| `CLOUDFLARE_API_TOKEN` | Internet-outage and attack-origin overlays |
| `ETHERSCAN_API_KEY` | Deeper Ethereum analysis |
| `HELIUS_API_KEY` | Parsed Solana transfers |
| `OPENSKY_CLIENT_ID` / `OPENSKY_CLIENT_SECRET` | Higher aviation rate limits |
| `AIS_API_KEY` | Live AIS maritime enrichment |
| `N2YO_API_KEY` | Satellite pass enrichment |
| `GEMINI_API_KEY_1` | Enhanced AI analysis and briefings |
| `SDK_INGEST_KEY` | Protects the SDK ingestion endpoint |
| `NEXT_PUBLIC_SITE_URL` | Canonical public deployment URL |
| `DATABASE_URL` | PostgreSQL connection used by the Public Exposure Atlas |
| `EAGLE_EYE_EXPOSURE_ENABLED` | Explicit feature gate; defaults to `false` |
| `EAGLE_EYE_COLLECTOR_SECRET` | Dedicated secret for the internal collection endpoint |
| `EAGLE_EYE_SOURCE_CONTACT` | Operator contact used for compliant SEC requests |
| `COURTLISTENER_API_TOKEN` | Optional CourtListener v4 access token |

Core sources continue to work through keyless upstream feeds, subject to provider availability and rate limits.

## Optional analytics

Eagle Eye sends no analytics by default. To opt into a self-hosted Umami instance, set both `UMAMI_ENDPOINT` (normally ending in `/api/send`) and `UMAMI_WEBSITE_ID`.

## Operations

```bash
docker compose logs -f eagle-eye
docker compose up -d --build
docker compose down
```

To stop the exposure profile without deleting its records, use `docker compose --profile exposure down`. The PostgreSQL data remains in the named volume. Removing the volume is destructive and is never required for routine upgrades.

Keep `.env` out of version control. It is already ignored.
