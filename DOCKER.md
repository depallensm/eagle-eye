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

No external Docker network is required. Analytics are off unless explicitly configured.

## Admin configuration

The public dashboard does not require admin credentials. To enable `/admin`, configure all three values:

```env
EAGLE_EYE_ADMIN_USERNAME=admin
EAGLE_EYE_ADMIN_PASSWORD=
EAGLE_EYE_ADMIN_SESSION_SECRET=
```

The password must have at least 12 characters and the session secret at least 32. Generate the latter with `openssl rand -hex 32`.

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

Core sources continue to work through keyless upstream feeds, subject to provider availability and rate limits.

## Optional analytics

Eagle Eye sends no analytics by default. To opt into a self-hosted Umami instance, set both `UMAMI_ENDPOINT` (normally ending in `/api/send`) and `UMAMI_WEBSITE_ID`.

## Operations

```bash
docker compose logs -f eagle-eye
docker compose up -d --build
docker compose down
```

Keep `.env` out of version control. It is already ignored.
