import fs from "node:fs";
import crypto from "node:crypto";
import assert from "node:assert/strict";
import { assignment, code, details, certificate } from "../website/engine.mjs";
const original = JSON.parse(fs.readFileSync("results/first/records.json"));
const index = JSON.parse(fs.readFileSync("website/index.json"));
let checks = 0;
for (const meta of index) {
  const body = fs.readFileSync("website/" + meta.file);
  assert.equal(
    crypto.createHash("sha256").update(body).digest("hex"),
    meta.sha256,
  );
  const row = JSON.parse(body);
  assert.deepEqual(row, original[meta.id]);
  for (let i = 0; i < 729; i++) {
    assert.equal(code(assignment(i)), i);
    const d = details(row, i);
    assert.ok(Math.abs(d.score - row.scores[i]) < 1e-9);
    assert.deepEqual(certificate(row, i, "manual").assignment, d.assignment);
    checks++;
  }
}
console.log(
  JSON.stringify({
    state: "pass",
    projections: index.length,
    assignmentChecks: checks,
  }),
);
