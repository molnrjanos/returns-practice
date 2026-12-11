# Returns, Time Series & Indices: Interactive Practice Lab

An interactive, browser-based lab for core quantitative finance concepts: average returns, estimation error, lognormal prices, volatility measurement, AMM liquidity pools, binomial trees and fat tails. Every model runs live in the browser: move a slider or press a button and the simulation, statistics and charts update instantly.



![Screenshot](https://github.com/molnrjanos/returns-practice/blob/main/images/index2.png)



![](https://github.com/molnrjanos/returns-practice/blob/main/images/returnshtml.mp4)
---

## Why I built it

During my Finance master's at ELTE, a practice class used an interactive lab to teach returns and time series. I rebuilt it from scratch in English to understand every model properly, matched each tab against the original numbers, and extended it with additional analysis (real Nasdaq-100 data, option pricing on the binomial tree, regime-switching and GARCH comparisons).


---

## The seven tabs

| # | Tab | What it shows |
|---|-----|---------------|
| 1 | **Average return** | Arithmetic vs geometric mean, log returns, volatility drag (≈ σ²/2), the effect of 3× leverage |
| 2 | **Drift vs σ estimation** | 2,000 simulated "worlds": the drift is estimated badly (SE = σ/√T, independent of sampling frequency), σ very precisely (SE ≈ σ/√2n). Includes a guess-the-drift game and a Brownian bridge |
| 3 | **Paths & lognormal** | Geometric Brownian motion paths with median and ±2σ√t band; Σr is normal, P_T is lognormal (mode < median < mean) |
| 4 | **Measuring volatility** | Rolling-window vs EWMA volatility on **real Nasdaq-100 data (1985–2025)** or simulated iid / GARCH(1,1) data; ACF of returns and squared returns; where fat tails come from (daily vs shuffled vs real monthly returns) |
| 5 | **AMM pool** | Constant-product market maker (x·y = k): trades, LP deposits/withdrawals, arbitrage, impermanent loss vs fee income, random order-flow simulation and a fee-vs-IL heat map |
| 6 | **Binomial tree** | Real-world up/down tree (u = e^(σ√Δt), p = ½(1 + g√Δt/σ)) converging to the lognormal; plus European/American option pricing and convergence to Black–Scholes |
| 7 | **Changing σ → fat tails** | A mixture of normals with fluctuating σ produces peaked, fat-tailed returns even though every single day is normal; regime-switching and GARCH comparison |

Each tab ends with a short task to work through.

---

## Key results it reproduces

- 20%, −10%, 30%, −50%, 20% → arithmetic mean **2.0%**, geometric mean **−3.4%**, final wealth **84.24** (from 100)
- With σ = 20% and 10 years of daily data, the drift estimate has SE ≈ **6.3%** while σ's SE is ≈ **0.3%**: even 10 years can't tell you the sign of a 3% drift
- Nasdaq-100 daily log returns 1985–2025: annualised σ ≈ **25.7%**, excess kurtosis ≈ **7.9**, P(|z| > 3) ≈ **1.6%** vs 0.27% for a normal

---

## How to run it

No installation and no build step.

1. Clone or download this repository.
2. Open `index.html` in a browser **through a local server** (the Nasdaq data is loaded with `fetch`, which browsers block on `file://`):
   ```bash
   python -m http.server 8000
   # then open http://localhost:8000
   ```
3. Or simply use the GitHub Pages link above.

### Data

Tab 4 uses daily closing prices of the Nasdaq-100 index (^NDX), downloaded from [Stooq](https://stooq.com). To refresh or add the data:

1. Download the daily ^NDX history as CSV from Stooq.
2. Save it as `ndx.csv` with two columns, `date,close`, next to `index.html`.

If the file is missing, tab 4 falls back to simulated GARCH data.

---

## Tech

- Plain **HTML, CSS and JavaScript**, no framework and no build step
- [Chart.js](https://www.chartjs.org/) 4.4.1 for charts, loaded from a CDN
- All simulations (Monte Carlo, GARCH, AMM order flow, binomial pricing) are written from scratch in JavaScript
- A companion **Excel workbook** rebuilds the same models with formulas only (no macros)

---

## Repository structure

```
├── index.html                                 # page layout: the seven tabs
├── style.css                                  # design: colours, panels, buttons
├── app.js                                     # all models, simulations and charts
├── ndx.csv                                    # Nasdaq-100 daily closes (see Data)
├── Returns time series practice models.xlsx   # Excel version of the models
```

---
![](https://github.com/molnrjanos/returns-practice/blob/main/images/index1.png)


**[János Molnár]**, MSc Finance student, ELTE Budapest
