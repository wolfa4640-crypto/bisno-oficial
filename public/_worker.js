/* BISNO — Cloudflare Pages reverse proxy
   Encaminha TODAS as rotas para o Express para preservar:
   - a proteção de sessão da página inicial e da administração;
   - autenticação, APIs, uploads e ficheiros estáticos;
   - cookies de sessão no mesmo domínio público.
*/
function jsonError(status, message) {
  return new Response(JSON.stringify({ erro: message }), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff"
    }
  });
}

export default {
  async fetch(request, env) {
    const incoming = new URL(request.url);
    const configuredOrigin = String(env.BISNO_API_ORIGIN || "").trim();

    if (!configuredOrigin) {
      return jsonError(503, "O servidor do Bisno ainda não está configurado.");
    }

    let backend;
    try {
      backend = new URL(configuredOrigin);
      if (backend.protocol !== "https:" || backend.pathname !== "/" || backend.search || backend.hash) {
        return jsonError(500, "A origem do backend deve ser uma URL HTTPS sem caminho.");
      }
      if (backend.host === incoming.host) {
        return jsonError(500, "A origem do backend não pode apontar para o próprio site.");
      }
    } catch (_) {
      return jsonError(500, "A configuração da origem do backend é inválida.");
    }

    const target = new URL(incoming.pathname + incoming.search, backend.origin);
    const headers = new Headers(request.headers);
    headers.set("x-forwarded-host", incoming.host);
    headers.set("x-forwarded-proto", "https");

    const clientIp = request.headers.get("cf-connecting-ip");
    if (clientIp) headers.set("x-forwarded-for", clientIp);

    let upstreamRequest;
    try {
      const init = {
        method: request.method,
        headers,
        redirect: "manual"
      };
      if (request.method !== "GET" && request.method !== "HEAD") {
        init.body = request.body;
      }
      upstreamRequest = new Request(target.toString(), init);
    } catch (_) {
      return jsonError(400, "Não foi possível preparar o pedido ao servidor.");
    }

    try {
      const upstream = await fetch(upstreamRequest);
      const responseHeaders = new Headers(upstream.headers);
      const location = responseHeaders.get("location");

      if (location) {
        try {
          const redirectUrl = new URL(location, backend.origin);
          if (redirectUrl.origin === backend.origin) {
            responseHeaders.set("location", incoming.origin + redirectUrl.pathname + redirectUrl.search + redirectUrl.hash);
          }
        } catch (_) {
          // Preserva redirects que não sejam URLs válidas da origem.
        }
      }

      responseHeaders.set("x-content-type-options", "nosniff");
      if (incoming.pathname.startsWith("/api/")) {
        responseHeaders.set("cache-control", "no-store");
      }

      return new Response(upstream.body, {
        status: upstream.status,
        statusText: upstream.statusText,
        headers: responseHeaders
      });
    } catch (_) {
      return jsonError(502, "Não foi possível contactar o servidor do Bisno. Tenta novamente.");
    }
  }
};
