/**
 * Encaminha as rotas /api/* do Cloudflare Pages para o backend original do BISNO.
 * Mantém método, query string, cabeçalhos, corpo e cookies da sessão sem os transformar.
 */
export async function onRequest({ request, env }) {
  const configuredOrigin = env?.BISNO_API_ORIGIN;

  if (!configuredOrigin) {
    return new Response(
      JSON.stringify({ erro: "A ligação à API do BISNO não está configurada." }),
      {
        status: 503,
        headers: {
          "content-type": "application/json; charset=utf-8",
          "cache-control": "no-store"
        }
      }
    );
  }

  let apiOrigin;
  try {
    apiOrigin = new URL(configuredOrigin);
    if (apiOrigin.protocol !== "https:") {
      throw new Error("A origem da API tem de usar HTTPS.");
    }
  } catch {
    return new Response(
      JSON.stringify({ erro: "A origem da API do BISNO é inválida." }),
      {
        status: 500,
        headers: {
          "content-type": "application/json; charset=utf-8",
          "cache-control": "no-store"
        }
      }
    );
  }

  const incomingUrl = new URL(request.url);
  const upstreamUrl = new URL(
    incomingUrl.pathname + incomingUrl.search,
    apiOrigin
  );

  try {
    // A resposta é devolvida directamente para preservar Set-Cookie e os restantes
    // cabeçalhos do Express. O browser continua sempre a comunicar com pages.dev.
    const upstreamRequest = new Request(upstreamUrl.toString(), request);
    return await fetch(upstreamRequest);
  } catch {
    return new Response(
      JSON.stringify({ erro: "Não foi possível contactar o servidor do BISNO." }),
      {
        status: 502,
        headers: {
          "content-type": "application/json; charset=utf-8",
          "cache-control": "no-store"
        }
      }
    );
  }
}
