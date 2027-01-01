// Same-device privacy partition tests (run: bun test).
// Owner order 30 Dec 2026: "ek hi phone par doosra account pehle
// account ki device-saved file items na dekh sakay — sab theek karo."
// Guest saves claim into the account at login; a later guest or a
// second account on the same device sees/edits/deletes none of the
// first account's device rows, profile, vault or scoped values.
import { beforeEach, describe, expect, test } from "bun:test";

class MemStorage {
  map = new Map<string, string>();
  getItem(k: string) { return this.map.get(k) ?? null; }
  setItem(k: string, v: string) { this.map.set(k, String(v)); }
  removeItem(k: string) { this.map.delete(k); }
  clear() { this.map.clear(); }
  key(i: number) { return [...this.map.keys()][i] ?? null; }
  get length() { return this.map.size; }
}
const storage = new MemStorage();
(globalThis as Record<string, unknown>)["localStorage"] = storage;

const { runLocalAction } = await import("../client/src/local-api");
const owner = await import("../client/src/device-owner");

type Dash = {
  fileItems: { id: number; name: string }[];
  saved: { title: string }[];
  profileJson: string;
  vaultCiphertext: string;
};
const dash = async (args: Record<string, unknown>) =>
  await runLocalAction("getDashboard", args) as Dash;
const addFile = (args: Record<string, unknown>, name: string) =>
  runLocalAction("addFileItem", {
    ...args, name, category: "Study", status: "ready", expiryDate: null, note: "",
  });

describe("same-device privacy partition", () => {
  beforeEach(() => storage.clear());

  test("guest saves claim into account A; guest and account B see none of A", async () => {
    await addFile({}, "TEST guest file");
    owner.scopedSet("gvas-eligibility-v1", JSON.stringify({ study: { field: "computer" } }));
    const a = await runLocalAction("createEmailAccount", {
      email: "a@example.com", password: "DevicePass19", displayName: "A",
    }) as { token: string };
    expect((await dash({ token: a.token })).fileItems.map((x) => x.name))
      .toContain("TEST guest file");
    /* Scoped guest value claimed into A's partition, gone for guest. */
    expect(owner.scopedGet("gvas-eligibility-v1")).toContain("computer");
    await addFile({ token: a.token }, "TEST A private");
    await runLocalAction("saveVault", { token: a.token, ciphertext: "A-CIPHER" });
    await runLocalAction("logout", { token: a.token });

    const guestDash = await dash({});
    expect(JSON.stringify(guestDash)).not.toContain("A private");
    expect(JSON.stringify(guestDash)).not.toContain("guest file");
    expect(guestDash.vaultCiphertext).toBe("");
    expect(owner.scopedGet("gvas-eligibility-v1")).toBeNull();

    const b = await runLocalAction("createEmailAccount", {
      email: "b@example.com", password: "DevicePass29", displayName: "B",
    }) as { token: string };
    const bDash = await dash({ token: b.token });
    expect(JSON.stringify(bDash)).not.toContain("A private");
    expect(bDash.vaultCiphertext).toBe("");
    expect(owner.scopedGet("gvas-eligibility-v1")).toBeNull();
  });

  test("account B cannot edit or delete account A rows; B delete-all leaves A intact", async () => {
    const a = await runLocalAction("createEmailAccount", {
      email: "a@example.com", password: "DevicePass19", displayName: "A",
    }) as { token: string };
    await addFile({ token: a.token }, "TEST A private");
    const aId = (await dash({ token: a.token })).fileItems[0]?.id ?? -1;
    await runLocalAction("logout", { token: a.token });
    const b = await runLocalAction("createEmailAccount", {
      email: "b@example.com", password: "DevicePass29", displayName: "B",
    }) as { token: string };
    await expect(runLocalAction("updateFileItem", {
      token: b.token, id: aId, status: "needed", expiryDate: null, name: "hijack", note: "",
    })).rejects.toThrow();
    await expect(runLocalAction("deleteFileItem", { token: b.token, id: aId }))
      .rejects.toThrow();
    await addFile({ token: b.token }, "TEST B own");
    await runLocalAction("deleteAllMyData", { token: b.token });
    const a2 = await runLocalAction("loginWithEmail", {
      email: "a@example.com", password: "DevicePass19",
    }) as { token: string };
    const aDash = await dash({ token: a2.token });
    expect(aDash.fileItems.map((x) => x.name)).toEqual(["TEST A private"]);
  });

  test("server-account claim hides merged guest rows from everyone else", async () => {
    await addFile({}, "TEST guest to server");
    await runLocalAction("claimGuestDeviceData", { deviceOwnerKey: "server:7" });
    expect(JSON.stringify(await dash({}))).not.toContain("guest to server");
    /* Even the same server account's device dashboard hides the
       merged copy — the server row is the one shown. */
    expect(JSON.stringify(await dash({ deviceOwnerKey: "server:7" })))
      .not.toContain("guest to server");
    expect(JSON.stringify(await dash({ deviceOwnerKey: "server:8" })))
      .not.toContain("guest to server");
  });

  test("unidentifiable token sees no personal rows and cannot save into guest pool", async () => {
    await addFile({}, "TEST guest only");
    const d = await dash({ token: "not-a-real-session-token" });
    expect(d.fileItems).toEqual([]);
    await expect(addFile({ token: "not-a-real-session-token" }, "TEST leak"))
      .rejects.toThrow();
    expect((await dash({})).fileItems.map((x) => x.name)).toEqual(["TEST guest only"]);
  });
});
