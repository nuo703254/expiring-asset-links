// infrai.ts — tiny Infrai REST helper. Zero SDK, one Bearer key, just fetch.
const BASE = "https://api.infrai.cc";
// Key at https://infrai.cc → export INFRAI_API_KEY=...
const KEY = process.env.INFRAI_API_KEY!;

// Thin wrapper: choose the verb, drop bucket + key into the path, POST the options.
async function call<T = any>(method: string, path: string, body?: unknown): Promise<T> {
  const r = await fetch(BASE + path, {
    method,
    headers: { Authorization: "Bearer " + KEY, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const env = await r.json(); // { ok, data, error, metadata }
  if (!env.ok) throw new Error(env.error?.code + ": " + (env.error?.hint ?? env.error?.message));
  return env.data as T;
}

export const infrai = {
  storage: {
    bucket: {
      create: (name: string) => call("POST", "/v1/storage/bucket/create", { name }),
      get: (bucket: string) => call("GET", `/v1/storage/bucket/get/${bucket}`),
    },
    object: {
      // sign a time-boxed GET; response_disposition can force a download
      presign: (bucket: string, key: string, body: Record<string, unknown>) =>
        call("POST", `/v1/storage/object/presign/${bucket}/${key}`, body),
    },
  },
};
