// Typed RPC client. Types come straight from `server/src/actions.ts` — no
// codegen. `createActionClient` returns a proxy that POSTs `{action, args}`
// to `./actions` and returns the typed response.
//
// `import type { Actions }` is type-only by design: the client bundle never
// pulls in any server runtime (bun:sqlite, file APIs, etc.). With
// `verbatimModuleSyntax: true`, dropping `type` is a compile error.
//
// Static-host mode (GitHub Pages): there is no server behind ./actions, so
// `actionFetch` runs the same action contract inside the visitor's browser
// (see local-api.ts) — the full system works from the GitHub Pages link,
// with account + saved data kept only on that device. In the Muse space
// the real server answers and local mode never runs.

import type { Actions } from "../../server/src/actions";
import { createActionClient } from "@hatch/space-sdk/client";
import { actionFetch } from "./local-api";

export const api = createActionClient<typeof Actions>({ fetch: actionFetch as typeof fetch });

// Re-exported for convenience so client code can do
//
//     import { api, type ApiResponse } from "./api";
//     type Article = ApiResponse<typeof api, "listArticles">["articles"][number];
//
// They are also available directly from "@hatch/space-sdk/client".
export type { ApiRequest, ApiResponse } from "@hatch/space-sdk/client";

/** Session token for the logged-in account (written by the account
 *  panel in privacy.tsx). Personal actions must send it; without it
 *  the server returns only public data and refuses personal saves. */
export const getSessionToken = (): string => {
  try { return localStorage.getItem("visa-session-token") ?? ""; } catch { return ""; }
};
