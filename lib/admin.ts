import { createHmac, timingSafeEqual } from "node:crypto";

export const COOKIE = "fnm_admin";
export const SESSION_SECONDS = 7 * 24 * 3600;
const password = () => process.env.ADMIN_PASSWORD ?? "";
/** The panel stays shut until a long enough password is set. */
export const adminReady = () => password().length >= 12;

const sign = (text: string) => createHmac("sha256", `session:${password()}`).update(text).digest("hex");
const same = (a: string, b: string) => {
  const key = (s: string) => createHmac("sha256", "compare").update(s).digest();
  return timingSafeEqual(key(a), key(b));
};

export const passwordMatches = (given: string) => adminReady() && same(given, password());
export function newSession(now = Date.now()): string {
  const until = String(now + SESSION_SECONDS * 1000);
  return `${until}.${sign(until)}`;
}
/** Changing the password signs everyone out, because it is the signing key. */
export function sessionValid(value: string | undefined, now = Date.now()): boolean {
  if (!adminReady() || !value) return false;
  const [until, mac] = value.split(".");
  return Boolean(until && mac) && same(mac, sign(until)) && Number(until) > now;
}
