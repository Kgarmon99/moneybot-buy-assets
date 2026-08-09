# Independent Local Release-Gate Audit

**Audited:** 2026-08-08 (CDT)  
**Candidate:** `a50c573` plus the current uncommitted candidate changes  
**Verdict:** **HOLD — local release gate failed**  
**Elite score:** **83/100** (not Elite)

## Gate results

| Area | Result | Evidence |
|---|---|---|
| Core completion | PASS | All 8 lots settled, stress test completed, grade/result rendered. One 12-second auction also settled naturally after Pass. |
| Restart | PASS | Round, cash, debt, holdings, dialogs, focus, and muted sound preference reset/persisted correctly. |
| Keyboard | PASS | Enter starts; `Q/W/E` inspections; `1/2/3` bid/finance/pass; modal focus transfer/trap worked. |
| Touch | PASS with mobile blocker | Touch inspection and bid worked after scrolling. All tested controls were at least 44px. |
| Mobile 390×844 | **FAIL** | At `scrollY=0`, Bid/Finance start at `y=844`; Pass ends at `y=987`. The timed primary actions are entirely below the initial viewport. No horizontal overflow. |
| Assets | PASS | Eight local HTML dependencies resolved; all images loaded; no failed requests or external runtime URLs. |
| Accessibility basics | PASS after fix | Named buttons, visible focus, dialog focus management, reduced-motion behavior, AA contrast samples (4.62:1–15.28:1), and user zoom allowed. This was not a full WCAG audit. |
| Economics/scoring | PASS | Every lot satisfies `claimed income − costs = true cashflow`; financed purchase cash/debt/debt-service, net worth, rival-budget deduction, verified-yield labeling, score cap, and D-grade pass-only completion were consistent. |
| Console/runtime | PASS | Zero console errors, page errors, failed requests, or HTTP 4xx/5xx responses across load, keyboard, touch, timed, economics, completion, and restart scenarios. |
| Existing QA gate | PASS locally | A temporary `--skip-codex` run passed required files, static product checks, temporary-copy scan, and browser smoke. The original artifact was retained; it records the prior Codex 401 failure. |

## Reproduction

```bash
node --check game.js
node --check assets/moneybot/moneybot-game-kit.js
# PASS

bash ../../scripts/game/review-moneybot-game.sh --dir . --skip-codex
# QA_STATUS: PASS

python3 -m http.server 5199 --bind 127.0.0.1 >/tmp/moneybot-gate-server.log 2>&1 &
SERVER_PID=$!
node qa/release-gate.cjs; STATUS=$?
kill "$SERVER_PID"
# gate_ok: false; 41 checks completed; 1 blocker; 0 runtime errors
exit "$STATUS"
```

The Playwright gate uses local Google Chrome and writes its mobile evidence screenshot to `/tmp/moneybot-release-gate-mobile.png`.

## Safe audit fixes

- `index.html`: removed `user-scalable=no`, restoring pinch zoom while retaining touch-action protection on controls.
- `GAME_BRIEF.md`: corrected keyboard documentation to match `Q/W/E` and `1/2/3` behavior.
- `qa/release-gate.cjs`: added the reproducible local browser/economics gate.
- No game logic or deployment configuration was changed.

## Remaining blockers

1. **Mobile action visibility:** the 12-second Bid/Finance/Pass controls require a vertical scroll on the target 390×844 viewport. Keep the decision controls visible without hiding the lot, timer, inspections, or walk-away ceiling, then rerun the gate.
2. **Missing pause state:** the timed game has no pause/resume flow, which fails the MoneyBot complete-state standard.
3. **Elite review gate:** the prior QA artifact recorded Codex authentication failure (401). This local audit did not retry external Codex access, and its temporary QA run intentionally used `--skip-codex`; Elite classification remains blocked.

## Residual risk

Headless Chrome verified layout and behavior, but actual iOS Safari audio, speech synthesis, vibration, and frame pacing still need a physical-device playtest after the mobile blocker is fixed.
