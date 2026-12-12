export function assignment(i) {
  let x = Array(6);
  for (let u = 5; u >= 0; u--) {
    x[u] = i % 3;
    i = Math.floor(i / 3);
  }
  return x;
}
export function code(xs) {
  return xs.reduce((n, a) => 3 * n + a, 0);
}
export function apMasks(xs) {
  return [0, 1, 2].map((a) =>
    xs.reduce((m, x, u) => m + (x === a ? 2 ** u : 0), 0),
  );
}
export function details(row, id) {
  const xs = assignment(id);
  const masks = apMasks(xs);
  return {
    assignment: xs,
    masks,
    aps: masks.map((m, a) => row.ap_subset_scores[a][m]),
    score: masks.reduce((s, m, a) => s + row.ap_subset_scores[a][m].score, 0),
  };
}
export function certificate(row, id, method) {
  return {
    application: "Roam Ledger",
    scope: "Authored finite Gaussian model; not measured wireless performance",
    input: row.input,
    method,
    assignment_id: id,
    ...details(row, id),
    oracle_score: row.scores[row.arms.full],
    unique_adaptive_evaluations: row.expanded_unique_evaluations,
    registered_expansion_steps: row.steps,
    paper: "https://www.usenix.org/conference/atc25/presentation/xu",
  };
}
