import { beforeEach, expect, it, vi } from "vitest";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { initialStore } from "./domain";
const mocks = vi.hoisted(() => ({ identity: vi.fn(), query: vi.fn() }));
vi.mock("../server/identity.js", () => ({ userFromToken: mocks.identity }));
vi.mock("@neondatabase/serverless", () => ({
  neon: () => ({ query: mocks.query }),
}));
import handler from "../api/state";
function response() {
  const res = { setHeader: vi.fn(), status: vi.fn(), json: vi.fn() };
  res.status.mockReturnValue(res);
  res.json.mockReturnValue(res);
  return res;
}
beforeEach(() => {
  vi.clearAllMocks();
  process.env.DATABASE_URL = "postgres://unused";
  process.env.NEON_AUTH_BASE_URL = "https://auth.example.test/auth";
  mocks.identity.mockResolvedValue("verified-user");
});
it("denies unauthenticated requests without accessing the database", async () => {
  mocks.identity.mockResolvedValue(null);
  const res = response();
  await handler(
    { method: "GET", headers: {} } as VercelRequest,
    res as unknown as VercelResponse,
  );
  expect(res.status).toHaveBeenCalledWith(401);
  expect(mocks.query).not.toHaveBeenCalled();
});
it("derives the owner from the verified identity rather than client input", async () => {
  const res = response();
  mocks.query.mockResolvedValue({ rows: [] });
  await handler(
    {
      method: "GET",
      headers: { authorization: "Bearer test" },
      query: { user_id: "victim" },
    } as unknown as VercelRequest,
    res as unknown as VercelResponse,
  );
  expect(mocks.query.mock.calls[0][1]).toEqual(["verified-user"]);
  expect(res.json).toHaveBeenCalledWith({
    store: null,
    revision: 0,
    updatedAt: null,
  });
});
it("rejects stale revisions and does not upsert over a conflicting account", async () => {
  const res = response();
  mocks.query.mockResolvedValue({ rows: [], rowCount: 0 });
  await handler(
    {
      method: "PUT",
      headers: {
        authorization: "Bearer test",
        "content-type": "application/json",
        "if-match": "2",
      },
      body: initialStore(),
    } as VercelRequest,
    res as unknown as VercelResponse,
  );
  expect(res.status).toHaveBeenCalledWith(409);
  expect(mocks.query.mock.calls[0][1][0]).toBe("verified-user");
  expect(mocks.query.mock.calls[0][1][2]).toBe(2);
});
it("rejects invalid snapshots and missing revision before any write", async () => {
  const res = response();
  await handler(
    {
      method: "PUT",
      headers: {
        authorization: "Bearer test",
        "content-type": "application/json",
        "if-match": "0",
      },
      body: { version: 999 },
    } as VercelRequest,
    res as unknown as VercelResponse,
  );
  expect(res.status).toHaveBeenCalledWith(400);
  expect(mocks.query).not.toHaveBeenCalled();
});
it("migrates legacy account snapshots on read without writing or changing the revision", async () => {
  const legacy = { ...initialStore(), version: 2 };
  mocks.query.mockResolvedValue({
    rows: [
      { document: legacy, revision: 4, updated_at: "2026-12-07T12:00:00Z" },
    ],
  });
  const res = response();
  await handler(
    {
      method: "GET",
      headers: { authorization: "Bearer test" },
    } as VercelRequest,
    res as unknown as VercelResponse,
  );
  expect(mocks.query).toHaveBeenCalledTimes(1);
  expect(res.json).toHaveBeenCalledWith({
    store: initialStore(),
    revision: 4,
    updatedAt: "2026-12-07T12:00:00Z",
  });
});
