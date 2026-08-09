# MoneyBot: Buy Assets — Game Brief

## 1. Game Snapshot
- **Title:** MoneyBot: Buy Assets
- **One-line pitch:** Turn a fictional paycheck into resilient cashflow before twelve months run out.
- **Target player:** Teens and adults learning the difference between assets, cash, and risky concentration.
- **Session length:** 3–5 minutes
- **Platform:** Mobile first, desktop supported
- **Status:** Production candidate

## 2. Money Concept
- **Primary concept:** Investing, cashflow, diversification, emergency reserves
- **Learning through play:** Assets generate income, but liquidity and diversification protect the portfolio from events.
- **Rewarded behavior:** Preserve a cash buffer, buy complementary assets, reinvest cashflow.
- **Corrected misconception:** Buying the highest-return asset is not automatically the best move.

## 3. Core Loop
> The player collects monthly income, chooses an asset or reserve action, then absorbs a market event while trying to make passive income cover expenses.

## 4. Controls
- Mobile: Large tap targets for cards and actions.
- Desktop: Mouse plus 1–5 shortcuts; Enter advances.
- Accessibility: Semantic controls, visible focus, reduced motion, live announcements.

## 5. Systems
- **Scoring:** Net worth, passive income, reserves, diversification, and streak.
- **Progression:** Twelve increasingly volatile months.
- **Win:** Passive income reaches monthly expenses with positive net worth.
- **Loss:** Cash drops below zero, or the twelve-month goal is missed.
- **Replay:** Best score, randomized events, asset mix, mastery rating.

## 6. MoneyBot Brand
- **Mascot role:** Coach
- **Colors:** MoneyBot green, ink, blue, gold, restrained red
- **Signature moment:** The compound engine lights up when passive income covers expenses.
- **Assets:** Official MoneyBot avatar and brand-kit SVGs.

## 7. Screens
Start/onboarding, gameplay, pause, monthly outcome, win/loss, restart.

## 8. Polish Targets
Particle bursts, score popovers, haptics, modal transitions, animated HUD, background motion, mascot reaction, progress meter, synthesized SFX.

## 9. Technical Plan
- Files: `index.html`, `style.css`, `game.js`, installed brand kit.
- State: Plain immutable-friendly game state with deterministic transaction helpers.
- Rendering: Semantic DOM/CSS; no framework.
- Responsive: 390×844 baseline with wider desktop shell.
- Tests: Syntax checks, source assertions, browser playthrough, QA script.

## 10. Done Criteria
- [ ] Loads in browser
- [ ] Works at mobile viewport
- [ ] Complete game loop
- [ ] Win/loss/restart states
- [ ] Mechanical financial concept
- [ ] MoneyBot branding
- [ ] No placeholders
- [ ] No console errors
- [ ] Independent review
- [ ] Known issues documented
