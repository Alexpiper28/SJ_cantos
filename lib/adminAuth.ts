import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

const ADMIN_COOKIE_NAME = "admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12;

type AdminSessionPayload = {
  username: string;
  exp: number;
};

// Role types
export type UserRole = "admin" | "editor";

function base64UrlEncode(value: string) {
  return Buffer.from(value, "utf8").toString("base64url");
}

function base64UrlDecode(value: string) {
  return Buffer.from(value, "base64url").toString("utf8");
}

function getAdminUsernames() {
  return (process.env.ADMIN_USERNAMES ?? "")
    .split(",")
    .map((username) => username.trim().toLowerCase())
    .filter(Boolean);
}

function getAdminUsersMap() {
  const entries = (process.env.ADMIN_USERS ?? "")
    .split(";")
    .map((entry) => entry.trim())
    .filter(Boolean);

  const users = new Map<string, string>();
  for (const entry of entries) {
    const separatorIndex = entry.indexOf(":");
    if (separatorIndex <= 0) continue;

    const username = entry.slice(0, separatorIndex).trim().toLowerCase();
    const password = entry.slice(separatorIndex + 1).trim();
    if (!username || !password) continue;

    users.set(username, password);
  }

  return users;
}

function getAllowedAdminUsernames() {
  const adminUsers = getAdminUsersMap();
  if (adminUsers.size > 0) {
    return [...adminUsers.keys()];
  }

  return getAdminUsernames();
}

function getSessionSecret() {
  return process.env.ADMIN_SESSION_SECRET ?? "";
}

function signPayload(payloadEncoded: string) {
  const secret = getSessionSecret();
  if (!secret) return "";
  return createHmac("sha256", secret).update(payloadEncoded).digest("base64url");
}

function safeEqual(a: string, b: string) {
  const aBuf = Buffer.from(a, "utf8");
  const bBuf = Buffer.from(b, "utf8");
  if (aBuf.length !== bBuf.length) return false;
  return timingSafeEqual(aBuf, bBuf);
}

function createSessionToken(username: string) {
  const payload: AdminSessionPayload = {
    username: username.toLowerCase(),
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const payloadEncoded = base64UrlEncode(JSON.stringify(payload));
  const signature = signPayload(payloadEncoded);
  return `${payloadEncoded}.${signature}`;
}

function parseAndVerifySessionToken(token: string | undefined | null): AdminSessionPayload | null {
  if (!token) return null;
  const [payloadEncoded, signature] = token.split(".");
  if (!payloadEncoded || !signature) return null;

  const expectedSignature = signPayload(payloadEncoded);
  if (!expectedSignature || !safeEqual(signature, expectedSignature)) return null;

  try {
    const payload = JSON.parse(base64UrlDecode(payloadEncoded)) as AdminSessionPayload;
    if (!payload?.username || !payload?.exp) return null;
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export function isAdminAllowed(username: string, password: string) {
  const normalizedUsername = username.trim().toLowerCase();
  if (!normalizedUsername || !password || !getSessionSecret()) return false;

  const adminUsers = getAdminUsersMap();
  if (adminUsers.size > 0) {
    const userPassword = adminUsers.get(normalizedUsername);
    if (!userPassword) return false;
    return safeEqual(password, userPassword);
  }

  const adminPassword = process.env.ADMIN_PASSWORD ?? "";
  const allowedUsernames = getAdminUsernames();
  if (!adminPassword || allowedUsernames.length === 0) return false;

  return allowedUsernames.includes(normalizedUsername) && safeEqual(password, adminPassword);
}

/**
 * Determines the role of a user based on their username.
 * "admin" role: full access (create, edit all, delete)
 * "editor" role: can only add songs, edit own songs, cannot delete
 */
export function getUserRole(username: string | null): UserRole | null {
  if (!username) return null;
  const normalizedUsername = username.trim().toLowerCase();
  // The "admin" username has full access
  if (normalizedUsername === "admin") {
    return "admin";
  }
  // Any other valid user is an editor
  const allowedUsernames = getAllowedAdminUsernames();
  if (allowedUsernames.includes(normalizedUsername)) {
    return "editor";
  }
  return null;
}

/**
 * Check if user has admin role (full access)
 */
export function isAdminUser(username: string | null): boolean {
  return getUserRole(username) === "admin";
}

/**
 * Check if user can delete songs (admin only)
 */
export function canDeleteSongs(username: string | null): boolean {
  return isAdminUser(username);
}

/**
 * Check if user can edit a specific song (admin or song creator)
 */
export function canEditSong(username: string | null, songCreator: string | null): boolean {
  // Admin can edit any song
  if (isAdminUser(username)) return true;
  // Editor can only edit their own songs
  if (username && songCreator) {
    return username.toLowerCase() === songCreator.toLowerCase();
  }
  return false;
}

export async function setAdminSession(username: string) {
  const store = await cookies();
  const token = createSessionToken(username);
  store.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_TTL_SECONDS,
    path: "/",
  });
}

export async function clearAdminSession() {
  const store = await cookies();
  store.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    expires: new Date(0),
    path: "/",
  });
}

export async function getAdminSessionUsername() {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE_NAME)?.value;
  const payload = parseAndVerifySessionToken(token);
  if (!payload) return null;

  const allowedUsernames = getAllowedAdminUsernames();
  return allowedUsernames.includes(payload.username) ? payload.username : null;
}
