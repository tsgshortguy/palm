// Palm game library. Every game here is an original Palm game that lives in /games/<id>/.
export const GAMES = [
  { id: "tide-roller", name: "Tide Roller", genre: "3D runner", colors: ["#3b1d6e", "#ff4f81"],
    blurb: "Roll a glowing ball down an endless neon causeway. Dodge blocks, jump gaps, go faster.",
    art: '<path d="M10 90L45 40h30l35 50z" fill="#ffffff22"/><path d="M38 90l17-50h10l17 50" stroke="#ffd166" stroke-width="2" fill="none"/><rect x="62" y="58" width="12" height="9" fill="#ff6a5c"/><circle cx="58" cy="78" r="9" fill="#ffd166"/>' },
  { id: "coconut-empire", name: "Coconut Empire", genre: "Idle clicker", colors: ["#5a2a12", "#ffb35c"],
    blurb: "Tap the coconut, hire monkeys, build beach shacks and grow a tropical fortune.",
    art: '<circle cx="60" cy="54" r="26" fill="#6b3a1f"/><circle cx="52" cy="46" r="3.5" fill="#2a1208"/><circle cx="64" cy="44" r="3.5" fill="#2a1208"/><circle cx="58" cy="56" r="3.5" fill="#2a1208"/><text x="88" y="34" fill="#ffd166" font-size="14" font-weight="800">+1</text>' },
  { id: "gull-glide", name: "Gull Glide", genre: "Arcade flyer", colors: ["#16485e", "#ff9a5c"],
    blurb: "Tap to flap a seagull through gaps between palm trunks. One more try?",
    art: '<rect x="80" y="0" width="14" height="34" fill="#2a1446"/><rect x="80" y="62" width="14" height="40" fill="#2a1446"/><path d="M34 50q10-12 20 0q10-12 20 0" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>' },
  { id: "sand-serpent", name: "Sand Serpent", genre: "Snake", colors: ["#2b5a2e", "#e8c46a"],
    blurb: "Slither across the dunes, eat mangoes and grow without biting your tail.",
    art: '<path d="M20 70h30v-24h30v24h16" stroke="#e8f58a" stroke-width="10" fill="none" stroke-linejoin="round"/><circle cx="104" cy="40" r="7" fill="#ff7a45"/>' },
  { id: "tiki-bricks", name: "Tiki Bricks", genre: "Brick breaker", colors: ["#46207a", "#ff6a5c"],
    blurb: "Bounce a fireball off your surfboard paddle and smash the tiki wall.",
    art: '<g fill="#ffd166"><rect x="14" y="14" width="22" height="9"/><rect x="40" y="14" width="22" height="9"/><rect x="66" y="14" width="22" height="9"/><rect x="92" y="14" width="22" height="9"/></g><g fill="#ff4f81"><rect x="27" y="27" width="22" height="9"/><rect x="53" y="27" width="22" height="9"/><rect x="79" y="27" width="22" height="9"/></g><circle cx="70" cy="64" r="5" fill="#fff"/><rect x="48" y="84" width="34" height="6" rx="3" fill="#fff"/>' },
  { id: "shell-memory", name: "Shell Memory", genre: "Memory puzzle", colors: ["#0f4a5a", "#7fe0d0"],
    blurb: "Flip the shells and match the pairs in as few moves as you can.",
    art: '<g><rect x="16" y="22" width="26" height="34" rx="5" fill="#ffffff33"/><rect x="48" y="22" width="26" height="34" rx="5" fill="#ffd166"/><rect x="80" y="22" width="26" height="34" rx="5" fill="#ffffff33"/><rect x="48" y="60" width="26" height="34" rx="5" fill="#ffffff33"/><rect x="80" y="60" width="26" height="34" rx="5" fill="#ffd166"/></g>' },
];

export function card(g) {
  return `<button class="game" data-id="${g.id}">
    <div class="thumb" style="background:linear-gradient(135deg,${g.colors[0]},${g.colors[1]})"><svg viewBox="0 0 120 100" aria-hidden="true">${g.art}</svg></div>
    <div class="meta"><b>${g.name}</b><span class="genre">${g.genre}</span><p>${g.blurb}</p></div>
  </button>`;
}
