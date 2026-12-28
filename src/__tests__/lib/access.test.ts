import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockGetCurrentUser } = vi.hoisted(() => ({ mockGetCurrentUser: vi.fn() }));
vi.mock("@/lib/auth", () => ({ getCurrentUser: mockGetCurrentUser }));

import { requireUser, requireAdmin, requireCompanyScope } from "@/lib/access";

const admin = { role: "admin", status: "active", companies: [] };
const user = { role: "user", status: "active", companies: ["100", "300"] };

beforeEach(() => {
  vi.clearAllMocks();
});

describe("requireUser", () => {
  it("returns 401 when nobody is logged in", async () => {
    mockGetCurrentUser.mockResolvedValue(null);
    const r = await requireUser();
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.response.status).toBe(401);
  });

  it("passes any logged-in user", async () => {
    mockGetCurrentUser.mockResolvedValue(user);
    expect((await requireUser()).ok).toBe(true);
  });
});

describe("requireAdmin", () => {
  it("returns 401 when nobody is logged in", async () => {
    mockGetCurrentUser.mockResolvedValue(null);
    const r = await requireAdmin();
    if (!r.ok) expect(r.response.status).toBe(401);
    expect(r.ok).toBe(false);
  });

  it("returns 403 for a regular user", async () => {
    mockGetCurrentUser.mockResolvedValue(user);
    const r = await requireAdmin();
    if (!r.ok) expect(r.response.status).toBe(403);
    expect(r.ok).toBe(false);
  });

  it("passes an admin", async () => {
    mockGetCurrentUser.mockResolvedValue(admin);
    expect((await requireAdmin()).ok).toBe(true);
  });
});

describe("requireCompanyScope", () => {
  it("returns 401 when nobody is logged in", async () => {
    mockGetCurrentUser.mockResolvedValue(null);
    const r = await requireCompanyScope("100");
    if (!r.ok) expect(r.response.status).toBe(401);
    expect(r.ok).toBe(false);
  });

  it("admin without a company sees everything", async () => {
    mockGetCurrentUser.mockResolvedValue(admin);
    const r = await requireCompanyScope("");
    expect(r.ok && r.scope).toEqual({});
  });

  it("admin with a company is filtered to it", async () => {
    mockGetCurrentUser.mockResolvedValue(admin);
    const r = await requireCompanyScope("200");
    expect(r.ok && r.scope).toEqual({ cn: "200" });
  });

  it("user may read an assigned company", async () => {
    mockGetCurrentUser.mockResolvedValue(user);
    const r = await requireCompanyScope("300");
    expect(r.ok && r.scope).toEqual({ cn: "300" });
  });

  it("user gets 403 for a company that is not assigned", async () => {
    mockGetCurrentUser.mockResolvedValue(user);
    const r = await requireCompanyScope("200");
    if (!r.ok) expect(r.response.status).toBe(403);
    expect(r.ok).toBe(false);
  });

  it("user without a selected company is limited to assigned ones", async () => {
    mockGetCurrentUser.mockResolvedValue(user);
    for (const cn of ["", null, undefined]) {
      const r = await requireCompanyScope(cn);
      expect(r.ok && r.scope).toEqual({ cn: { $in: ["100", "300"] } });
    }
  });

  it("user with no companies matches nothing", async () => {
    mockGetCurrentUser.mockResolvedValue({ role: "user", status: "active", companies: [] });
    const r = await requireCompanyScope(null);
    expect(r.ok && r.scope).toEqual({ cn: { $in: [] } });
  });
});
