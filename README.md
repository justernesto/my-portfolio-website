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
- Select the illustrated monitor to open a browser-only portfolio terminal. Choose a shortcut or type `help`. The `trace` example uses the same network model as the interactive lab and links to the animated failover route.
- Interactive network lab with 30 devices, 35 links, and four sites. Trace a path, inspect a device and its neighbors, or simulate outages such as WAN failover and branch isolation. The visualization runs on a fictional graph in the browser.
- Combined category filtering and technology search, including a `/` shortcut.
- Keyboard-accessible project dialogs, skill tabs, and experience disclosures.
- Motion preference control, OS reduced-motion support, and readable static content if JavaScript is unavailable.
- Real email/LinkedIn links and a clipboard fallback; there is no simulated contact submission.

## Maintenance

Keep visible cards in `index.html`, detailed case studies and skill panels in `portfolio.js`, and `resume.html` in sync. Update filter counts if adding projects. Use `network-model.js` for topology devices, links, scenarios, and route tracing. The lab UI uses `network.js` and `network.css`. Site styles and project showcase styles are in `styles.css` and `showcase.css`. Internal links and assets use relative paths for GitHub Pages.

The terminal lives in `terminal.js`. Its commands display local content and navigate to projects. The site self-hosts DM Sans and Space Grotesk with their SIL Open Font Licenses in `assets/`. It requires no build step, analytics, credentials, or external AI calls.
