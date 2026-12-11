// ZERO TO EQUITY 장면 그림: 사는 곳·옷·표정·가진 자산이 바뀌면 그림도 바뀐다.
// 외부 그림 파일 없이 코드로 그린 평면 일러스트(저작권 걱정 없음).
(function () {
  const W = 640, H = 200;

  function rect(x, y, w, h, fill, extra = "") {
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
  }

  // 창밖 도시 실루엣. lit: 불 켜진 창 비율
  function skyline(x0, y0, w, h, seed, lit, base) {
    let out = "", x = x0, k = seed;
    const r = () => { k = (k * 9301 + 49297) % 233280; return k / 233280; };
    while (x < x0 + w) {
      const bw = 18 + r() * 26, bh = h * (0.35 + r() * 0.6);
      out += rect(x.toFixed(1), (y0 + h - bh).toFixed(1), bw.toFixed(1), bh.toFixed(1), base);
      for (let wy = y0 + h - bh + 6; wy < y0 + h - 6; wy += 9) {
        for (let wx = x + 4; wx < x + bw - 5; wx += 7) {
          if (r() < lit) out += rect(wx.toFixed(1), wy.toFixed(1), 3, 4, "#fde68a", 'opacity=".75"');
        }
      }
      x += bw + 2;
    }
    return out;
  }

  // 사람: 옷(tier)·표정(mood: 0 지침, 1 보통, 2 좋음)
  function person(cx, ground, tier, mood) {
    const skin = "#f1c9a5";
    const outfits = [
      { top: "#6b7280", bottom: "#374151", extra: rect(cx - 13, ground - 78, 8, 8, "#9ca3af") }, // 기운 후드
      { top: "#e5e7eb", bottom: "#1f2937", extra: "" }, // 깨끗한 티
      { top: "#93c5fd", bottom: "#1e3a8a", extra: "" }, // 셔츠
      { top: "#1e293b", bottom: "#0f172a", extra: `<path d="M${cx - 6} ${ground - 92} L${cx} ${ground - 70} L${cx + 6} ${ground - 92}" fill="#e2e8f0"/>` }, // 재킷
      { top: "#111827", bottom: "#030712", extra: `<path d="M${cx - 6} ${ground - 92} L${cx} ${ground - 70} L${cx + 6} ${ground - 92}" fill="#f8fafc"/>${rect(cx - 2, ground - 88, 4, 16, "#b91c1c")}${rect(cx + 18, ground - 52, 7, 5, "#fbbf24", 'rx="1"')}` } // 정장+시계
    ];
    const o = outfits[Math.max(0, Math.min(4, tier))];
    const slouch = mood === 0 ? 6 : 0;
    const headY = ground - 108 + slouch;
    const mouth = mood === 0
      ? `<path d="M${cx - 5} ${headY + 9} q5 -4 10 0" stroke="#7c2d12" stroke-width="2" fill="none"/>`
      : mood === 2
        ? `<path d="M${cx - 6} ${headY + 6} q6 6 12 0" stroke="#7c2d12" stroke-width="2" fill="none"/>`
        : `<line x1="${cx - 4}" y1="${headY + 8}" x2="${cx + 4}" y2="${headY + 8}" stroke="#7c2d12" stroke-width="2"/>`;
    const hair = tier >= 3 ? "#1c1917" : tier === 0 ? "#57534e" : "#292524";
    return `<g>
      ${rect(cx - 11, ground - 48, 9, 48, o.bottom, 'rx="3"')}${rect(cx + 2, ground - 48, 9, 48, o.bottom, 'rx="3"')}
      ${rect(cx - 13, ground - 4, 12, 5, "#111", 'rx="2"')}${rect(cx + 1, ground - 4, 12, 5, "#111", 'rx="2"')}
      ${rect(cx - 16, ground - 94 + slouch, 32, 50, o.top, 'rx="8"')}
      ${rect(cx - 24, ground - 90 + slouch, 9, 40, o.top, 'rx="4"')}${rect(cx + 15, ground - 90 + slouch, 9, 40, o.top, 'rx="4"')}
      <circle cx="${cx - 19}" cy="${ground - 48 + slouch}" r="5" fill="${skin}"/><circle cx="${cx + 20}" cy="${ground - 48 + slouch}" r="5" fill="${skin}"/>
      ${o.extra}
      <circle cx="${cx}" cy="${headY}" r="15" fill="${skin}"/>
      <path d="M${cx - 15} ${headY - 2} q2 -16 15 -16 q14 0 15 16 q-6 -7 -15 -7 q-9 0 -15 7z" fill="${hair}"/>
      <circle cx="${cx - 5}" cy="${headY + 1}" r="1.8" fill="#1c1917"/><circle cx="${cx + 5}" cy="${headY + 1}" r="1.8" fill="#1c1917"/>
      ${mouth}
    </g>`;
  }

  function props(owned, x, ground) {
    let out = "";
    if (owned.includes("micro_saas")) {
      out += rect(x, ground - 34, 34, 22, "#0f172a", 'rx="2"') + rect(x + 3, ground - 31, 28, 15, "#22d3ee", 'opacity=".8"') + rect(x - 3, ground - 12, 40, 4, "#475569", 'rx="1"');
      x += 50;
    }
    if (owned.includes("vlog")) {
      out += `<line x1="${x + 10}" y1="${ground}" x2="${x + 16}" y2="${ground - 40}" stroke="#475569" stroke-width="2"/><line x1="${x + 22}" y1="${ground}" x2="${x + 16}" y2="${ground - 40}" stroke="#475569" stroke-width="2"/>`;
      out += rect(x + 7, ground - 52, 20, 13, "#111827", 'rx="2"') + `<circle cx="${x + 17}" cy="${ground - 45}" r="4" fill="#60a5fa"/><circle cx="${x + 24}" cy="${ground - 50}" r="2" fill="#ef4444"/>`;
      x += 40;
    }
    if (owned.includes("ebook_course")) {
      out += rect(x, ground - 9, 26, 9, "#f97316") + rect(x + 2, ground - 18, 24, 9, "#a855f7") + rect(x, ground - 27, 25, 9, "#22c55e");
      x += 36;
    }
    if (owned.includes("kiosk")) {
      out += rect(x, ground - 60, 26, 60, "#e2e8f0", 'rx="4"') + rect(x + 4, ground - 54, 18, 24, "#38bdf8");
      x += 36;
    }
    if (owned.includes("angel_syndicate")) {
      out += `<path d="M${x} ${ground - 6} l12 -14 l10 8 l16 -22" stroke="#34d399" stroke-width="3" fill="none"/><path d="M${x + 32} ${ground - 34} l7 0 l0 7" stroke="#34d399" stroke-width="3" fill="none"/>`;
    }
    return out;
  }

  const ROOMS = {
    street_box(st) {
      return `
        ${rect(0, 0, W, H, "#0b1220")}
        ${skyline(0, 30, W, 110, 7, 0.18, "#111a2e")}
        ${rect(0, 150, W, 50, "#1f2430")}
        ${rect(0, 148, W, 3, "#2d3445")}
        <line x1="90" y1="150" x2="90" y2="40" stroke="#374151" stroke-width="5"/>
        <path d="M90 40 q18 -6 30 6" stroke="#374151" stroke-width="5" fill="none"/>
        <circle cx="120" cy="50" r="7" fill="#fde68a"/>
        <path d="M80 150 L120 52 L160 150z" fill="#fde68a" opacity=".07"/>
        ${rect(170, 112, 92, 40, "#a16207")}${rect(170, 108, 92, 6, "#854d0e")}
        <path d="M176 120 l22 0 M226 130 l28 0" stroke="#713f12" stroke-width="2"/>
        ${rect(268, 132, 34, 20, "#92400e")}
        ${st.cash < 20000 ? `<ellipse cx="330" cy="150" rx="12" ry="3" fill="#000" opacity=".4"/>${rect(322, 140, 16, 10, "#475569", 'rx="2"')}` : ""}
      `;
    },
    goshiwon() {
      return `
        ${rect(0, 0, W, H, "#1c1f26")}
        ${rect(0, 0, W, 150, "#2a2f3a")}
        ${rect(0, 150, W, 50, "#3a3027")}
        ${rect(60, 30, 70, 54, "#0f172a")}${skyline(62, 32, 66, 50, 3, 0.3, "#1e293b")}
        ${rect(60, 30, 70, 54, "none", 'stroke="#475569" stroke-width="4"')}
        ${rect(150, 104, 130, 46, "#78716c")}${rect(150, 96, 130, 10, "#e7e5e4", 'rx="3"')}
        ${rect(300, 92, 90, 8, "#a8a29e")}${rect(306, 100, 6, 50, "#78716c")}${rect(378, 100, 6, 50, "#78716c")}
        ${rect(330, 74, 16, 18, "#fbbf24", 'rx="2"')}
        ${rect(520, 20, 4, 130, "#44403c")}
      `;
    },
    oneroom() {
      return `
        ${rect(0, 0, W, H, "#1e2a35")}
        ${rect(0, 0, W, 150, "#30404f")}
        ${rect(0, 150, W, 50, "#6b4f3a")}
        ${rect(50, 22, 130, 84, "#0b1324")}${skyline(52, 24, 126, 80, 11, 0.4, "#16213a")}
        ${rect(50, 22, 130, 84, "none", 'stroke="#cbd5e1" stroke-width="5"')}<line x1="115" y1="22" x2="115" y2="106" stroke="#cbd5e1" stroke-width="3"/>
        ${rect(200, 108, 150, 42, "#475569", 'rx="4"')}${rect(200, 100, 150, 12, "#f8fafc", 'rx="5"')}${rect(206, 92, 40, 14, "#93c5fd", 'rx="5"')}
        <circle cx="560" cy="110" r="20" fill="#16a34a"/>${rect(550, 126, 20, 24, "#b45309", 'rx="3"')}
      `;
    },
    officetel() {
      return `
        ${rect(0, 0, W, H, "#0f1a2b")}
        ${rect(30, 14, 360, 120, "#08101f")}${skyline(32, 30, 356, 104, 23, 0.55, "#14223b")}
        ${rect(30, 14, 360, 120, "none", 'stroke="#94a3b8" stroke-width="4"')}
        <line x1="150" y1="14" x2="150" y2="134" stroke="#94a3b8" stroke-width="3"/><line x1="270" y1="14" x2="270" y2="134" stroke="#94a3b8" stroke-width="3"/>
        ${rect(0, 150, W, 50, "#cbd5e1")}${rect(0, 134, W, 16, "#1e293b")}
        ${rect(470, 104, 140, 10, "#e2e8f0")}${rect(480, 114, 8, 36, "#94a3b8")}${rect(592, 114, 8, 36, "#94a3b8")}
        ${rect(490, 72, 44, 30, "#0f172a", 'rx="2"')}${rect(494, 76, 36, 22, "#38bdf8", 'opacity=".75"')}
        ${rect(546, 72, 44, 30, "#0f172a", 'rx="2"')}${rect(550, 76, 36, 22, "#a78bfa", 'opacity=".75"')}
      `;
    },
    penthouse() {
      return `
        ${rect(0, 0, W, H, "#1a1406")}
        <defs><linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7c3aed"/><stop offset=".6" stop-color="#f97316"/><stop offset="1" stop-color="#fbbf24"/></linearGradient></defs>
        ${rect(0, 0, W, 150, "url(#dusk)")}${skyline(0, 60, W, 90, 41, 0.35, "#1c1917")}
        <line x1="160" y1="0" x2="160" y2="150" stroke="#fde68a" stroke-width="3" opacity=".6"/><line x1="320" y1="0" x2="320" y2="150" stroke="#fde68a" stroke-width="3" opacity=".6"/><line x1="480" y1="0" x2="480" y2="150" stroke="#fde68a" stroke-width="3" opacity=".6"/>
        ${rect(0, 150, W, 50, "#292524")}${rect(0, 150, W, 3, "#fbbf24")}
        ${rect(40, 112, 170, 38, "#f5f5f4", 'rx="10"')}${rect(40, 100, 170, 18, "#e7e5e4", 'rx="8"')}
        <circle cx="580" cy="96" r="26" fill="#15803d"/>${rect(566, 118, 28, 32, "#a16207", 'rx="4"')}
      `;
    }
  };

  window.renderScene = function (st, housingId, tier) {
    const mood = st.mental < 20 || st.stamina < 15 ? 0 : st.mental >= 60 && st.stamina >= 50 ? 2 : 1;
    const room = (ROOMS[housingId] || ROOMS.street_box)(st);
    const ground = 152;
    const tierIdx = { street_box: 0, goshiwon: 1, oneroom: 2, officetel: 3, penthouse: 4 }[housingId] || 0;
    // 옷은 사는 곳과 순자산 중 높은 쪽을 따른다(돈을 벌면 옷부터 바뀐다).
    const nw = typeof calcNetWorth === "function" ? calcNetWorth() : 0;
    const wealthIdx = nw >= 100000000 ? 4 : nw >= 20000000 ? 3 : nw >= 3000000 ? 2 : nw >= 300000 ? 1 : 0;
    const outfit = Math.max(tierIdx, wealthIdx);
    const dirt = st.hygiene < 25 ? `<g opacity=".55"><circle cx="404" cy="${ground - 64}" r="3" fill="#57534e"/><circle cx="430" cy="${ground - 40}" r="2.5" fill="#57534e"/><path d="M398 ${ground - 120} q4 -8 0 -14 M440 ${ground - 118} q-4 -8 0 -14" stroke="#a8a29e" stroke-width="2" fill="none"/></g>` : "";
    const zz = st.stamina < 15 ? `<text x="448" y="${ground - 126}" fill="#cbd5e1" font-size="16" font-weight="700">z z</text>` : "";
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" role="img" aria-label="지금 사는 곳과 내 모습">
      ${room}
      ${props(st.ownedAssets || [], 470, ground)}
      ${person(415, ground, outfit, mood)}
      ${dirt}${zz}
    </svg>`;
  };
})();
