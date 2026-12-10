import { createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

// Server only. Passwords: scrypt with a random salt. Tokens: HS256 JWTs signed with JWT_SECRET.
const derive = promisify(scrypt) as (password: string, salt: Buffer, keylen: number) => Promise<Buffer>;
const TOKEN_DAYS = 30;

export const USER_COLUMNS = "id, username, name, email, phone";
export type User = { id: string; username: string; name: string; email: string; phone: string };

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${(await derive(password, salt, 64)).toString("hex")}`;
}

export async function checkPassword(password: string, stored: string) {
  const [salt, key] = stored.split(":");
  return timingSafeEqual(await derive(password, Buffer.from(salt, "hex"), 64), Buffer.from(key, "hex"));
}

const sign = (data: string) => {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) throw new Error("Set JWT_SECRET (32+ random characters) on the server.");
  return createHmac("sha256", secret).update(data).digest("base64url");
};

export function signToken(userId: string) {
  const payload = { sub: userId, exp: Math.floor(Date.now() / 1000) + TOKEN_DAYS * 86400 };
  const data = `${Buffer.from('{"alg":"HS256","typ":"JWT"}').toString("base64url")}.${Buffer.from(JSON.stringify(payload)).toString("base64url")}`;
  return `${data}.${sign(data)}`;
}

// The header is ignored and the signature always checked as HS256, so "alg: none" tricks don't apply.
export function verifyToken(token: string): string | null {
  const [header, payload, signature = ""] = token.split(".");
  const given = Buffer.from(signature);
  const expected = Buffer.from(sign(`${header}.${payload}`));
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const { sub, exp } = JSON.parse(Buffer.from(payload, "base64url").toString());
    return typeof sub === "string" && exp > Date.now() / 1000 ? sub : null;
  } catch {
    return null;
  }
}

export const userIdFrom = (request: Request) => verifyToken(request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "");

// The admin is the app owner, the same user as OUTREACH_USER_ID.
export const isAdmin = (userId: string) => !!process.env.OUTREACH_USER_ID && process.env.OUTREACH_USER_ID === userId;

export const sessionFor = (user: User) => Response.json({ token: signToken(user.id), user });
