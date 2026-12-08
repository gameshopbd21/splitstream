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

renderRecipients();
renderOutputs();
