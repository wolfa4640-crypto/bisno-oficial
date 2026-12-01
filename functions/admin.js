import { proxy } from "./_proxy.js";
export async function onRequest(context) {
  return proxy(context.request, context, "/admin");
}
