import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import type { IUser } from "@/models/User";

/**
 * Kontroly oprávnení pre API. Middleware overuje iba platnosť prihlásenia,
 * rolu a firmu musí overiť každý handler sám — vždy cez tieto funkcie.
 */

type Denied = { ok: false; response: NextResponse };
type Allowed = { ok: true; user: IUser };
type Scoped = Allowed & { scope: Record<string, unknown> };

const unauthenticated = (): Denied => ({
  ok: false,
  response: NextResponse.json({ error: "Neprihlásený" }, { status: 401 }),
});

const forbidden = (): Denied => ({
  ok: false,
  response: NextResponse.json({ error: "Prístup zamietnutý." }, { status: 403 }),
});

/** Prihlásený aktívny používateľ. */
export async function requireUser(): Promise<Allowed | Denied> {
  const user = await getCurrentUser();
  if (!user) return unauthenticated();
  return { ok: true, user };
}

/** Iba Správca. */
export async function requireAdmin(): Promise<Allowed | Denied> {
  const user = await getCurrentUser();
  if (!user) return unauthenticated();
  if (user.role !== "admin") return forbidden();
  return { ok: true, user };
}

/**
 * Čítanie údajov spoločností. Vracia `scope` — filter na pole `cn`,
 * ktorý sa musí pridať do každého dopytu.
 *
 * - Správca: vybraná spoločnosť, alebo bez filtra (všetky).
 * - Používateľ: vybraná spoločnosť iba ak ju má pridelenú (inak 403);
 *   bez výberu iba jeho pridelené spoločnosti.
 */
export async function requireCompanyScope(
  cn: string | null | undefined
): Promise<Scoped | Denied> {
  const user = await getCurrentUser();
  if (!user) return unauthenticated();

  if (user.role === "admin") {
    return { ok: true, user, scope: cn ? { cn } : {} };
  }

  const own: string[] = user.companies ?? [];
  if (cn) {
    if (!own.includes(cn)) return forbidden();
    return { ok: true, user, scope: { cn } };
  }
  return { ok: true, user, scope: { cn: { $in: own } } };
}
