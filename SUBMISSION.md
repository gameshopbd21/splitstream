# Colosseum Eternal — Submission Draft

**Sprint window:** Dec 8, 2026 – Jan 5, 2027, 8:01 PM Asia/Dhaka
**Team:** PixelForge Studio (ShohaNur, solo)
**Status:** Functional prototype ready; GitHub repo + pitch/demo video to be added before final submission.

---

## Product name

**SplitStream**

## Tagline

Every creator gets paid. Automatically. Transparently.

## One-line description

SplitStream lets Solana creator teams design a revenue split, simulate a year of payouts including network fees, and export a portable config — before a single real lamport moves.

## Problem

Creator teams on Solana — indie game studios, music collaborations, DAOs — still divide revenue with spreadsheets, screenshots, and manual transfers from one person's wallet. That is slow, error-prone, and trust-heavy: contributors cannot verify what came in, what fees were paid, or whether their share was calculated correctly. Disputes over money break teams long before the product does.

## Solution

SplitStream turns the payout agreement into one shared, visual rule. A team enters its recipients, roles, and percentage shares; models monthly revenue, growth, and payout frequency; and instantly sees per-person payouts per transaction, per month, and per year — with Solana's low base fee (simulated at 5,000 lamports per payout) made explicit, proving that frequent, fair micro-payouts are economically viable on Solana in a way they are not on high-fee chains. The agreed split exports as clean JSON (basis-point shares) that a future on-chain program can execute exactly as previewed.

## How it works

1. **Agree the split** — add up to 8 recipients with roles and share sliders, or start from game-team, music-collab, or DAO presets; normalize to 100% in one click.
2. **Simulate the year** — set monthly SOL revenue, growth, and payout frequency; SplitStream projects twelve months with fees deducted, charts cumulative earnings per recipient, flags concentrated splits, and plays a live feed of simulated incoming sales being split instantly.
3. **Export the config** — copy or download `splitstream.json` with recipients, basis-point shares, assumptions, and projections.

## Why Solana

Near-zero fees change payout design: instead of monthly manual batches, every sale can be split at the moment it lands. SplitStream's fee model makes that advantage concrete and measurable for non-technical creators, and its export format is designed for an Anchor-based splitter program as the next step.

## Honest scope

This prototype is a **simulator and planning tool**. It does not connect a wallet, request signatures, hold funds, or send mainnet/devnet transactions. Wallet fields are display-only labels; SOL price and fees are editable assumptions, not live data. The on-chain splitter program, wallet integration, and automatic distribution are roadmap items, not current claims.

## Demo script (for pitch video, ~60–90 seconds)

1. Open SplitStream; show the game-team donut and yearly projection. (10s)
2. Drag a share slider; watch the donut, table, and chart update; normalize to 100%. (20s)
3. Change payout frequency from monthly to per-sale-batch; point at the tiny simulated fee share. (20s)
4. Press play on the live payment feed; incoming sales split across the team in real time. (20s)
5. Export `splitstream.json`; close on the tagline and honest-scope roadmap. (15s)

## Links (fill at submission)

- GitHub repo: _to be published_
- Live demo: _GitHub Pages URL after publish_
- Pitch/demo video: _to be recorded_
