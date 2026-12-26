import assert from "node:assert/strict";
import { test } from "node:test";
import { newSession, passwordMatches, sessionValid } from "../lib/admin.ts";
import { clientLabel, dayOf, readRpc, readWords } from "../lib/usage.ts";

test("rpc reader keeps the tool and drops everything else", () => {
  const seen = readRpc({ method: "tools/call", params: { name: "check_name", arguments: { name: "SecretName" } } });
  assert.deepEqual(seen, { kind: "call", tool: "check_name", client: "" });
  assert.equal(readRpc({ method: "tools/call", params: { name: "x:y" } })?.tool, "unknown");
  assert.equal(readRpc({ method: "initialize", params: { clientInfo: { name: "cursor" } } })?.kind, "connect");
  assert.equal(readRpc({ method: "tools/list" }), null);
  assert.equal(readRpc(null), null);
});

test("searched words are cleaned and only read from known tools", () => {
  const call = (name: string, args: object) => readWords({ method: "tools/call", params: { name, arguments: args } });
  assert.deepEqual(call("check_name", { name: " FitPulse " }), { names: ["fitpulse"], sounds: [] });
  assert.deepEqual(call("check_domains", { names: ["josmov", "josmov", "a@b.com", 7] }).names, ["josmov"]);
  assert.deepEqual(call("find_fresh_names", { chunks: ["jos", "mov"] }).sounds, ["jos", "mov"]);
  assert.deepEqual(call("nope", { name: "secret" }).names, []);
  assert.deepEqual(readWords(null), { names: [], sounds: [] });
});

test("client labels come from a fixed list", () => {
  assert.equal(clientLabel("claude-code/2.1"), "Claude Code");
  assert.equal(clientLabel("Claude-User"), "Claude");
  assert.equal(clientLabel("<script>"), "Other");
});

test("days follow India time", () => assert.equal(dayOf(Date.parse("2026-12-24T19:00:00Z")), "2026-12-25"));

test("sessions expire, resist edits and end when the password changes", () => {
  delete process.env.ADMIN_PASSWORD;
  assert.equal(passwordMatches(""), false);
  process.env.ADMIN_PASSWORD = "short";
  assert.equal(passwordMatches("short"), false);
  process.env.ADMIN_PASSWORD = "unit-test-value-1";
  assert.ok(passwordMatches("unit-test-value-1") && !passwordMatches("nope"));
  const s = newSession(1000);
  assert.ok(sessionValid(s, 2000));
  assert.ok(!sessionValid(s, 1000 + 8 * 86400_000));
  assert.ok(!sessionValid(`9${s}`, 2000) && !sessionValid("a.b") && !sessionValid(undefined));
  process.env.ADMIN_PASSWORD = "unit-test-value-2";
  assert.ok(!sessionValid(s, 2000));
});
