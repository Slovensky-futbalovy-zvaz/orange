import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

/**
 * Každý chránený handler musí odmietnuť skôr, než sa dotkne databázy.
 * Modely sú nahradené objektom, ktorý pri akomkoľvek použití vyhodí chybu.
 */
const { mockGetCurrentUser, untouchable } = vi.hoisted(() => ({
  mockGetCurrentUser: vi.fn(),
  untouchable: () => ({
    default: new Proxy(
      {},
      {
        get(_t, prop) {
          if (typeof prop === "symbol" || prop === "then") return undefined;
          throw new Error(`Databáza použitá pred kontrolou oprávnení: ${String(prop)}`);
        },
      }
    ),
  }),
}));

vi.mock("@/lib/mongodb", () => ({ connectDB: vi.fn() }));
vi.mock("@/lib/auth", () => ({ getCurrentUser: mockGetCurrentUser }));
vi.mock("@/models/Company", untouchable);
vi.mock("@/models/Codebook", untouchable);
vi.mock("@/models/Person", untouchable);
vi.mock("@/models/Invoice", untouchable);
vi.mock("@/models/CompanyInvoice", untouchable);
vi.mock("@/models/MonthlyImport", untouchable);

import * as companies from "@/app/api/companies/route";
import * as companyById from "@/app/api/companies/[id]/route";
import * as codebook from "@/app/api/codebook/route";
import * as codebookById from "@/app/api/codebook/[id]/route";
import * as syncInvoices from "@/app/api/codebook/sync-invoices/route";
import * as pair from "@/app/api/invoices/[id]/pair/route";
import * as persons from "@/app/api/persons/route";
import * as personById from "@/app/api/persons/[id]/route";
import * as importRoute from "@/app/api/import/route";
import * as periods from "@/app/api/periods/route";
import * as reports from "@/app/api/reports/route";
import * as reportByMonth from "@/app/api/reports/[month]/route";
import * as reportExport from "@/app/api/reports/[month]/export/route";
import * as analytics from "@/app/api/analytics/route";
import * as services from "@/app/api/services/route";
import * as companyInvoices from "@/app/api/company-invoices/route";
import * as serviceReport from "@/app/api/service-report/[month]/route";
import * as companyReport from "@/app/api/company-report/[month]/route";

type Handler = (req: NextRequest, ctx: { params: Promise<Record<string, string>> }) => Promise<Response>;
const h = (fn: unknown) => fn as Handler;

const regularUser = { _id: "u1", role: "user", status: "active", companies: ["100"] };
const ID = "507f1f77bcf86cd799439011";

const call = (fn: Handler, method: string, path: string, params: Record<string, string> = {}) =>
  fn(
    new NextRequest(`http://localhost:3000${path}`, {
      method,
      ...(method === "GET" ? {} : { body: JSON.stringify({}), headers: { "Content-Type": "application/json" } }),
    }),
    { params: Promise.resolve(params) }
  );

const adminOnly: Array<[string, Handler, string, string, Record<string, string>?]> = [
  ["POST /api/companies", h(companies.POST), "POST", "/api/companies"],
  ["PUT /api/companies/[id]", h(companyById.PUT), "PUT", `/api/companies/${ID}`, { id: ID }],
  ["DELETE /api/companies/[id]", h(companyById.DELETE), "DELETE", `/api/companies/${ID}`, { id: ID }],
  ["GET /api/codebook", h(codebook.GET), "GET", "/api/codebook?type=department"],
  ["POST /api/codebook", h(codebook.POST), "POST", "/api/codebook"],
  ["PUT /api/codebook/[id]", h(codebookById.PUT), "PUT", `/api/codebook/${ID}`, { id: ID }],
  ["DELETE /api/codebook/[id]", h(codebookById.DELETE), "DELETE", `/api/codebook/${ID}`, { id: ID }],
  ["GET /api/codebook/sync-invoices", h(syncInvoices.GET), "GET", "/api/codebook/sync-invoices"],
  ["PATCH /api/invoices/[id]/pair", h(pair.PATCH), "PATCH", `/api/invoices/${ID}/pair`, { id: ID }],
  ["GET /api/persons", h(persons.GET), "GET", "/api/persons"],
  ["POST /api/persons", h(persons.POST), "POST", "/api/persons"],
  ["GET /api/persons/[id]", h(personById.GET), "GET", `/api/persons/${ID}`, { id: ID }],
  ["PUT /api/persons/[id]", h(personById.PUT), "PUT", `/api/persons/${ID}`, { id: ID }],
  ["DELETE /api/persons/[id]", h(personById.DELETE), "DELETE", `/api/persons/${ID}`, { id: ID }],
  ["POST /api/import", h(importRoute.POST), "POST", "/api/import"],
];

// Používateľ má pridelenú spoločnosť 100, pýta sa na 200.
const companyScoped: Array<[string, Handler, string, Record<string, string>?]> = [
  ["GET /api/periods", h(periods.GET), "/api/periods?cn=200"],
  ["GET /api/reports", h(reports.GET), "/api/reports?cn=200"],
  ["GET /api/reports/[month]", h(reportByMonth.GET), "/api/reports/2026-05?cn=200", { month: "2026-05" }],
  ["GET /api/reports/[month]/export", h(reportExport.GET), "/api/reports/2026-05/export?cn=200", { month: "2026-05" }],
  ["GET /api/analytics", h(analytics.GET), "/api/analytics?cn=200&year=2026"],
  ["GET /api/services", h(services.GET), "/api/services?cn=200&year=2026"],
  ["GET /api/company-invoices", h(companyInvoices.GET), "/api/company-invoices?cn=200&year=2026"],
  ["GET /api/service-report/[month]", h(serviceReport.GET), "/api/service-report/2026-05?cn=200", { month: "2026-05" }],
  ["GET /api/company-report/[month]", h(companyReport.GET), "/api/company-report/2026-05?cn=200", { month: "2026-05" }],
];

beforeEach(() => {
  vi.clearAllMocks();
});

describe("admin-only API", () => {
  it.each(adminOnly)("%s returns 403 for a regular user", async (_name, fn, method, path, params) => {
    mockGetCurrentUser.mockResolvedValue(regularUser);
    const res = await call(fn, method, path, params);
    expect(res.status).toBe(403);
  });

  it.each(adminOnly)("%s returns 401 without an active user", async (_name, fn, method, path, params) => {
    mockGetCurrentUser.mockResolvedValue(null);
    const res = await call(fn, method, path, params);
    expect(res.status).toBe(401);
  });
});

describe("company-scoped API", () => {
  it.each(companyScoped)("%s returns 403 for a company that is not assigned", async (_name, fn, path, params) => {
    mockGetCurrentUser.mockResolvedValue(regularUser);
    const res = await call(fn, "GET", path, params);
    expect(res.status).toBe(403);
  });

  it.each(companyScoped)("%s returns 401 without an active user", async (_name, fn, path, params) => {
    mockGetCurrentUser.mockResolvedValue(null);
    const res = await call(fn, "GET", path, params);
    expect(res.status).toBe(401);
  });
});
