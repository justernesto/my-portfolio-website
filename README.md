# Ernesto Cardenas — Portfolio

[Visit the portfolio](https://justernesto.github.io/my-portfolio-website/) · [View résumé](https://justernesto.github.io/my-portfolio-website/resume.html) · [Open the network lab](https://justernesto.github.io/my-portfolio-website/#network-lab)

This static site runs on GitHub Pages. For a local preview, run `python3 -m http.server 4173 --bind 127.0.0.1` in the project directory and open `http://127.0.0.1:4173/`.

## Content

- Current systems administration and remote field services work at Carvana, plus Quick Quack Car Wash, MGA Entertainment, and Partners Personnel experience.
- Fielddesk, a live IT support chatbot with step-by-step checks, Groq browser search, clickable source citations, and follow-up context. [Live demo](https://fielddesk-silk.vercel.app/)
- Ops Copilot, a live IT support assistant with 67 searchable runbooks across 11 topics, source citations, verification and handoff guidance, and optional Gemini prioritization. It runs on Vercel and supports local Docker Compose deployment. [Live demo](https://ai-agents-omega-nine.vercel.app/) · [GitHub source](https://github.com/justernesto/ai-agents) · [Runbook expansion](https://github.com/justernesto/ai-agents/pull/4)
- Windows domain/security home lab, BLE tooling, and a CCNA study/lab roadmap.
- A printable résumé at `resume.html`, verified email, and LinkedIn at https://www.linkedin.com/in/nescardenas.

Fielddesk and Ops Copilot are independent projects. CCNA studies and the Packet Tracer capstone are in progress. The Bluetooth toolkit is implemented and awaits hardware validation.

## Features

- Responsive layout, accessible mobile navigation, and progressive section reveals.
- Open the terminal from the illustrated monitor or the network lab. Use the shortcuts, type `help` for all commands, or enter `trace` to watch a West Branch failover.
- Interactive network lab with 30 devices, 35 links, and four sites. Trace a path, inspect a device and its neighbors, or simulate outages such as WAN failover and branch isolation. The visualization runs on a fictional graph in the browser.
- Combined category filtering and technology search, including a `/` shortcut.
- Keyboard-accessible project dialogs, skill tabs, and experience disclosures.
- Motion preference control, OS reduced-motion support, and readable static content if JavaScript is unavailable.
- Real email/LinkedIn links and a clipboard fallback; there is no simulated contact submission.

## [Try the terminal](https://justernesto.github.io/my-portfolio-website/#terminal)

The terminal and map share a source, target, and scenario. Pick a device on the map to ping it from the inspector, or use the terminal’s selectors. Run each command below on its own line. Compare the primary and backup WAN hop, then test whether the application still responds when DNS fails.

```text
source west-pc
scenario healthy
traceroute app
scenario wan-failover
traceroute app
scenario dns-down
nslookup app
ping 10.40.0.20
scenario healthy
nslookup 10.40.0.20
```

Use `hosts` or `hosts dc` to browse names and IP addresses. Set the endpoints with `source west-pc` and `target app`. `ping -c 2 app.lab.test` sends two simulated probes. `tracert` also works. With no target, `ping` and `traceroute` use the selected IP, while `nslookup` uses the selected name. Select a route in the results to replay it on the map.

All commands run in the browser against fictional devices. No probes or DNS queries leave the browser. Traces include switches to match the map, and round-trip times use simulated link delays.

## Maintenance

Run `node --test tests/diagnostics.test.cjs` with Node.js 20 or newer to check the terminal against every source, target, and scenario. The tests use only built-in modules.

Keep visible cards in `index.html`, detailed case studies and skill panels in `portfolio.js`, and `resume.html` in sync. Update filter counts if adding projects. Use `network-model.js` for topology devices, links, scenarios, and route tracing. The lab UI uses `network.js` and `network.css`. Site styles and project showcase styles are in `styles.css` and `showcase.css`. Internal links and assets use relative paths for GitHub Pages.

The terminal interface and portfolio commands live in `terminal.js`. The command logic in `network-diagnostics.js` uses the same route calculations and device records as the map. The site self-hosts DM Sans and Space Grotesk with their SIL Open Font Licenses in `assets/`. It requires no build step, analytics, credentials, or external AI calls.
