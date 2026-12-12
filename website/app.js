import { assignment, code, details, certificate } from "./engine.mjs";
const $ = (s) => document.querySelector(s);
const names = {
  strongest_one: "Strongest one",
  strongest_two: "Strongest two",
  expanded: "Two-round expansion",
  budget_control: "Equal-budget control",
  full: "Full finite oracle",
};
let index = [],
  row = null,
  current = 0,
  method = "strongest_two",
  history = [],
  sequence = 0,
  failed = 0;
const cache = new Map();
const fmt = (x) => x.toFixed(3);
$("#theme").onclick = () => {
  document.body.classList.toggle("dark");
  $("#theme").textContent = document.body.classList.contains("dark")
    ? "Light"
    : "Dark";
};
$("#seed").innerHTML = Array.from(
  { length: 16 },
  (_, i) => `<option value="${i}">${i}</option>`,
).join("");
function currentMeta() {
  return index.find(
    (x) =>
      x.family === Number($("#family").value) &&
      x.cv === Number($("#cv").value) &&
      x.seed === Number($("#seed").value),
  );
}
async function open(id) {
  const ticket = ++sequence;
  failed = id;
  $("#app").hidden = true;
  $("#error").hidden = true;
  $("#loading").textContent =
    `Loading complete evidence for scenario ${id + 1}…`;
  try {
    let data = cache.get(id);
    if (!data) {
      const meta = index.find((x) => x.id === id);
      const response = await fetch(meta.file);
      if (!response.ok) throw Error("Missing scenario");
      const text = await response.text();
      const hash = Array.from(
        new Uint8Array(
          await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)),
        ),
        (b) => b.toString(16).padStart(2, "0"),
      ).join("");
      if (hash !== meta.sha256) throw Error("Evidence hash mismatch");
      data = JSON.parse(text);
      cache.set(id, data);
    }
    if (ticket !== sequence) return;
    row = data;
    method = "strongest_two";
    current = row.arms[method];
    history = [];
    $("#family").value = row.input.family;
    $("#cv").value = row.input.cv;
    $("#seed").value = row.input.seed;
    render();
    $("#app").hidden = false;
    $("#loading").textContent =
      `Complete evidence loaded for scenario ${id + 1}.`;
  } catch (e) {
    if (ticket !== sequence) return;
    $("#error").hidden = false;
    $("#loading").textContent =
      "Scenario unavailable. No score or export shown.";
  }
}
for (const id of ["family", "cv", "seed"])
  $("#" + id).onchange = () => open(currentMeta().id);
$("#retry").onclick = () => open(failed);
function render() {
  const d = details(row, current);
  const oracle = row.scores[row.arms.full];
  $("#case-note").textContent =
    `Scenario ${row.input.id + 1} · ${["varied links", "shared favorite", "two favored APs"][row.input.family]} · CV ${row.input.cv} · seed ${row.input.seed}`;
  $("#methods").innerHTML = Object.entries(names)
    .map(
      ([key, name]) =>
        `<button data-method="${key}" aria-pressed="${method === key}">${name}</button>`,
    )
    .join("");
  for (const b of $("#methods").querySelectorAll("button"))
    b.onclick = () => {
      history.push({ current, method });
      method = b.dataset.method;
      current = row.arms[method];
      render();
    };
  $("#score").textContent = fmt(d.score);
  $("#gap").textContent =
    `${fmt(Math.max(0, oracle - d.score))} below the full finite oracle · ${names[method] || "Manual assignment"}`;
  $("#bars").innerHTML = Object.entries(names)
    .map(
      ([k, n]) =>
        `<div class="bar-row">${n} <strong>${fmt(row.scores[row.arms[k]])}</strong><div><i style="width:${Math.max(0, Math.min(100, (100 * row.scores[row.arms[k]]) / oracle))}%"></i></div></div>`,
    )
    .join("");
  $("#budget").textContent =
    `Unique assignment scores: strongest one 1; strongest two 64; adaptive expansion ${row.expanded_unique_evaluations}; hash-ordered control ${row.expanded_unique_evaluations}; full oracle 729. Objective-table construction is shared and excluded from these counts. These counts are not measured runtime.`;
  const lines = d.assignment
    .map(
      (a, u) =>
        `<line x1="${70 + u * 100}" y1="205" x2="${130 + a * 200}" y2="58"/>`,
    )
    .join("");
  $("#topology").innerHTML =
    `<svg viewBox="0 0 650 265" role="img" aria-label="${d.assignment.map((a, u) => `User ${u + 1} to AP ${a + 1}`).join("; ")}">${lines}${[0, 1, 2].map((a) => `<rect x="${90 + a * 200}" y="25" width="80" height="52" rx="5"/><text x="${130 + a * 200}" y="57" text-anchor="middle" font-size="17">AP ${a + 1}</text>`).join("")}${d.assignment.map((a, u) => `<circle cx="${70 + u * 100}" cy="205" r="24"/><text x="${70 + u * 100}" y="211" text-anchor="middle" font-size="17">${u + 1}</text>`).join("")}<text x="325" y="252" text-anchor="middle" font-size="12">Users · edit the association below</text></svg>`;
  $("#moves").innerHTML = d.assignment
    .map(
      (a, u) =>
        `<label>User ${u + 1}<select data-user="${u}">${[0, 1, 2].map((x) => `<option value="${x}" ${x === a ? "selected" : ""}>AP ${x + 1}</option>`).join("")}</select></label>`,
    )
    .join("");
  for (const s of $("#moves").querySelectorAll("select"))
    s.onchange = () => {
      const u = Number(s.dataset.user);
      history.push({ current, method });
      const xs = assignment(current);
      xs[u] = Number(s.value);
      current = code(xs);
      method = "manual";
      render();
      $("#moves").querySelector(`[data-user="${u}"]`).focus();
    };
  $("#undo").disabled = history.length === 0;
  $("#ap-details").innerHTML = d.aps
    .map((a, i) => {
      const users = d.assignment.flatMap((x, u) => (x === i ? [u + 1] : []));
      return `<article><h3>AP ${i + 1}</h3><p>${users.length ? "Users " + users.join(", ") : "No assigned users"}</p><p>Cap per user: ${fmt(a.cap)} Mbps<br>Selected alpha: ${a.alpha.toFixed(2)}<br>Utility: ${fmt(a.score)}</p><p>Modeled lag tails &gt;20 / 50 / 100 ms:<br>${a.tails.map((x) => (100 * x).toFixed(3) + "%").join(" / ")}</p></article>`;
    })
    .join("");
  const low = Math.min(...row.scores),
    high = Math.max(...row.scores);
  $("#landscape").innerHTML = row.scores
    .map(
      (s, i) =>
        `<button data-assignment="${i}" aria-label="Assignment ${i + 1}, modeled utility ${fmt(s)}" aria-pressed="${current === i}" style="opacity:${0.2 + (0.8 * (s - low)) / (high - low || 1)}" title="Assignment ${i + 1}: ${fmt(s)}"></button>`,
    )
    .join("");
  for (const b of $("#landscape").querySelectorAll("button"))
    b.onclick = () => {
      history.push({ current, method });
      current = Number(b.dataset.assignment);
      method = "manual";
      render();
      $("#score").scrollIntoView({ block: "center", behavior: "instant" });
    };
  $("#steps").innerHTML = row.steps
    .map(
      (s, i) =>
        `<p>Round ${i + 1}: allow user ${s.user + 1} to use AP ${s.ap + 1}; best available modeled utility ${fmt(row.scores[s.best])}.</p>`,
    )
    .join("");
  $("#matrix").innerHTML =
    `<table><caption>Authored link rates · Mbps</caption><thead><tr><th scope="col">User</th>${[1, 2, 3].map((a) => `<th scope="col">AP ${a}</th>`).join("")}</tr></thead><tbody>${row.input.links.map((rates, u) => `<tr><th scope="row">${u + 1}</th>${rates.map((r) => `<td>${r.toFixed(2)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}
$("#undo").onclick = () => {
  if (!history.length) return;
  const prev = history.pop();
  current = prev.current;
  method = prev.method;
  render();
};
$("#export").onclick = () => {
  if (!row || $("#app").hidden) return;
  const blob = new Blob(
    [JSON.stringify(certificate(row, current, method), null, 2) + "\n"],
    { type: "application/json" },
  );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `roam-ledger-scenario-${row.input.id + 1}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  $("#notice").textContent =
    "Calculation downloaded with authored inputs and model scope.";
};
try {
  const r = await fetch("index.json");
  if (!r.ok) throw Error();
  index = await r.json();
  await open(0);
} catch (e) {
  $("#loading").textContent =
    "The saved grid could not be loaded. Reload the page to retry.";
}
