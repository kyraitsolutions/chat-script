import { COOKIES_STORAGE_KEY } from "@/constant/constant";
import { CookieUtils } from "@/utils/cookie-storage.utils";
import { generateVisitorId } from "@/utils/generateVisitorId";

/**
 * The visitor id is kept in localStorage, not a cookie: inside an iframe on another
 * website, browsers block third-party cookies, so a cookie id was lost on every visit.
 * localStorage is partitioned per website but persists. If storage is blocked entirely,
 * the id lives in memory for the visit.
 */
const memory = new Map<string, string>();

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return memory.get(key) ?? null;
  }
}

function write(key: string, value: string) {
  memory.set(key, value);
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* storage blocked: memory only */
  }
}

export function getVisitorId(): string {
  if (typeof window === "undefined") return "";
  let id = read(COOKIES_STORAGE_KEY.VISITOR_ID);
  if (!id) {
    // Keep the id of visitors who already have the old cookie.
    const legacy = CookieUtils.getItem<string>(COOKIES_STORAGE_KEY.VISITOR_ID);
    id = legacy ? String(legacy) : generateVisitorId();
    write(COOKIES_STORAGE_KEY.VISITOR_ID, id);
  }
  return id;
}

export function getLastInitAt(): number {
  return Number(read(COOKIES_STORAGE_KEY.LAST_INIT_AT) || 0);
}

export function setLastInitAt(at: number) {
  write(COOKIES_STORAGE_KEY.LAST_INIT_AT, String(at));
}
