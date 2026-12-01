import { proxy } from "../_proxy.js";
export async function onRequest(context) {
  const url = new URL(context.request.url);
  return proxy(context.request, context, url.pathname);
}
