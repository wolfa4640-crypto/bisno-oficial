const ORIGIN = "https://bisno-oficial.onrender.com";

export async function proxy(request, context, targetPath) {
  const incoming = new URL(request.url);
  const upstream = new URL(targetPath + incoming.search, ORIGIN);
  const headers = new Headers(request.headers);
  headers.delete("host");
  headers.delete("content-length");
  headers.set("x-forwarded-host", incoming.host);
  headers.set("x-forwarded-proto", incoming.protocol.replace(":", ""));
  const init = { method: request.method, headers, redirect: "manual" };
  if (!["GET", "HEAD"].includes(request.method)) init.body = request.body;
  const response = await fetch(upstream, init);
  const outHeaders = new Headers(response.headers);
  outHeaders.delete("content-length");
  outHeaders.delete("content-encoding");
  // Ensure upstream cookies remain usable on the Cloudflare Pages hostname.
  const location = outHeaders.get("location");
  if (location) {
    try {
      const redirectUrl = new URL(location, ORIGIN);
      if (redirectUrl.hostname === new URL(ORIGIN).hostname) {
        outHeaders.set("location", incoming.origin + redirectUrl.pathname + redirectUrl.search + redirectUrl.hash);
      }
    } catch (_) {}
  }
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers: outHeaders });
}
