/**
 * Encaminha a página privada /admin para o Express no Render.
 * A sessão continua no domínio do BISNO Pages porque o navegador
 * comunica sempre com a Cloudflare; o cookie recebido é reencaminhado.
 */
export async function onRequest({ request, env }) {
  const configuredOrigin = env?.BISNO_API_ORIGIN;
  if (!configuredOrigin) {
    return new Response("A ligação ao servidor do BISNO não está configurada.", {
      status: 503,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" }
    });
  }

  let apiOrigin;
  try {
    apiOrigin = new URL(configuredOrigin);
    if (apiOrigin.protocol !== "https:") throw new Error("HTTPS obrigatório");
  } catch {
    return new Response("A origem do servidor do BISNO é inválida.", {
      status: 500,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" }
    });
  }

  const incomingUrl = new URL(request.url);
  const upstreamUrl = new URL(incomingUrl.pathname + incomingUrl.search, apiOrigin);
  try {
    return await fetch(new Request(upstreamUrl.toString(), request));
  } catch {
    return new Response("Não foi possível contactar o servidor do BISNO.", {
      status: 502,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" }
    });
  }
}
