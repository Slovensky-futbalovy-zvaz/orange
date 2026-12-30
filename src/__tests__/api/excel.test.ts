import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import * as XLSX from "xlsx";

const { mockGetCurrentUser, mockLean } = vi.hoisted(() => ({
  mockGetCurrentUser: vi.fn(),
  mockLean: vi.fn(),
}));

vi.mock("@/lib/mongodb", () => ({ connectDB: vi.fn() }));
vi.mock("@/lib/auth", () => ({ getCurrentUser: mockGetCurrentUser }));
vi.mock("@/models/Invoice", () => ({
  default: { find: () => ({ sort: () => ({ lean: mockLean }) }) },
}));

import { GET as exportReport } from "@/app/api/reports/[month]/export/route";

const rowsOf = (ws: XLSX.WorkSheet) => XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1 });

/** Rovnaké volania ako import osôb v src/app/people/page.tsx. */
describe("Čítanie Excelu pri importe osôb", () => {
  it.each(["xlsx", "biff8"] as const)("prečíta riadky zo súboru %s", (bookType) => {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.aoa_to_sheet([
        ["Stredisko", "Číslo", "Osoba", "Typ profilu", "Limit na volania"],
        ["Účtáreň", "+421905000111", "Ľubica Žltá", "S", 35.5],
        ["", 421905000222, "Ján Čierny", "P", ""],
      ]),
      "Osoby"
    );
    const file: ArrayBuffer = XLSX.write(wb, { type: "array", bookType });

    const read = XLSX.read(file);
    const rows = XLSX.utils.sheet_to_json(read.Sheets[read.SheetNames[0]]) as Array<Record<string, unknown>>;

    expect(rows).toHaveLength(2);
    expect(rows[0]).toEqual({
      Stredisko: "Účtáreň",
      Číslo: "+421905000111",
      Osoba: "Ľubica Žltá",
      "Typ profilu": "S",
      "Limit na volania": 35.5,
    });
    expect(rows[1]).toMatchObject({ Číslo: 421905000222, Osoba: "Ján Čierny" });
  });
});

describe("GET /api/reports/[month]/export", () => {
  beforeEach(() => {
    mockGetCurrentUser.mockResolvedValue({ _id: "a1", role: "admin", status: "active", companies: [] });
    mockLean.mockResolvedValue([
      {
        department: "Účtáreň",
        personName: "Ľubica Žltá",
        serviceIdentification: "0905000111",
        userName: "Test",
        profileType: "S",
        monthlyServiceLimit: 20,
        celkovaCena: 32.5,
        overTheLimit: 12.5,
        details: [{ entryName: "Roaming", priceWithoutVat: 12.5 }],
      },
    ]);
  });

  it("vráti súbor s prehľadom a sumarizáciou", async () => {
    const res = await exportReport(new NextRequest("http://localhost:3000/api/reports/2026-11/export"), {
      params: Promise.resolve({ month: "2026-11" }),
    });

    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Disposition")).toContain("Orange_nadlimity_2026-11.xlsx");

    const wb = XLSX.read(await res.arrayBuffer());
    expect(wb.SheetNames).toEqual(["Nadlimity", "Sumarizácia"]);
    expect(rowsOf(wb.Sheets["Nadlimity"])[1]).toEqual([
      "Účtáreň", "Ľubica Žltá", "0905000111", "Test", "S", 20, 32.5, 12.5, "Roaming: 12.50 €",
    ]);
    expect(rowsOf(wb.Sheets["Sumarizácia"])[1]).toEqual(["Účtáreň", 1, 32.5, 12.5]);
  });
});
