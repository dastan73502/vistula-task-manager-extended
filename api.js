// Small helper for the Supabase REST API (PostgREST).
// Every request goes to  <supabaseUrl>/rest/v1/<path>  with the public key in the headers.

let config = null;
const apiLog = []; // last requests, shown on the page for demonstration

async function loadConfig() {
  if (!config) {
    const res = await fetch("config.json", { cache: "no-store" });
    if (!res.ok) throw new Error("Cannot load config.json");
    config = await res.json();
  }
  return config;
}

async function api(method, path, body) {
  const { supabaseUrl, supabaseKey } = await loadConfig();
  const headers = {
    apikey: supabaseKey,
    "Content-Type": "application/json",
    Prefer: "return=representation", // ask Supabase to return the created/updated rows
  };
  // Legacy "anon" keys are JWTs (start with eyJ) and also go into Authorization.
  if (supabaseKey.startsWith("eyJ")) headers.Authorization = "Bearer " + supabaseKey;

  const res = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  apiLog.unshift(`${method} /${path} → ${res.status}`);
  if (apiLog.length > 8) apiLog.pop();
  document.dispatchEvent(new Event("api-log"));

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${method} /${path} failed (${res.status}): ${text}`);
  }
  return res.status === 204 ? null : res.json();
}
