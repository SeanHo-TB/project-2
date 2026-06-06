# Project 02 — Multi-API Data Dashboard

> **🛠️ Stack for this lesson** — Vanilla JS / browser fetch / Chart.js / public APIs.
> 📥 Template: [/learn/w35/template/project-02-data-dashboard](/learn/w35/template/project-02-data-dashboard)

A six-widget dashboard that pulls real-time data from weather, news, and crypto APIs into one screen. The layout, theme switcher, preference persistence, and chart skeleton are wired up. You'll add real fetch calls, a caching layer, and the crypto widget.

**Time:** ~3 hours · **Concept:** Capstone for Concepts 04–08

---

## What You'll Build

Six TODOs in `script.js`:

| # | TODO | Function |
|---|------|----------|
| 1 | Real weather fetch + cache lookup | `fetchWeatherData` |
| 2 | Real crypto fetch via CoinGecko | `fetchCryptoData` |
| 3 | News fetch with cache (demo data accepted; document the CORS issue if you skip the live call) | `fetchNewsData` |
| 4 | Cache get/set with TTL | `getCachedData` + `setCachedData` |
| 5 | Auto-refresh every N minutes (configurable) | `setupAutoRefresh` |
| 6 | Wire the Chart.js trends chart to live data | `updateTrendsChart` |

`displayWeather`, `displayCrypto`, `displayNews`, `updateStats`, theme switching, and preference persistence are all done.

## API Keys

| Service | Sign-up | Free quota |
|---------|---------|-----------|
| OpenWeatherMap | [openweathermap.org/api](https://openweathermap.org/api) | 1000 calls/day |
| NewsAPI | [newsapi.org/register](https://newsapi.org/register) | 100 calls/day |
| CoinGecko | none | 10–50 calls/min |

Paste your keys into `API_CONFIG` at the top of `script.js`.

## Run It

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000`.

## Required

1. Three real APIs power the dashboard (weather, news, crypto). Replace at least one of the fallback datasets — explain in your reflection if NewsAPI's CORS forces you to keep its fallback.
2. Caching reduces API calls — you can demonstrate cache hits in the stats panel.
3. Auto-refresh works at a user-configurable interval and stops cleanly when toggled off.
4. Theme + location preferences persist across reloads.
5. The trends chart reflects real fetched data, not hardcoded points.

## Suggested Time Split

- 30 min: get keys, paste into `API_CONFIG`, smoke-test endpoints in DevTools
- 45 min: TODO 4 (cache primitives) — everything else depends on these
- 60 min: TODOs 1, 2, 3 (the three fetchers)
- 30 min: TODOs 5, 6 (auto-refresh + chart)
- 15 min: stretch + reflection

## Verify

- [ ] Weather card shows real current data for your set location; the temperature matches an external check.
- [ ] Crypto card shows live BTC, ETH, and one other coin with 24h change in the right colour (green up, red down).
- [ ] Stats panel shows `apiCalls` increasing on first fetch and `cacheHits` increasing on subsequent fetches within the TTL.
- [ ] Auto-refresh fires at the configured interval; toggling it off stops new requests immediately.
- [ ] Trends chart updates with real numbers when you click "Refresh".
- [ ] Reloading the page restores theme + location.
- [ ] DevTools → Network tab shows requests to OpenWeatherMap and CoinGecko.

## Stretch

Pick one and write a short note in your reflection about what you tried:
- Add a 7th widget (your choice — exchange rates, GitHub trending, NASA APOD).
- Add an "export to JSON" button that downloads the current dashboard state.
- Replace the manual cache with the strategies you wrote in Activity 08 (`CacheUtils`).

## Grading Rubric

| Category | Weight | What we look for |
|----------|--------|-----------------|
| Real API integration | 25% | At least 2 of the 3 widgets backed by real APIs |
| Caching | 20% | TTL respected; cache hits counted |
| Auto-refresh | 15% | Configurable, cleanup on toggle off |
| Chart visualization | 15% | Live data, not mock |
| Persistence | 10% | Theme + location survive reloads |
| Code quality | 15% | No leftover `// hint` comments or commented-out solutions |

## 🪞 Reflect on Your Work

Answer in 2-3 sentences each, in this README under your TODO commits. Your tutor reads these as part of grading.

1. **What did you learn that you didn't know before?** Pick the most surprising thing — a CORS error you hit, the way CoinGecko throttles, a Chart.js gotcha.
2. **How did you collaborate with AI?** If you used Claude / ChatGPT / Cursor / Copilot, what part of the work did *you* contribute — the prompt, the verification, the design decision, the bug-fix? If you didn't use AI, what was the hardest thing to figure out alone?
3. **How do you know your code works?** Describe one specific thing you did to confirm — comparing weather to another source, watching cacheHits rise on a re-render, deliberately toggling network off to test fallback.

> AI is a great collaborator. Owning your thinking, verifying the output, and explaining your design choices is what *learning* looks like in this course.

## Submit

When the Verify checklist is green, head to **[/learn/w35/certification](/learn/w35/certification)** and submit your project link with screenshots of the dashboard with all widgets populated.

<!-- claude-template-fix: readme-v3 -->
