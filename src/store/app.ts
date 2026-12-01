"use client";

import { createStore } from "./createStore";

/** "na" means the check does not apply to the selected network. */
export type Health = "checking" | "good" | "delayed" | "na";

export interface AppStatusState {
  /** The selected network's EVM RPC: is it reachable and producing recent blocks? */
  chain: Health;
  /** The Atlas catalog API, reached through the frontend proxy. */
  api: Health;
  /** Epoch ms of the last completed check, or null before the first one. */
  checkedAt: number | null;
}

export const INITIAL_APP_STATUS: AppStatusState = { chain: "checking", api: "checking", checkedAt: null };

export const appStore = createStore<AppStatusState>(INITIAL_APP_STATUS);

export function resetAppStatus(): void {
  appStore.setState(INITIAL_APP_STATUS);
}
