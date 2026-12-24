"use server";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createHmac } from "node:crypto";
import { COOKIE, SESSION_SECONDS, newSession, passwordMatches } from "../../lib/admin.ts";
import { overLimit } from "../../lib/net.ts";
import { redis, redisReady } from "../../lib/redis.ts";

async function tooManyTries(ip: string): Promise<boolean> {
  if (overLimit(`login:${ip}`, 5)) return true;
  if (!redisReady()) return false;
  const key = `login:${createHmac("sha256", process.env.ADMIN_PASSWORD ?? "").update(ip).digest("hex").slice(0, 24)}`;
  try {
    const [tries] = await redis<number>([["INCR", key], ["EXPIRE", key, 900]]);
    return tries > 10;
  } catch {
    return false;
  }
}

export async function login(form: FormData) {
  const h = await headers();
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  if (await tooManyTries(ip)) redirect("/admin?error=wait");
  if (!passwordMatches(String(form.get("password") ?? ""))) redirect("/admin?error=wrong");
  (await cookies()).set(COOKIE, newSession(), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/admin", maxAge: SESSION_SECONDS });
  redirect("/admin");
}

export async function logout() {
  (await cookies()).delete({ name: COOKIE, path: "/admin" });
  redirect("/admin");
}
