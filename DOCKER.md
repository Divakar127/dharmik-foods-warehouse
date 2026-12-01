# Warehouse container

From this repository:

```powershell
docker build -t dharmik-foods-warehouse:release .
docker run --rm -p 127.0.0.1:3001:3001 --env-file .env.local --env API_URL=http://host.docker.internal:8000 --env STOREFRONT_URL=http://localhost:3000 dharmik-foods-warehouse:release
```

`host.docker.internal` reaches a backend running on your Docker Desktop host. In a container network or Azure, set `API_URL` to its backend network URL. Set runtime `WAREHOUSE_API_KEY` to the same private value as the backend. Set `STOREFRONT_URL` to the customer-facing store origin. No staff key or other secret is needed during image builds; local environment files are excluded from the build context.

The image uses Next.js standalone output, runs as non-root `node` and listens on `0.0.0.0:3001`. Optional `PORT` changes the listener. Probe `/api/health` for process liveness. Staff APIs remain authenticated. Use HTTPS for production secure cookies.

For Azure Container Apps, use HTTPS external ingress, target port 3001, HTTP startup/readiness/liveness probes on `/api/health`, runtime `API_URL=https://<backend-internal-FQDN>` and `STOREFRONT_URL=https://<store-domain>`. Bind `WAREHOUSE_API_KEY` to an Azure secret or Key Vault reference. Use ACR managed-identity image pulls. Keep one warehouse replica until login rate limiting is shared between processes. Local `npm run build` remains unchanged; the Docker build alone sets `NEXT_OUTPUT=standalone`.
