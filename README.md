# 🌴 Palm

Palm is a fast, lightweight web proxy with a built-in browser (tabs, address bar, back/forward) and an arcade of original games. It's plain HTML, CSS and JavaScript with no framework, so it stays smooth on older computers.

- **Proxy:** [Ultraviolet](https://github.com/titaniumnetwork-dev/Ultraviolet) runs in a service worker in your browser and talks to the Palm server over a single WebSocket ([Wisp](https://github.com/MercuryWorkshop/wisp-protocol)) through [bare-mux](https://github.com/MercuryWorkshop/bare-mux) + [epoxy](https://github.com/MercuryWorkshop/epoxy-transport). The server only forwards encrypted traffic, which keeps it cheap to host.
- **Games:** Tide Roller, Coconut Empire, Gull Glide, Sand Serpent, Tiki Bricks and Shell Memory. All original, all offline-capable, scores saved in the browser.
- **Old-PC friendly:** Lite mode (turns off animations; switches on by itself on very weak machines), capped canvas resolution, paused games in hidden tabs, compressed and cached files.

## Run it on your computer

You need [Node.js](https://nodejs.org) 18 or newer.

```bash
npm install
npm start
```

Open <http://localhost:8080>. To use another port: `PORT=3000 npm start`.

## Put it online

Palm needs two things from a host: **HTTPS** (browsers only run the proxy's service worker on https or localhost) and **WebSockets**. Every option below gives you both.

### Free options (no credit card needed for most)

| Host | How | Notes |
| --- | --- | --- |
| **Render** | Push this folder to a GitHub repo, then New → Blueprint (uses `render.yaml`) or New → Web Service. | Free plan sleeps after ~15 min without visitors, first load after that takes ~1 min. |
| **Koyeb** | New app → GitHub repo or Dockerfile. | Free instance, small but enough for a few friends. |
| **Your own PC** | `npm start`, then share it with a tunnel such as Cloudflare Tunnel (`cloudflared tunnel --url http://localhost:8080`). | Free, only up while your computer is on. |

### AWS (needs an AWS account and a card on file)

New AWS accounts get a free plan with up to $200 in credits for the first 6 months, which covers either of these:

1. **Lightsail container service** (easiest): install Docker and the AWS CLI, then `docker build -t palm .` and push it with `aws lightsail push-container-image`. Create a deployment on port 8080 with a public endpoint. Lightsail gives you an https URL automatically.
2. **EC2 instance:** launch a small Ubuntu instance, install Node, `git clone` your repo, run `npm ci && npm start` (use `pm2` or a systemd service to keep it running), and put Caddy in front for automatic HTTPS: `caddy reverse-proxy --from your-domain.com --to localhost:8080`.

Keep an eye on the billing dashboard. Proxies use bandwidth, and AWS charges for data out once credits run out.

### Docker anywhere

```bash
docker build -t palm .
docker run -p 8080:8080 palm
```

## Settings

`PORT` sets the port (default 8080). `PALM_ALLOW_LOCAL=1` lets the proxy reach local network addresses. Leave it off on a public server.

## Using Palm

- Type a web address or a search in the bar. Search engine is in Settings (DuckDuckGo by default).
- Alt+T new tab, Alt+W close tab, Alt+L address bar, Alt+1–9 switch tabs.
- If a site stops loading, Settings → Reset the proxy.
- Some sites with heavy bot protection or logins (some Google sign-ins, Discord login, banks) may not work through any web proxy.

Please follow your school's or workplace's rules and the terms of the sites you visit.
