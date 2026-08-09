# MoneyBot Asset Auction

A real-time financial-literacy auction game. Inspect hidden costs, compete with two bidders, finance selectively, and learn why a good asset becomes a bad deal at the wrong price.

## Play locally

```bash
python3 -m http.server 8080
```

## Mechanics

- Eight fictional cashflow assets
- Two-of-three inspections: verify income, operating costs, or downside risk
- A personal walk-away ceiling and live yield that changes with every bid
- Value-driven and hype-driven rivals with visible bidding tells
- Auctioneer voice, hammer feedback, and capped last-second extensions
- Cash purchases or 40%-down financing
- A three-shock recession test measuring portfolio resilience
- Debt service, concentration risk, net worth, cashflow, and final grade

## Controls

- Tap/click the auction controls
- Keyboard: `Q/W/E` inspect income/costs/risk; `1` bid, `2` finance, `3` pass

All values are fictional and simplified for educational play. Not investment advice.

## Attribution

The original prototype began as a clean-room MoneyBot reinterpretation inspired by the MIT-licensed [Eeman1113/Invest](https://github.com/Eeman1113/Invest). The current Asset Auction design and implementation are original. The source project's license remains in `LICENSE-SOURCE-Invest.txt`.
