// Downloads the OpenAPI spec from a running API (default http://localhost:8080) into openapi.json.
// The spec is committed so front-ends build without a running backend.
import { writeFile } from "node:fs/promises";

const base = process.env.VIVU_API_URL ?? "http://localhost:8080";
const res = await fetch(`${base}/v3/api-docs`);
if (!res.ok) {
  console.error(`Could not fetch ${base}/v3/api-docs (${res.status}). Is the API running?`);
  process.exit(1);
}
await writeFile(new URL("../openapi.json", import.meta.url), JSON.stringify(await res.json(), null, 2) + "\n");
console.log("openapi.json updated from", base);
