# MoneyBot Asset Auction — Design Notes

## Product direction

Replace the current turn-based “buy one card, advance one month” prototype with a live, six-lot auction game. The fantasy is not shopping from a static menu; it is staying disciplined while three bidders pressure the price upward.

**One-line pitch:** Inspect fictional cashflow assets, bid under pressure, and build the strongest three-minute portfolio without overpaying or draining your reserve.

**Primary lesson:** A good asset can become a bad deal at the wrong price. Winning the auction is not the same as winning the game.

**Scope:** One responsive HTML page, one CSS file, one JS file, DOM rendering, Web Audio oscillator SFX, optional `navigator.vibrate`, localStorage best score. No framework, backend, canvas, account, real market data, or asset upgrades.

All values are fictional and simplified. Educational content only; not investment advice.

---

## The three-minute run

A run contains **six lots** and lasts about **175 seconds** after Start.

| Phase | Duration | What happens |
|---|---:|---|
| Opening | 8s | MoneyBot gives the rule: inspect, set a ceiling, do not chase. Lot 1 preview is already visible. |
| Lot preview | 8s × 6 | Basic numbers are visible. Player opens up to two inspection cards and may set a bid ceiling. |
| Live auction | 14s × 6 | Opponents bid in real time. Player taps Bid or Hold. Timer accelerates in the final five seconds. |
| Settlement | 3s × 6 | Winner, price, cashflow at sale price, and “value / fair / overpay” verdict appear. |
| Final mark | 17s | Portfolio survives one deterministic stress event; final rank and lesson appear. |

Total: `8 + (8 + 14 + 3) × 6 + 17 = 175 seconds`.

Do not pause the auction to show tutorials. Lot 1 is a forgiving guided lot: the first inspection target pulses, and the player’s first legal bid pauses the timer for 600ms only to sell the impact.

### Repeated core loop

1. **Read the headline:** asset type, monthly net operating income, opening bid, and risk band.
2. **Inspect:** reveal two of three hidden facts before bidding begins.
3. **Set a ceiling:** use the one-tap suggested ceiling or adjust it with minus/plus.
4. **Bid or hold:** respond to opponents while watching price, yield, cash, and reserve floor.
5. **Learn immediately:** settlement labels the purchase by price quality, not by whether the player won.

The most valuable player action is often **not bidding**.

---

## Round pacing and auction rules

### Preview phase (8 seconds)

The lot card shows:

- asset name and type;
- monthly base NOI;
- opening bid;
- visible risk band (`LOW`, `MEDIUM`, `HIGH`);
- opening yield (`annual NOI / opening bid`);
- three inspection buttons: **Income**, **Costs**, **Risk**.

The player receives **two inspection credits per lot**. Each button reveals a compact fact instantly; the third remains unknown. Credits do not carry over. This creates a readable information tradeoff without an inventory system.

A “MoneyBot ceiling” is calculated from currently known information. It is a convenience, not an oracle: unknown facts use conservative assumptions. The player may set a personal ceiling from 80%–120% of that number in one bid-increment steps.

### Live auction (14 seconds)

- Opening bid begins with the auction house; no bidder owns the lot yet.
- Bid increment is `max($100, roundTo100(openingBid × 0.04))`.
- The main button reads **Bid $X** and always shows the next exact price.
- A successful player bid becomes current immediately and disables the button for 450ms.
- Opponents schedule bids with visible 0.5–1.2 second “thinking” tells; never bid simultaneously.
- A bid in the last 1.8 seconds resets the clock to 1.8 seconds, at most twice per lot. This prevents a cheap last-frame win without creating endless auctions.
- At five seconds, the auctioneer cadence and timer change from green to gold; at two seconds, gold to restrained red.
- **Hold** toggles “I’m out.” It is reversible until two seconds remain. If the player’s next bid exceeds their ceiling, the Bid button becomes gold and reads **Bid above ceiling**; it is not disabled.
- Bids that would leave less than the hard reserve floor are disabled with the exact message: “Protect $1,500 reserve.”

### Settlement (3 seconds)

Show one concise verdict:

- **Value buy:** paid at or below 92% of full-information fair value.
- **Fair buy:** paid 93%–108%.
- **Overpaid:** paid above 108%.
- **Disciplined pass:** player did not win and final price exceeded fair value.
- **Missed value:** player passed and final price stayed below 92%.

Settlement must show `Price`, `Net cashflow/mo`, and `Yield`. Do not hide a bad outcome behind score confetti.

---

## Financial model

### Starting position

- Cash: **$18,000**
- Hard reserve floor: **$1,500** (cannot be spent)
- Recommended reserve: **$4,000**
- Assets owned: none
- Inspection credits: reset to two each lot

The larger starting cash lets the player win two or three lots, while the hard floor prevents an unrecoverable early mistake.

### Lot fields

Each lot is a plain object:

```js
{
  id, name, type,
  openingBid,
  baseNoiMonthly,
  operatingCostMonthly,
  riskBand,
  downsideChance,
  downsideMonthly,
  upsideChance,
  upsideMonthly,
  liquidity,          // 0.80–1.00
  concentrationTag,   // property, market, business, fixed-income
  facts: { income, costs, risk }
}
```

**Normalized monthly cashflow:**

```text
normalizedCashflow = baseNoiMonthly - operatingCostMonthly
expectedMonthlyCashflow = normalizedCashflow
  - downsideChance × downsideMonthly
  + upsideChance × upsideMonthly
```

**Full-information fair value:**

```text
annualExpectedCashflow = expectedMonthlyCashflow × 12
requiredYield = 0.075 + riskPremium + illiquidityPremium
fairValue = roundTo100(annualExpectedCashflow / requiredYield)
```

Risk premiums: low `0.010`, medium `0.035`, high `0.070`.
Illiquidity premium: `(1 - liquidity) × 0.08`.

These are deliberately simplified game assumptions, not valuation advice. Display the player-facing output, not the formula during play.

### Suggested ceiling with incomplete inspection

Known facts use actual values. Unknown costs assume the worse of the lot value or the type median. Unknown downside probability receives a +2.5 percentage-point required-yield penalty. Unknown income receives 90% of listed base NOI. This makes inspection useful without guaranteeing certainty.

```text
suggestedCeiling = min(availableCash, estimatedFairValue × 0.96)
availableCash = cash - hardReserveFloor
```

### Yield at current bid

```text
currentYield = annualExpectedCashflow / currentBid
```

During the auction, the yield chip updates on every bid. It is green above required yield, gold within one percentage point, red below required yield. Color is paired with `VALUE`, `FAIR`, or `THIN` text.

### Portfolio cashflow and concentration

Purchased assets produce expected monthly cashflow at their actual lot economics; purchase price affects yield, not raw cashflow.

```text
portfolioCashflow = sum(asset.expectedMonthlyCashflow)
reserveRatio = min(cash / recommendedReserve, 1)
largestTagShare = max(cashflow by concentrationTag) / portfolioCashflow
concentrationPenalty = max(0, largestTagShare - 0.60) × 2200
```

Cash is intentionally worth something. Spending every available dollar is not optimal.

---

## Six-lot deck and run generation

Use a curated pool of 12 lots: three low-risk, five medium-risk, four high-risk. A run draws six with:

- at least one low-risk lot in positions 1–2;
- at least one high-risk lot in positions 4–6;
- no more than two lots with the same concentration tag;
- opening bids totaling roughly 2.2–2.8× starting spendable cash;
- deterministic seeded shuffle per run, so final scoring and opponent behavior can be reproduced.

Example types, expressed with custom SVG/CSS icons rather than emoji:

| Lot | Tag | Typical opening | Expected cashflow | Role |
|---|---|---:|---:|---|
| Neighborhood laundry route | business | $4,000 | $50–$90/mo | stable, operating-cost reveal matters |
| Bond ladder | fixed-income | $3,000 | $25–$40/mo | low risk, low upside |
| Storage unit share | property | $5,000 | $65–$105/mo | vacancy downside |
| Broad market basket | market | $4,500 | $40–$80/mo | liquid, price-sensitive |
| Vending route | business | $3,500 | $55–$120/mo | repair and location risk |
| Small rental share | property | $6,500 | $80–$145/mo | high cashflow, costly downside |

Numbers should be tuned so a disciplined player can buy two or three assets, keep $4,000 cash, and land near $180–$260 expected monthly cashflow. The game does **not** promise financial freedom in three minutes; it rewards portfolio quality.

---

## Opponent behavior

Three readable archetypes bid from the same facts available to them. Their names and silhouettes remain fixed across runs.

### Vale — the analyst

- Private ceiling: `fairValue × random(0.93, 1.02)`.
- Inspects Income and Costs.
- Bids after 0.9–1.4s.
- Usually exits cleanly at ceiling.
- Tell: cool blue outline and a measured single pulse.

### Rush — the chaser

- Private ceiling: `fairValue × random(1.03, 1.20)`.
- Weights high base NOI more than downside risk.
- Bids after 0.45–0.85s and is more likely to extend the timer.
- Has a 20% chance to exceed ceiling by one increment after losing the lead.
- Tell: gold double pulse and faster avatar meter.

### Brick — the bargain hunter

- Private ceiling: `fairValue × random(0.78, 0.94)`.
- Prefers low/medium risk and reserve-friendly prices.
- Waits 1.1–1.8s, then enters only when current price is attractive.
- Never chases beyond ceiling.
- Tell: muted green outline and a slow lock icon.

### Bid decision

Every scheduled opponent action checks:

```text
canAfford && currentLeader !== self && nextBid <= privateCeiling
```

Add small seeded noise to delay and ceiling, not to logic. Opponents must never see the player’s personal ceiling. They may react to price and remaining time, but not cheat. If multiple opponents qualify, resolve the earliest scheduled action and recompute the rest.

After each lot, opponent bankroll decreases by sale price. Give each opponent $20,000 so they cannot dominate every lot, and surface their remaining cash as a small ring rather than another dense number grid.

---

## Final stress test, win/loss, and scoring

### Stress test

After lot six, apply one visible scenario to every portfolio using the seeded run:

- **Demand dip:** market and business cashflow −18%.
- **Repair cycle:** property assets pay their downside amount once.
- **Rate shift:** fixed-income values −7%, cashflow unchanged.
- **Quiet quarter:** no shock; reserve earns no bonus.

The stress test changes the final portfolio result, not earlier auction affordability. It should take four seconds with before/after cashflow and reserve animations.

### Final score (0–10,000)

```text
valueScore = clamp(sum(max(0, fairValue - price)) × 0.45, 0, 2400)
cashflowScore = clamp(stressedMonthlyCashflow × 9, 0, 2400)
reserveScore = clamp(cash / recommendedReserve, 0, 1) × 1800
diversityScore = uniqueTags === 0 ? 0 : min(uniqueTags, 3) / 3 × 1400
disciplineScore = disciplinedPasses × 500 - overpays × 700
finalScore = clamp(round(valueScore + cashflowScore + reserveScore
  + diversityScore + disciplineScore - concentrationPenalty), 0, 10000)
```

### Outcome bands

There is no arbitrary “buy X assets” win. The game evaluates decision quality.

- **Portfolio winner (win):** score ≥ 6,500, cash ≥ $4,000, no overpaid purchase, and stressed monthly cashflow > 0.
- **Built, but exposed (soft loss):** score 4,000–6,499 or reserve below $4,000.
- **Auction fever (loss):** score below 4,000, two overpaid purchases, or cash at hard floor.
- **All-pass loss guard:** owning zero assets cannot win, even if reserve score is high. Copy: “You protected cash, but never put it to work. Take one priced risk next run.”

Do not end the run early. A poor first purchase remains recoverable through later discipline.

### Result screen

Show:

- final rank and score;
- stressed cashflow/month;
- cash reserve;
- average purchase discount/premium to fair value;
- portfolio tags;
- best decision and one next-run lesson;
- **Run it back** primary button;
- shareable result card generated from DOM styling, not a social API.

Save best score and best rank locally. Replay driver: “Beat your best” plus a new seeded lot order.

---

## Deal inspection UX

The central lot card stays visible throughout preview and auction. Inspection is not a separate screen.

- Three 48px-high fact tabs sit below the headline metrics.
- Tapping one flips/reveals a single sentence plus its number: e.g., “Average maintenance: $38/mo.”
- Used tabs remain openable at no cost; only first reveal spends a credit.
- A two-pip `INSPECTIONS` meter communicates remaining credits.
- When auction begins, unrevealed tabs lock and show `UNKNOWN`, but revealed facts remain readable.
- The active fact panel is limited to two lines; no scrolling during a lot.
- Screen readers receive the complete revealed fact via a polite live region.

Avoid fake complexity such as prospectuses, charts with meaningless histories, debt financing, taxes, or sell mechanics in this version.

---

## Mobile-first control layout

Target **390×844** with no gameplay scrolling.

### Fixed regions

1. **Top HUD (96px):** lot `2/6`, cash, portfolio cashflow, reserve status, pause.
2. **Auction stage (flexible):** opponent rail, lot identity, price, yield dial, timer ring.
3. **Inspection/ceiling tray (150px in preview; 92px in auction):** facts collapse smoothly when bidding starts.
4. **Bottom action dock (safe-area aware, 112px):** Hold on left, full-width Bid on right; ceiling stepper directly above.

### Touch controls

- Bid target: at least 64px tall; its label includes next price.
- Hold target: at least 56×88px.
- Ceiling minus/plus targets: 48×48px.
- No swipe-only gestures. No long press. No drag slider.
- `touch-action: manipulation`; prevent gameplay-page scroll only while a modal is closed.
- Haptic patterns: legal bid 12ms, auction win `[20, 30, 35]`, over-ceiling warning 35ms, unavailable bid no vibration.

### Desktop/keyboard

- `Space` or `B`: bid.
- `H`: hold/re-enter.
- `1`, `2`, `3`: inspect Income, Costs, Risk during preview.
- `ArrowLeft` / `ArrowRight`: adjust ceiling.
- `Escape`: pause; pausing freezes all timers and scheduled opponent actions.
- Visible focus rings and button labels must remain present; do not rely on color.

---

## Screen and state model

Use an explicit state machine:

```text
title -> opening -> preview -> auction -> settlement
      -> (next preview | stress) -> result
any active state <-> paused
result -> opening
```

Recommended state shape:

```js
{
  mode, runSeed, elapsedMs, lotIndex,
  cash, reserveFloor, recommendedReserve,
  ownedLots, inspectionsLeft, revealedFacts,
  personalCeiling, currentBid, currentLeader,
  auctionEndsAt, extensionCount,
  opponents, scheduledActions,
  disciplinedPasses, overpays,
  soundOn, reducedMotion, bestScore
}
```

Use one `requestAnimationFrame` clock for visual timing and a small scheduler array for opponent actions. Do not create stacked `setTimeout` chains that survive pause/restart. On pause, record remaining durations; on resume, shift all deadlines. Restart must replace state, clear scheduled actions, reset ARIA announcements, and stop active audio nodes.

Money calculations use integer dollars. Clamp every displayed percentage. Seed lot selection and opponent noise with a tiny local PRNG for reproducible runs.

---

## Visual identity: “night-market auction terminal”

The current generic dashboard becomes a focused auction stage.

- **Background:** deep MoneyBot ink with a subtle perspective ledger grid and slow vertical price-tape movement.
- **Primary shape:** a large beveled auction lot plaque, not a stack of interchangeable finance cards.
- **Signature device:** a circular **Deal Dial** around the current bid. Its arc moves from green `VALUE` through gold `FAIR` to red `THIN` as price rises.
- **Opponent rail:** three compact bidder tiles above the lot. Their outlines pulse before a bid, then a price chip travels toward the center.
- **Typography:** system/Inter; tabular numerals; condensed uppercase only for auction labels. Big price, short copy.
- **Palette:** shared `--mb-*` tokens. Green means attractive/confirmed, gold means pressure/caution, red means genuinely thin economics or reserve danger, blue means information.
- **Iconography:** lightweight original SVG line icons for property, market basket, business route, fixed income, inspection, gavel, reserve shield. No emoji, stock imagery, candlestick-chart cosplay, or random gradients.
- **Official avatar:** MoneyBot appears in the title panel and settlement/result coach chip only. It reacts to discipline, not every purchase.

### Signature MoneyBot moment

When the player lets an overpriced lot go, Rush wins it, the Deal Dial flashes red, the gavel lands, and MoneyBot slides in with: **“You lost the lot. You kept the deal.”** A reserve shield pulse and green score pop make restraint feel as satisfying as winning.

### Motion and sound

- Price ticks: 140ms number roll and one radial notch.
- Opponent tell: 350ms outline pulse before their bid.
- Bid: short wooden click synthesized with oscillator/noise if practical.
- Final five seconds: restrained metronome, not alarm spam.
- Gavel: low two-part impact; auction win adds a rising MoneyBot confirmation tone.
- Value buy: green line burst; overpay: dial overshoots and settles with no reward burst.
- Respect `prefers-reduced-motion`: replace travel, shake, and number rolling with opacity/color changes. Sound defaults on only after user gesture and has a persistent toggle.

---

## Onboarding and copy

Title screen needs only three rules:

1. **Inspect two facts.**
2. **Set your max price.**
3. **Bid—or let a bad deal go.**

Primary CTA: **Enter the auction**.

Useful coach lines:

- “Price up. Yield down.”
- “Your ceiling is a decision made before the pressure.”
- “Cash buys resilience and the next opportunity.”
- “Strong asset. Thin deal.”
- “You lost the lot. You kept the deal.”
- “Unknown costs deserve a margin of safety.”

Avoid “crush,” “easy money,” “guaranteed return,” investment recommendations, shame, and celebrating raw spending.

---

## Accessibility and performance requirements

- Semantic buttons for every action; no clickable `div`s.
- WCAG AA text contrast, 16px minimum body text, 44px minimum targets.
- Every timer has text, not color alone. Announce at five seconds and settlement, not every second.
- `aria-live="polite"` for inspections and bid changes; use an assertive announcement only for lot result.
- Dialog focus trap for title, pause, and result; restore focus on close.
- Color labels always paired with words/icons.
- Reduced-motion mode and sound toggle are independent.
- First contentful paint target under 1.5s; no remote fonts or runtime network calls.
- Keep SVGs inline or local, DOM under roughly 150 live nodes, and animate only transform/opacity where possible.
- Handle background-tab visibility by auto-pausing immediately.

---

## Implementation cut line

### Required for the replacement

- Six-lot timed run and explicit state machine.
- Two-of-three inspection system.
- Personal ceiling and live price/yield feedback.
- Three opponent archetypes with bankrolls and fair-value ceilings.
- Anti-snipe extension cap.
- Purchase/hold settlement verdicts.
- Portfolio scoring, one final stress test, three outcome bands.
- Title, pause, result, restart, keyboard support, reduced motion, sound toggle.
- MoneyBot brand kit and official avatar.

### Deliberately deferred

- Selling assets, leverage/loans, taxes, asset upgrades, persistent inventory.
- Online multiplayer, leaderboards, daily server seeds, accounts, analytics.
- Full audio files, generated backgrounds, canvas/WebGL, complex charts.

If schedule pressure hits, preserve the inspection → ceiling → live bid → settlement loop. Cut decorative particles before cutting financial feedback or opponent readability.

---

## Acceptance playtests

1. **Disciplined win:** buying two discounted complementary lots and keeping $4,000+ can score 6,500+.
2. **Chase loss:** repeatedly bidding 15%+ over fair value cannot win through cashflow alone.
3. **Reserve lesson:** a high-cashflow portfolio at the $1,500 floor lands in “Auction fever” or “Built, but exposed.”
4. **Pass reward:** letting an overpriced lot go produces positive feedback and discipline score.
5. **Inspection value:** revealing Costs/Risk changes the suggested ceiling on relevant lots.
6. **Opponent integrity:** no opponent bids above its private rule except Rush’s documented one-increment chase.
7. **Timer integrity:** pause/background/restart leaves no ghost opponent bids or double settlements.
8. **Mobile:** complete run at 390×844 with no scroll, zoom, clipped dock, or target below 44px.
9. **Accessibility:** full run is possible with keyboard and understandable without color or motion.
10. **Financial consistency:** displayed yield, fair-value verdict, cash, and final score reconcile from integer state values.
