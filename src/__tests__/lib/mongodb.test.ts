import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockConnect, mockSeedAdmin } = vi.hoisted(() => ({
  mockConnect: vi.fn(),
  mockSeedAdmin: vi.fn(),
}));

vi.mock("mongoose", () => ({ default: { connect: mockConnect } }));
vi.mock("@/lib/seed", () => ({ seedAdmin: mockSeedAdmin }));

const connection = { name: "connection" };

async function loadConnectDB() {
  const { connectDB } = await import("@/lib/mongodb");
  return connectDB;
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.resetModules();
  Reflect.deleteProperty(globalThis, "mongooseCache");
  mockSeedAdmin.mockResolvedValue(undefined);
});

describe("connectDB", () => {
  it("reconnects on the next call after a failed connection", async () => {
    mockConnect
      .mockRejectedValueOnce(new Error("querySrv ENOTFOUND"))
      .mockResolvedValueOnce(connection);
    const connectDB = await loadConnectDB();

    await expect(connectDB()).rejects.toThrow("querySrv ENOTFOUND");
    await expect(connectDB()).resolves.toBe(connection);
    expect(mockConnect).toHaveBeenCalledTimes(2);
  });

  it("shares one connection between concurrent and later calls", async () => {
    mockConnect.mockResolvedValue(connection);
    const connectDB = await loadConnectDB();

    await Promise.all([connectDB(), connectDB()]);
    await connectDB();
    expect(mockConnect).toHaveBeenCalledTimes(1);
  });
});
