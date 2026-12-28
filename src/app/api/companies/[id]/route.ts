export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Company from "@/models/Company";
import { requireAdmin } from "@/lib/access";

// PUT /api/companies/[id]
export async function PUT(req: NextRequest, props: { params: Promise<{ id: string }> }) {
  const access = await requireAdmin();
  if (!access.ok) return access.response;
  const params = await props.params;
  await connectDB();
  const body = await req.json();
  const company = await Company.findByIdAndUpdate(params.id, body, { returnDocument: "after" });
  if (!company) return NextResponse.json({ error: "Nenájdené" }, { status: 404 });
  return NextResponse.json(company);
}

// DELETE /api/companies/[id]
export async function DELETE(_: NextRequest, props: { params: Promise<{ id: string }> }) {
  const access = await requireAdmin();
  if (!access.ok) return access.response;
  const params = await props.params;
  await connectDB();
  await Company.findByIdAndDelete(params.id);
  return NextResponse.json({ ok: true });
}
