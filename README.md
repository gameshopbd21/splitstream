# SplitStream — Solana Creator Payout Splitter

**Tagline:** Every creator gets paid. Automatically. Transparently.

SplitStream is a polished browser prototype by **PixelForge Studio** for the Colosseum Eternal sprint. It helps Solana creator teams — indie games, music collaborations, DAOs — design a revenue split, simulate twelve months of payouts, and export a portable JSON config before any real funds move.

## Run it

No build step, no dependencies, no external assets. Works offline and on GitHub Pages.

```bash
# Option A: just open the file
open index.html

# Option B: serve locally
python3 -m http.server 8000
# then visit http://localhost:8000
```

## What it does

- **Split studio** — add/remove up to 8 recipients with names, roles, display-only wallet labels, and share sliders; one-click normalize to 100%; live total validation.
- **Presets** — Indie game team, Music collab, DAO contributors.
- **Revenue model** — monthly SOL revenue, display-only SOL/USD price, monthly growth, payout frequency (monthly → per-sale-batch), and simulated network fees at 5,000 lamports per payout transaction.
- **12-month simulation** — year revenue/fees KPIs, fairness/concentration check, cumulative payout chart per recipient, and a full payout table (per payout / month / year / USD).
- **Live payment feed** — simulated incoming sales split instantly across the team, showing exactly how an on-chain splitter would route each payment.
- **Export** — copy or download `splitstream.json`: recipients with basis-point shares, assumptions, and projections, ready for a future Anchor program, multisig, or payout service to consume.
- **Money-flow theatre** — animated Sankey-style stream: revenue flows through glowing, width-proportional channels into each recipient, with moving payment particles.
- **Fairness & whale-risk score** — 0–100 score from concentration (HHI), effective recipient count, largest/smallest share, with plain-English explanations and warnings.
- **Payout calendar heatmap** — 12-month net-income heatmap showing growth, payout rhythm, and fee drag at a glance.
- **A/B Scenario Lab** — save Scenario A, tweak the split, and instantly see per-person gains/losses plus fairness and fee deltas.
- **Shareable split link** — the full config encodes into the URL hash; opening the link restores the exact split, no account or server needed.
- **Print pitch one-pager** — one click prints a clean judge/investor one-pager with projection, fairness score, table, and honest scope.

## Honest scope

SplitStream is a **front-end simulator and planning tool only**:

- No wallet connection and no signature requests.
- No mainnet (or devnet) transactions; no funds are held or moved.
- Wallet fields are display-only labels — never enter a seed phrase or private key.
- SOL price and fee figures are user-editable assumptions, not live market data.

Roadmap (not claimed as built): audited Anchor splitter program, wallet connection with read-only preview, scheduled/automatic distribution, and per-recipient vesting rules.

## Files

| File | Purpose |
|---|---|
| `index.html` | Page structure and copy |
| `style.css` | Dark glossy Solana-gradient UI, responsive |
| `app.js` | Split model, charts (inline SVG), simulation feed, JSON export |
| `SUBMISSION.md` | Colosseum Eternal submission text |

## Tech

Pure HTML/CSS/JavaScript. No frameworks, no CDNs, no external assets, no network calls.
