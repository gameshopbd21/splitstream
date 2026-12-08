"use strict";
/* SplitStream — simulator only. No wallet connection, signing, or network calls. */

const COLORS = ["#14f195", "#00c2ff", "#9945ff", "#ffb454", "#ff6b81", "#f9f871", "#4dd0e1", "#ba68c8"];
const LAMPORTS_PER_SOL = 1e9;
const FEE_LAMPORTS_PER_TX = 5000; // Solana base fee assumption, editable in model only

const PRESETS = {
  game: [
    { name: "Lead Developer", role: "Engineering", wallet: "DevWallet…7xK2", pct: 40 },
    { name: "Game Artist", role: "Art & Animation", wallet: "ArtWallet…9pQ4", pct: 25 },
    { name: "Sound Designer", role: "Audio", wallet: "SndWallet…3mN8", pct: 15 },
    { name: "Community Lead", role: "Growth", wallet: "ComWallet…5tR1", pct: 10 },
    { name: "Studio Treasury", role: "Runway", wallet: "Treasury…8wZ6", pct: 10 }
  ],
  music: [
    { name: "Lead Artist", role: "Vocals & Writing", wallet: "Artist…2aB9", pct: 50 },
    { name: "Producer", role: "Production", wallet: "Producer…6cD3", pct: 30 },
    { name: "Mix Engineer", role: "Mix & Master", wallet: "Mixer…4eF7", pct: 10 },
    { name: "Cover Artist", role: "Visuals", wallet: "Visual…1gH5", pct: 10 }
  ],
  dao: [
    { name: "Core Contributors", role: "Product", wallet: "Core…7jK2", pct: 45 },
    { name: "Grants Pool", role: "Ecosystem", wallet: "Grants…9mN4", pct: 25 },
    { name: "Moderators", role: "Community", wallet: "Mods…3pQ8", pct: 15 },
    { name: "Treasury Reserve", role: "Reserve", wallet: "Reserve…5rS1", pct: 15 }
  ]
};

let recipients = structuredClone(PRESETS.game);
let feedTimer = null;
let feedCount = 0;
let seed = 42;

const $ = (id) => document.getElementById(id);
const fmtSol = (v, d = 2) => `${Number(v || 0).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d })} SOL`;
const fmtUsd = (v) => `$${Number(v || 0).toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function rand() { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }

function inputs() {
  return {
    monthlySol: Math.max(0, parseFloat($("monthlySol").value) || 0),
    solPrice: Math.max(0, parseFloat($("solPrice").value) || 0),
    growth: parseFloat($("growth").value) || 0,
    payoutsPerMonth: parseInt($("payoutsPerMonth").value, 10) || 1,
    includeFees: $("includeFees").checked
  };
}

function model() {
  const cfg = inputs();
  const totalPct = recipients.reduce((a, r) => a + (parseFloat(r.pct) || 0), 0);
  const months = [];
  let revenue = cfg.monthlySol;
  for (let m = 0; m < 12; m++) {
    const feesSol = cfg.includeFees ? (cfg.payoutsPerMonth * FEE_LAMPORTS_PER_TX) / LAMPORTS_PER_SOL : 0;
    months.push({ revenue, feesSol, net: Math.max(0, revenue - feesSol) });
    revenue *= 1 + cfg.growth / 100;
  }
  const yearRevenue = months.reduce((a, m) => a + m.revenue, 0);
  const yearFees = months.reduce((a, m) => a + m.feesSol, 0);
  const yearNet = months.reduce((a, m) => a + m.net, 0);
  const rows = recipients.map((r, i) => {
    const share = totalPct > 0 ? (parseFloat(r.pct) || 0) / totalPct : 0;
    return { ...r, color: COLORS[i % COLORS.length], share, year: yearNet * share,
      month: months[0].net * share, perPayout: (months[0].net / cfg.payoutsPerMonth) * share };
  });
  return { cfg, totalPct, months, yearRevenue, yearFees, yearNet, rows };
}

function donutSVG(rows, size = 190) {
  const r = 74, c = 2 * Math.PI * r; let offset = 0;
  const arcs = rows.filter((x) => x.share > 0).map((x) => {
    const len = x.share * c;
    const s = `<circle cx="95" cy="95" r="${r}" fill="none" stroke="${x.color}" stroke-width="26"
      stroke-dasharray="${Math.max(0, len - 3)} ${c - len + 3}" stroke-dashoffset="${-offset}"
      transform="rotate(-90 95 95)" stroke-linecap="round"><title>${esc(x.name)} ${(x.share * 100).toFixed(1)}%</title></circle>`;
    offset += len; return s;
  }).join("");
  return `<svg width="${size}" height="${size}" viewBox="0 0 190 190" role="img" aria-label="Split donut chart">
    <circle cx="95" cy="95" r="${r}" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="26"/>${arcs}
    <text x="95" y="90" text-anchor="middle" fill="#f4f6ff" font-size="21" font-weight="800">${rows.length}</text>
    <text x="95" y="112" text-anchor="middle" fill="#a7add0" font-size="12">recipients</text></svg>`;
}

function chartSVG(m) {
  const W = 720, H = 300, pad = { l: 54, r: 16, t: 16, b: 36 };
  const maxY = Math.max(1, ...m.rows.map((r) => r.year));
  const x = (i) => pad.l + (i / 11) * (W - pad.l - pad.r);
  const y = (v) => H - pad.b - (v / maxY) * (H - pad.t - pad.b);
  const grid = [0, .25, .5, .75, 1].map((f) => {
    const v = maxY * f, yy = y(v);
    return `<line x1="${pad.l}" x2="${W - pad.r}" y1="${yy}" y2="${yy}" stroke="rgba(255,255,255,.09)"/>
      <text x="${pad.l - 8}" y="${yy + 4}" text-anchor="end" fill="#a7add0" font-size="11">${Math.round(v)}</text>`;
  }).join("");
  const lines = m.rows.map((row) => {
    let cum = 0;
    const pts = m.months.map((mo, i) => { cum += mo.net * row.share; return `${x(i)},${y(cum)}`; }).join(" ");
    return `<polyline points="${pts}" fill="none" stroke="${row.color}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
      <title>${esc(row.name)}: ${fmtSol(row.year)} / year</title></polyline>`;
  }).join("");
  const labels = m.months.map((_, i) => i % 2 === 0
    ? `<text x="${x(i)}" y="${H - 12}" text-anchor="middle" fill="#a7add0" font-size="11">M${i + 1}</text>` : "").join("");
  return `<svg viewBox="0 0 ${W} ${H}">${grid}${lines}${labels}
    <text x="${pad.l}" y="12" fill="#a7add0" font-size="11">Cumulative SOL</text></svg>`;
}

function renderRecipients() {
  $("recipients").innerHTML = recipients.map((r, i) => `
    <div class="recipient">
      <span class="bar" style="background:${COLORS[i % COLORS.length]}"></span>
      <label>Name<input data-i="${i}" data-k="name" value="${esc(r.name)}" maxlength="40"></label>
      <label class="role-field">Role<input data-i="${i}" data-k="role" value="${esc(r.role)}" maxlength="40"></label>
      <label class="share-field">Share
        <span style="display:flex;gap:10px;align-items:center">
          <input type="range" min="0" max="100" step="1" data-i="${i}" data-k="pct" value="${r.pct}" aria-label="Share percent">
          <span class="pct"><input type="number" min="0" max="100" step="0.5" data-i="${i}" data-k="pct" value="${r.pct}" style="width:72px">%</span>
        </span>
      </label>
      <label>Wallet label<input data-i="${i}" data-k="wallet" value="${esc(r.wallet)}" maxlength="48"></label>
      <button class="remove" type="button" data-remove="${i}" aria-label="Remove ${esc(r.name)}" ${recipients.length <= 1 ? "disabled" : ""}>×</button>
    </div>`).join("");
  document.querySelectorAll("#recipients input").forEach((el) => {
    el.addEventListener("input", () => {
      const i = +el.dataset.i, k = el.dataset.k;
      recipients[i][k] = k === "pct" ? Math.min(100, Math.max(0, parseFloat(el.value) || 0)) : el.value;
      if (k === "pct") document.querySelectorAll(`#recipients input[data-i="${i}"][data-k="pct"]`)
        .forEach((o) => { if (o !== el) o.value = el.value; });
      renderOutputs();
    });
  });
  document.querySelectorAll("[data-remove]").forEach((b) => b.addEventListener("click", () => {
    recipients.splice(+b.dataset.remove, 1); renderRecipients(); renderOutputs();
  }));
}

function configJSON(m) {
  return {
    product: "SplitStream", version: "0.1.0-prototype", network: "solana",
    mode: "simulator-only",
    warning: "Planning config only. No wallet connection, signing, or on-chain execution is performed by this prototype.",
    assumptions: {
      monthlyRevenueSol: m.cfg.monthlySol, solPriceUsdDisplayOnly: m.cfg.solPrice,
      monthlyGrowthPct: m.cfg.growth, payoutsPerMonth: m.cfg.payoutsPerMonth,
      simulatedFeeLamportsPerPayoutTx: m.cfg.includeFees ? FEE_LAMPORTS_PER_TX : 0
    },
    recipients: m.rows.map((r) => ({
      name: r.name, role: r.role, walletLabel: r.wallet,
      shareBps: Math.round(r.share * 10000), sharePct: +(r.share * 100).toFixed(2)
    })),
    projection: {
      yearRevenueSol: +m.yearRevenue.toFixed(4), yearFeesSol: +m.yearFees.toFixed(6),
      yearNetSol: +m.yearNet.toFixed(4)
    }
  };
}

function renderOutputs() {
  const m = model();
  const ok = Math.abs(m.totalPct - 100) < 0.01;
  const pill = $("totalPill");
  pill.textContent = ok ? "✓ Total 100%" : `Total ${m.totalPct.toFixed(1)}% — ${m.totalPct < 100 ? "add" : "remove"} ${Math.abs(100 - m.totalPct).toFixed(1)}%`;
  pill.className = `total-pill ${ok ? "ok" : "bad"}`;

  $("heroDonut").innerHTML = donutSVG(m.rows);
  $("heroLegend").innerHTML = m.rows.map((r) =>
    `<div class="legend-item"><span class="swatch" style="background:${r.color}"></span>${esc(r.name)}<b>${(r.share * 100).toFixed(0)}%</b></div>`).join("");
  $("heroYear").textContent = `${fmtSol(m.yearNet, 0)} · ${fmtUsd(m.yearNet * m.cfg.solPrice)}`;

  const feePerMonth = m.months[0].feesSol;
  $("feeBox").innerHTML = m.cfg.includeFees
    ? `Simulated fees: <strong>${fmtSol(feePerMonth, 5)} / month</strong><br>${m.cfg.payoutsPerMonth} payout tx × 5,000 lamports. On Solana, frequent small payouts stay cheap — the model proves it instead of assuming it.`
    : `Fees are excluded. Turn them on to see the true net split.`;

  $("kpiYearSol").textContent = fmtSol(m.yearRevenue, 0);
  $("kpiYearUsd").textContent = `≈ ${fmtUsd(m.yearRevenue * m.cfg.solPrice)} at your display price`;
  $("kpiFees").textContent = fmtSol(m.yearFees, 4);
  $("kpiFeeShare").textContent = m.yearRevenue ? `${(m.yearFees / m.yearRevenue * 100).toFixed(3)}% of revenue` : "—";
  $("kpiCount").textContent = String(m.rows.length);
  const largest = [...m.rows].sort((a, b) => b.share - a.share)[0];
  $("kpiLargest").textContent = largest ? `Largest: ${largest.name} ${(largest.share * 100).toFixed(0)}%` : "—";
  const shares = m.rows.map((r) => r.share);
  const spread = shares.length ? Math.max(...shares) - Math.min(...shares) : 0;
  $("kpiFair").textContent = ok ? (spread <= .25 ? "Balanced" : spread <= .5 ? "Weighted" : "Concentrated") : "Fix total";
  $("kpiFairNote").textContent = ok ? `Largest–smallest spread ${(spread * 100).toFixed(0)} pts` : "Shares must total 100% to export cleanly";

  $("chart").innerHTML = chartSVG(m);
  $("chartLegend").innerHTML = m.rows.map((r) =>
    `<span class="legend-item"><span class="swatch" style="background:${r.color}"></span>${esc(r.name)}</span>`).join("");

  $("payoutBody").innerHTML = m.rows.map((r) => `<tr>
    <td><span class="swatch" style="background:${r.color};display:inline-block;margin-right:8px"></span><strong>${esc(r.name)}</strong><br><small class="muted">${esc(r.wallet)}</small></td>
    <td>${esc(r.role)}</td><td class="num">${(r.share * 100).toFixed(1)}%</td>
    <td class="num">${fmtSol(r.perPayout, 3)}</td><td class="num">${fmtSol(r.month)}</td>
    <td class="num"><strong>${fmtSol(r.year)}</strong></td><td class="num">${fmtUsd(r.year * m.cfg.solPrice)}</td></tr>`).join("");

  $("jsonOut").textContent = JSON.stringify(configJSON(m), null, 2);
  renderExtras(m);
}

function addFeedItem() {
  const m = model();
  const sources = ["Game sale", "NFT mint royalty", "Song stream payout", "Merch order", "Subscription renewal", "Tournament entry"];
  const amount = +(0.4 + rand() * 7.6).toFixed(3);
  const source = sources[Math.floor(rand() * sources.length)];
  feedCount++;
  const parts = m.rows.filter((r) => r.share > 0)
    .map((r) => `${esc(r.name)} ${fmtSol(amount * r.share, 3)}`).join(" · ");
  const li = document.createElement("li");
  li.innerHTML = `<div class="feed-head"><span>+ ${fmtSol(amount, 3)}</span><time>#${feedCount}</time></div>
    <small>${source} → split instantly<br>${parts}</small>`;
  const feed = $("feed");
  feed.prepend(li);
  while (feed.children.length > 8) feed.lastChild.remove();
  $("feedEmpty").style.display = "none";
}

function togglePlay() {
  const btn = $("playBtn");
  if (feedTimer) {
    clearInterval(feedTimer); feedTimer = null;
    btn.textContent = "▶ Play incoming payments"; $("heroPlay").textContent = "▶ Run live simulation";
  } else {
    addFeedItem();
    feedTimer = setInterval(addFeedItem, 1400);
    btn.textContent = "⏸ Pause simulation"; $("heroPlay").textContent = "⏸ Pause simulation";
  }
}

document.querySelectorAll("[data-preset]").forEach((b) => b.addEventListener("click", () => {
  document.querySelectorAll("[data-preset]").forEach((x) => x.classList.toggle("active", x === b));
  recipients = structuredClone(PRESETS[b.dataset.preset]);
  renderRecipients(); renderOutputs();
}));
$("addRecipient").addEventListener("click", () => {
  if (recipients.length >= 8) return;
  recipients.push({ name: `Recipient ${recipients.length + 1}`, role: "Contributor", wallet: "Wallet…new", pct: 0 });
  renderRecipients(); renderOutputs();
});
$("normalize").addEventListener("click", () => {
  const total = recipients.reduce((a, r) => a + (parseFloat(r.pct) || 0), 0);
  if (!total) { recipients.forEach((r) => { r.pct = +(100 / recipients.length).toFixed(1); }); }
  else recipients.forEach((r) => { r.pct = +(((parseFloat(r.pct) || 0) / total) * 100).toFixed(1); });
  const drift = +(100 - recipients.reduce((a, r) => a + r.pct, 0)).toFixed(1);
  recipients[0].pct = +(recipients[0].pct + drift).toFixed(1);
  renderRecipients(); renderOutputs();
});
["monthlySol", "solPrice", "growth", "payoutsPerMonth", "includeFees"]
  .forEach((id) => $(id).addEventListener("input", renderOutputs));
$("playBtn").addEventListener("click", togglePlay);
$("heroPlay").addEventListener("click", () => { document.getElementById("simulate").scrollIntoView({ behavior: "smooth" }); if (!feedTimer) togglePlay(); });
$("resetFeed").addEventListener("click", () => {
  if (feedTimer) togglePlay();
  feedCount = 0; seed = 42; $("feed").innerHTML = ""; $("feedEmpty").style.display = "";
});
$("copyJson").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText($("jsonOut").textContent); $("copyStatus").textContent = "✓ JSON copied to clipboard."; }
  catch { $("copyStatus").textContent = "Clipboard unavailable here — select the JSON text and copy manually."; }
});
$("downloadJson").addEventListener("click", () => {
  const blob = new Blob([$("jsonOut").textContent], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "splitstream.json"; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});


/* --- Winning upgrade: flow theatre, fairness score, heatmap, A/B, share link, one-pager --- */
let scenarioA = null;

function fairness(m) {
  const shares = m.rows.map((r) => r.share).filter((x) => x > 0);
  const n = Math.max(1, shares.length);
  const hhi = shares.reduce((a, x) => a + x * x, 0);
  const equalHhi = 1 / n;
  let score = n === 1 ? 18 : Math.round(100 * (1 - (hhi - equalHhi) / Math.max(.0001, 1 - equalHhi)));
  const largest = shares.length ? Math.max(...shares) : 0;
  const smallest = shares.length ? Math.min(...shares) : 0;
  if (largest > .6) score -= 12; else if (largest > .5) score -= 6;
  if (smallest > 0 && smallest < .03 && n > 2) score -= 5;
  score = Math.max(0, Math.min(100, score));
  const label = score >= 80 ? "Team-balanced" : score >= 60 ? "Healthy weighting" : score >= 40 ? "Concentrated" : "Whale-risk";
  const cls = score >= 60 ? "risk-good" : score >= 40 ? "risk-mid" : "risk-bad";
  return { score, label, cls, hhi, effective: hhi ? 1 / hhi : 0, largest, smallest };
}

function flowSVG(m) {
  const W = 920, rowH = 64, H = Math.max(300, m.rows.length * rowH + 56);
  const srcX = 150, srcY = H / 2, dstX = 650;
  const paths = m.rows.map((r, i) => {
    const y = 48 + i * rowH;
    const wdt = Math.max(2, r.share * 34);
    const d = `M ${srcX + 92} ${srcY} C 390 ${srcY}, 470 ${y}, ${dstX} ${y}`;
    return `<path id="flowPath${i}" d="${d}" fill="none" stroke="${r.color}" stroke-width="${wdt}" stroke-opacity=".52" stroke-linecap="round" class="flow-line"><title>${esc(r.name)} ${(r.share*100).toFixed(1)}%</title></path>
      <circle r="5" fill="${r.color}"><animateMotion dur="${(2.6 - Math.min(1.4, r.share * 2)).toFixed(2)}s" repeatCount="indefinite" path="${d}"/></circle>
      <g class="flow-node"><rect x="${dstX}" y="${y - 25}" width="230" height="50" rx="14" fill="rgba(255,255,255,.06)" stroke="${r.color}"/>
      <text x="${dstX + 14}" y="${y - 3}" fill="#f4f6ff" font-size="14" font-weight="800">${esc(r.name)}</text>
      <text x="${dstX + 14}" y="${y + 16}" fill="#a7add0" font-size="12">${(r.share*100).toFixed(1)}% · ${fmtSol(r.year, 1)} / year</text></g>`;
  }).join("");
  return `<svg viewBox="0 0 ${W} ${H}" aria-label="Revenue flowing to recipients">
    <defs><linearGradient id="srcGrad" x1="0" x2="1"><stop offset="0" stop-color="#14f195"/><stop offset=".55" stop-color="#00c2ff"/><stop offset="1" stop-color="#9945ff"/></linearGradient></defs>
    ${paths}
    <g class="flow-node"><rect x="34" y="${srcY - 58}" width="208" height="116" rx="22" fill="url(#srcGrad)"/>
    <text x="138" y="${srcY - 22}" text-anchor="middle" fill="#07130d" font-size="15" font-weight="950">REVENUE IN</text>
    <text x="138" y="${srcY + 8}" text-anchor="middle" fill="#07130d" font-size="24" font-weight="950">${fmtSol(m.months[0].revenue, 0)}/mo</text>
    <text x="138" y="${srcY + 34}" text-anchor="middle" fill="#07130d" font-size="12" font-weight="800">split at the source</text></g></svg>`;
}

function renderExtras(m) {
  const f = fairness(m);
  $("flowViz").innerHTML = flowSVG(m);
  const circ = 2 * Math.PI * 52;
  $("fairScore").innerHTML = `<div class="score-wrap">
    <svg class="score-ring" viewBox="0 0 128 128"><circle cx="64" cy="64" r="52" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="13"/>
    <circle cx="64" cy="64" r="52" fill="none" stroke="${f.score>=60?'#14f195':f.score>=40?'#ffb454':'#ff6b81'}" stroke-width="13" stroke-linecap="round"
      stroke-dasharray="${circ*f.score/100} ${circ}" transform="rotate(-90 64 64)"/></svg>
    <div><div class="score-big ${f.cls}">${f.score}<small style="font-size:18px">/100</small></div>
    <div class="score-label ${f.cls}">${f.label}</div><div class="hint">Effective recipients: ${f.effective.toFixed(1)} of ${m.rows.length}</div></div></div>`;
  $("fairExplain").innerHTML = `<ul>
    <li>Largest share is <b>${(f.largest*100).toFixed(0)}%</b>${f.largest>.5?' — one wallet controls the majority; consider a treasury cap or vesting.':' — no single recipient controls the split.'}</li>
    <li>Smallest share is <b>${(f.smallest*100).toFixed(1)}%</b>${f.smallest<.03?' — tiny shares can feel symbolic; check the role is valued.':' — every recipient has a meaningful stake.'}</li>
    <li>Concentration index (HHI) <b>${f.hhi.toFixed(3)}</b>; lower means power and income are spread wider.</li></ul>`;

  const maxNet = Math.max(1, ...m.months.map((x) => x.net));
  const dots = "●".repeat(Math.min(12, Math.max(1, Math.round(Math.log2(m.cfg.payoutsPerMonth + 1) * 2))));
  $("heatmap").innerHTML = m.months.map((mo, i) => `<div class="heat-cell" style="--a:${(.06 + .34 * mo.net / maxNet).toFixed(2)}" title="Month ${i+1}: ${fmtSol(mo.net)} net">
    <b>Month ${i+1}</b><span>${fmtSol(mo.net, 1)} net<br>${fmtUsd(mo.net*m.cfg.solPrice)}</span><div class="heat-dots">${dots}</div></div>`).join("");
  $("heatmapNote").textContent = `${m.cfg.payoutsPerMonth} payout(s)/month · simulated fees ${fmtSol(m.yearFees,4)}/year (${m.yearRevenue?(m.yearFees/m.yearRevenue*100).toFixed(3):0}% of revenue).`;

  renderCompare(m, f);
  $("onePager").innerHTML = `<p class="eyebrow">SplitStream · PixelForge Studio</p><h2>Every creator gets paid. Automatically. Transparently.</h2>
    <p><b>Problem:</b> creator teams split Solana revenue with spreadsheets and manual transfers. <b>Solution:</b> design the split, simulate a year with fees, compare scenarios, share the config by link, and export basis-point JSON for a future on-chain splitter.</p>
    <p><b>Projection:</b> ${fmtSol(m.yearNet,1)} net/year (${fmtUsd(m.yearNet*m.cfg.solPrice)} display) · Fairness ${f.score}/100 (${f.label}) · Fees ${fmtSol(m.yearFees,4)}/year.</p>
    <table><thead><tr><th>Recipient</th><th>Role</th><th>Share</th><th>Per year</th></tr></thead><tbody>
    ${m.rows.map((r)=>`<tr><td>${esc(r.name)}</td><td>${esc(r.role)}</td><td>${(r.share*100).toFixed(1)}%</td><td>${fmtSol(r.year,1)}</td></tr>`).join("")}</tbody></table>
    <p><b>Honest scope:</b> simulator/planning prototype only — no wallet connection, signing, custody, or mainnet transactions.</p>`;
}

function snapshot(m) {
  return { rows: m.rows.map((r) => ({ name: r.name, share: r.share, year: r.year })),
    yearNet: m.yearNet, yearFees: m.yearFees, fair: fairness(m).score };
}
function delta(v, suffix="") {
  const cls = Math.abs(v) < .005 ? "delta-flat" : v > 0 ? "delta-up" : "delta-down";
  const sign = v > 0 ? "+" : "";
  return `<span class="${cls}">${sign}${v.toFixed(2)}${suffix}</span>`;
}
function renderCompare(m, f) {
  if (!scenarioA) return;
  const names = [...new Set([...scenarioA.rows.map((r)=>r.name), ...m.rows.map((r)=>r.name)])];
  const aBy = Object.fromEntries(scenarioA.rows.map((r)=>[r.name,r]));
  const bBy = Object.fromEntries(m.rows.map((r)=>[r.name,r]));
  $("compareOut").innerHTML = `<div class="compare-grid">
    <article><span>Year net B vs A</span><strong>${delta(m.yearNet-scenarioA.yearNet," SOL")}</strong><small class="muted">A ${fmtSol(scenarioA.yearNet,1)} → B ${fmtSol(m.yearNet,1)}</small></article>
    <article><span>Fairness B vs A</span><strong>${delta(f.score-scenarioA.fair," pts")}</strong><small class="muted">A ${scenarioA.fair}/100 → B ${f.score}/100</small></article>
    <article><span>Fees B vs A</span><strong>${delta(m.yearFees-scenarioA.yearFees," SOL")}</strong><small class="muted">Lower is better</small></article></div>
    <div class="table-scroll"><table><thead><tr><th>Recipient</th><th>A share</th><th>B share</th><th>A / year</th><th>B / year</th><th>Change</th></tr></thead><tbody>
    ${names.map((name)=>{const a=aBy[name]||{share:0,year:0},b=bBy[name]||{share:0,year:0};
      return `<tr><td><strong>${esc(name)}</strong></td><td class="num">${(a.share*100).toFixed(1)}%</td><td class="num">${(b.share*100).toFixed(1)}%</td><td class="num">${fmtSol(a.year,1)}</td><td class="num">${fmtSol(b.year,1)}</td><td class="num">${delta(b.year-a.year," SOL")}</td></tr>`;}).join("")}
    </tbody></table></div>`;
}

function shareHash() {
  const data = { r: recipients, c: inputs() };
  return "#s=" + btoa(unescape(encodeURIComponent(JSON.stringify(data))));
}
async function copyShareLink() {
  const url = location.origin === "null" || location.protocol === "file:"
    ? location.href.split("#")[0] + shareHash() : location.origin + location.pathname + shareHash();
  history.replaceState(null, "", shareHash());
  try { await navigator.clipboard.writeText(url); $("copyStatus").textContent = "✓ Shareable split link copied — opening it restores this exact split."; }
  catch { $("copyStatus").textContent = "Share link is in the address bar — copy it manually."; }
  document.getElementById("export").scrollIntoView({ behavior: "smooth" });
}
function loadFromHash() {
  if (!location.hash.startsWith("#s=")) return;
  try {
    const data = JSON.parse(decodeURIComponent(escape(atob(location.hash.slice(3)))));
    if (Array.isArray(data.r) && data.r.length) recipients = data.r.slice(0, 8);
    if (data.c) {
      $("monthlySol").value = data.c.monthlySol ?? 120;
      $("solPrice").value = data.c.solPrice ?? 180;
      $("growth").value = data.c.growth ?? 4;
      $("payoutsPerMonth").value = String(data.c.payoutsPerMonth ?? 4);
      $("includeFees").checked = data.c.includeFees !== false;
    }
  } catch { /* invalid share hash: keep preset */ }
}

$("saveScenarioA").addEventListener("click", () => { scenarioA = snapshot(model()); renderOutputs(); });
$("clearScenarioA").addEventListener("click", () => {
  scenarioA = null;
  $("compareOut").innerHTML = `<p class="hint">No Scenario A saved yet. Press “Save current as Scenario A”, then tweak the split.</p>`;
});
$("copyShare").addEventListener("click", copyShareLink);
$("copyShareTop").addEventListener("click", copyShareLink);
$("printPager").addEventListener("click", () => window.print());

loadFromHash();
renderRecipients();
renderOutputs();
