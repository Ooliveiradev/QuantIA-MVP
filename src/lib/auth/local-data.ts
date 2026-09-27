/** Only QuantIA project data; never clear unrelated origin storage. */
export const LOCAL_PROJECT_KEYS = [
  "quantia_historico_projetos_v1",
  "quantia_user_presets",
  "quantia_active_scope_id",
] as const;
export const LOGOUT_EVENT_KEY = "quantia_logout";

export function clearLocalProjectData(): boolean {
  let cleared = true;
  for (const key of LOCAL_PROJECT_KEYS) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      cleared = false;
    }
  }
  return cleared;
}

export function notifyOtherTabs() {
  try {
    window.localStorage.setItem(LOGOUT_EVENT_KEY, String(Date.now()));
  } catch {
    /* Session checks also run on focus and pageshow. */
  }
}
