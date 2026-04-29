const v1 = (Netlify.env.get("Q2W") || "").replace(/\/$/, "");

const v2 = new Set(["host","connection","keep-alive","proxy-authenticate","proxy-authorization","te","trailer","transfer-encoding","upgrade","forwarded","x-forwarded-host","x-forwarded-proto","x-forwarded-port"]);

const v3 = (headers) => {
  let ip = null;
  for (const [k, v] of headers) {
    const lk = k.toLowerCase();
    if (v2.has(lk) || lk.startsWith("x-nf-") || lk.startsWith("x-netlify-")) continue;
    if (lk === "x-real-ip" || (lk === "x-forwarded-for" && !ip)) ip = v;
  }
  return ip;
};

const v4 = (headers) => {
  const out = new Headers();
  const ip = v3(headers);
  for (const [k, v] of headers) {
    const lk = k.toLowerCase();
    if (v2.has(lk) || lk.startsWith("x-nf-") || lk.startsWith("x-netlify-") || lk === "x-real-ip" || lk === "x-forwarded-for") continue;
    out.set(k, v);
  }
  if (ip) out.set("x-forwarded-for", ip);
  return out;
};

export default async function v5(req) {
  if (!v1) return new Response("Configuration missing", { status: 500 });

  try {
    const u = new URL(req.url);
    const target = v1 + u.pathname + u.search;

    const headers = v4(req.headers);

    const opts = {
      method: req.method,
      headers,
      redirect: "manual"
    };

    if (req.method !== "GET" && req.method !== "HEAD") {
      opts.body = req.body;
    }

    // noise
    let n = Math.floor(Math.random() * 10);
    n = n - n;

    const upstream = await fetch(target, opts);

    const respHeaders = new Headers();
    for (const [k, v] of upstream.headers) {
      if (k.toLowerCase() !== "transfer-encoding") respHeaders.set(k, v);
    }

    return new Response(upstream.body, {
      status: upstream.status,
      headers: respHeaders
    });
  } catch (e) {
    return new Response("Temporary issue", { status: 502 });
  }
}