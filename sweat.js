// packages/edge-core/src/odds.ts
var MISSING_ODDS_NET_DECIMAL = 0.9091;
function americanToNetDecimal(input) {
  const odds = Number(input);
  if (!Number.isFinite(odds) || odds === 0) return MISSING_ODDS_NET_DECIMAL;
  if (odds < 0) return 100 / -odds;
  return odds / 100;
}
function formatSignedOdds(odds, format = {}) {
  const n = Number(odds);
  if (!Number.isFinite(n) || format.zeroAsBlank === true && n === 0) return String(odds || "");
  return n > 0 ? `+${n}` : `${n}`;
}
function stripDiacritics(text) {
  return String(text || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

// packages/edge-core/src/time.ts
var BC_TIME_ZONE = "Etc/GMT+7";
var SUPPORTED_DISPLAY_TIME_ZONES = Object.freeze([
  { id: "Etc/GMT+7", label: "BC Permanent (GMT-7)", region: "CA", shortLabel: "PT" },
  { id: "America/Vancouver", label: "Pacific (Vancouver / Seattle)", region: "CA", shortLabel: "PT" },
  { id: "America/Los_Angeles", label: "Pacific (Los Angeles / Vegas)", region: "US", shortLabel: "PT" },
  { id: "America/Edmonton", label: "Mountain (Calgary / Denver)", region: "CA", shortLabel: "MT" },
  { id: "America/Denver", label: "Mountain (Denver / Salt Lake)", region: "US", shortLabel: "MT" },
  { id: "America/Winnipeg", label: "Central (Winnipeg / Chicago)", region: "CA", shortLabel: "CT" },
  { id: "America/Chicago", label: "Central (Chicago / Dallas)", region: "US", shortLabel: "CT" },
  { id: "America/Toronto", label: "Eastern (Toronto / New York)", region: "CA", shortLabel: "ET" },
  { id: "America/New_York", label: "Eastern (New York / Boston)", region: "US", shortLabel: "ET" },
  { id: "America/Halifax", label: "Atlantic (Halifax)", region: "CA", shortLabel: "AT" },
  { id: "Europe/London", label: "UK / Ireland (London)", region: "UK_EU", shortLabel: "GMT" },
  { id: "Europe/Dublin", label: "Ireland (Dublin)", region: "UK_EU", shortLabel: "GMT" },
  { id: "Europe/Berlin", label: "Central Europe (CET/CEST)", region: "UK_EU", shortLabel: "CET" },
  { id: "UTC", label: "UTC", region: "UTC", shortLabel: "UTC" }
]);
var FIXED_SHORT_ZONE_LABELS = (() => {
  const groups = [
    ["PT", ["Etc/GMT+7", "America/Vancouver", "America/Los_Angeles", "America/Tijuana", "US/Pacific", "Canada/Pacific"]],
    ["MT", ["America/Edmonton", "America/Denver", "America/Boise", "America/Phoenix", "America/Yellowknife", "US/Mountain", "Canada/Mountain"]],
    ["CT", ["America/Winnipeg", "America/Chicago", "America/Regina", "America/Mexico_City", "US/Central", "Canada/Central"]],
    ["ET", ["America/Toronto", "America/New_York", "America/Detroit", "America/Montreal", "America/Indiana/Indianapolis", "US/Eastern", "Canada/Eastern"]],
    ["AT", ["America/Halifax", "America/Moncton", "America/Glace_Bay", "Canada/Atlantic"]],
    ["NT", ["America/St_Johns", "Canada/Newfoundland"]],
    ["AKT", ["America/Anchorage", "US/Alaska"]],
    ["HT", ["Pacific/Honolulu", "US/Hawaii"]],
    ["UTC", ["UTC", "Etc/UTC", "Etc/GMT", "Etc/GMT+0", "Etc/GMT-0", "GMT"]]
  ];
  const map = {};
  for (const [short, zones] of groups) {
    for (const z of zones) map[z] = short;
  }
  return map;
})();
var bcYmdFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: BC_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit"
});
var bcClockFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: BC_TIME_ZONE,
  hour: "numeric",
  minute: "2-digit",
  hour12: true
});
var laOffsetFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Los_Angeles",
  timeZoneName: "shortOffset"
});
var humanDateFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric"
});
var formatterCache = /* @__PURE__ */ new Map([
  [`ymd|${BC_TIME_ZONE}`, bcYmdFormatter],
  [`clock|${BC_TIME_ZONE}`, bcClockFormatter]
]);

// packages/edge-core/src/format.ts
function formatCanonicalPickToken(rawPick) {
  const clean = String(rawPick ?? "").trim();
  if (!clean) return "";
  const low = clean.toLowerCase();
  if (low === "over" || low === "overs" || low === "o" || low === "yes" || low === "atgs" || low === "anytime") {
    return "OVER";
  }
  if (low === "under" || low === "unders" || low === "u" || low === "no") {
    return "UNDER";
  }
  if (low === "ml" || low === "moneyline" || low === "money line") {
    return "ML";
  }
  return clean.toUpperCase();
}
function formatPropParts(rawMarket, rawPick, rawLine) {
  const mktTrim = String(rawMarket ?? "").trim();
  const market = mktTrim || "Prop";
  const pick = formatCanonicalPickToken(rawPick);
  const line = rawLine === null || rawLine === void 0 ? "" : String(rawLine).trim();
  if (market.toLowerCase() === "moneyline" && (pick === "ML" || pick === "MONEYLINE")) {
    return { market: "Moneyline", pick: "", line };
  }
  return { market, pick, line };
}
function formatPropExpression(rawMarket, rawPick, rawLine) {
  const { market, pick, line } = formatPropParts(rawMarket, rawPick, rawLine);
  return [market, pick, line].filter(Boolean).join(" ");
}

// packages/betslip/src/ui/dom.ts
function h(doc, tag, attrs = {}, children = []) {
  const node = doc.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (value === false || value === null || value === void 0) continue;
    node.setAttribute(name, value === true ? "" : String(value));
  }
  for (const child of children) {
    if (child === null || child === void 0 || child === false) continue;
    node.append(child);
  }
  return node;
}

// packages/betslip/src/live-sweat/codec.ts
function base64UrlToBytes(b64url) {
  const b64 = b64url.trim().replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - b64.length % 4) % 4;
  const padded = b64 + "=".repeat(padLen);
  const bin = atob(padded);
  const buf = new ArrayBuffer(bin.length);
  const out = new Uint8Array(buf);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}
function fromWireSweatEnvelope(raw, allowEmptyGroups = false) {
  if (typeof raw !== "object" || raw === null) return null;
  const parsed = raw;
  if (parsed.v !== 1 || !Array.isArray(parsed.g)) return null;
  const hideStakes = parsed.h === 1;
  const groups = [];
  for (const gt of parsed.g) {
    if (!Array.isArray(gt) || gt.length < 7 || !Array.isArray(gt[6])) continue;
    const items = [];
    for (const it of gt[6]) {
      if (!Array.isArray(it) || it.length < 8) continue;
      const rawCode = it[8];
      const settledGrade = rawCode === "W" ? "WIN" : rawCode === "L" ? "LOSS" : rawCode === "P" ? "PUSH" : void 0;
      const settledResult = typeof it[9] === "string" && it[9].trim() ? it[9].trim() : void 0;
      const rawMaxEdgeRank = Number(it[10]);
      const maxEdgeRank = Number.isFinite(rawMaxEdgeRank) && rawMaxEdgeRank >= 1 ? Math.round(rawMaxEdgeRank) : void 0;
      const rawMaxEdgeTotal = Number(it[11]);
      const maxEdgeEventTotal = maxEdgeRank !== void 0 && Number.isFinite(rawMaxEdgeTotal) && rawMaxEdgeTotal >= 1 ? Math.round(rawMaxEdgeTotal) : void 0;
      items.push({
        player: String(it[0] ?? ""),
        team: String(it[1] ?? ""),
        market: String(it[2] ?? "Prop"),
        pick: String(it[3] ?? "OVER"),
        line: String(it[4] ?? ""),
        odds: Number(it[5]) || 0,
        stake: hideStakes ? 0 : Math.max(0, Number(it[6]) || 0),
        isPaper: it[7] === 1,
        ...settledGrade ? { settledGrade } : {},
        ...settledGrade && settledResult ? { settledResult } : {},
        ...maxEdgeRank !== void 0 ? { maxEdgeRank } : {},
        ...maxEdgeEventTotal !== void 0 ? { maxEdgeEventTotal } : {}
      });
    }
    if (items.length > 0) {
      groups.push({
        league: String(gt[0] ?? ""),
        gameDate: String(gt[1] ?? ""),
        awayTeam: String(gt[2] ?? ""),
        homeTeam: String(gt[3] ?? ""),
        startTime: String(gt[4] ?? ""),
        gameId: String(gt[5] ?? ""),
        items
      });
    }
  }
  if (!allowEmptyGroups && groups.length === 0) return null;
  return {
    version: 1,
    title: typeof parsed.t === "string" && parsed.t.trim() ? parsed.t.trim() : "VectorLine Live Sweat",
    hideStakes,
    groups
  };
}
function extractFragmentParams(hashOrUrl) {
  const raw = String(hashOrUrl || "").trim();
  if (!raw) return null;
  const hashIdx = raw.indexOf("#");
  const fragment = (hashIdx >= 0 ? raw.slice(hashIdx + 1) : raw.replace(/^#/, "")).trim();
  if (!fragment) return null;
  return new URLSearchParams(fragment);
}
function extractLiveSweatSyncKey(hashOrUrl) {
  const params = extractFragmentParams(hashOrUrl);
  const key = params?.get("k")?.trim() ?? "";
  return key.length >= 16 ? key : null;
}
function decodeLiveSweatHash(hashOrUrl) {
  const params = extractFragmentParams(hashOrUrl);
  const token = params?.get("s") ?? "";
  if (!token) return null;
  try {
    const bytes = base64UrlToBytes(token);
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    return fromWireSweatEnvelope(parsed);
  } catch {
    return null;
  }
}
async function decodeLiveSweatHashAsync(hashOrUrl) {
  const syncDecoded = decodeLiveSweatHash(hashOrUrl);
  if (syncDecoded) return syncDecoded;
  const params = extractFragmentParams(hashOrUrl);
  const zToken = params?.get("z") ?? "";
  if (!zToken || typeof DecompressionStream !== "function") return null;
  try {
    const compressed = base64UrlToBytes(zToken);
    const ds = new DecompressionStream("deflate-raw");
    const writer = ds.writable.getWriter();
    await writer.write(compressed);
    await writer.close();
    const text = await new Response(ds.readable).text();
    return fromWireSweatEnvelope(JSON.parse(text));
  } catch {
    return null;
  }
}
async function decryptLiveSweatEnvelope(envelope, keyB64Url, subtle = globalThis.crypto.subtle) {
  if (typeof envelope !== "object" || envelope === null) return null;
  const env = envelope;
  if (env.v !== 1 || typeof env.iv !== "string" || typeof env.ct !== "string") return null;
  try {
    const keyBytes = base64UrlToBytes(keyB64Url);
    if (keyBytes.byteLength !== 16 && keyBytes.byteLength !== 32) return null;
    const cryptoKey = await subtle.importKey("raw", keyBytes, { name: "AES-GCM" }, false, ["decrypt"]);
    const plainBuf = await subtle.decrypt(
      { name: "AES-GCM", iv: base64UrlToBytes(env.iv) },
      cryptoKey,
      base64UrlToBytes(env.ct)
    );
    const parsed = JSON.parse(new TextDecoder().decode(plainBuf));
    return fromWireSweatEnvelope(parsed, true);
  } catch {
    return null;
  }
}

// packages/betslip/src/live-sweat/evaluator.ts
var TEAM_MARKETS = /* @__PURE__ */ new Set(["MONEYLINE", "ML", "SPREAD", "PUCK LINE", "RUN LINE", "POINT SPREAD", "TOTAL", "GAME TOTAL"]);
var PACE_SAFETY_MARGIN = 0.16;
function resolveRemainingFraction(matchup) {
  if (matchup.state === "PRE") return 1;
  if (matchup.state === "FINAL") return 0;
  if (typeof matchup.remainingFraction === "number" && Number.isFinite(matchup.remainingFraction)) {
    return Math.min(1, Math.max(0, matchup.remainingFraction));
  }
  return matchup.isLateGame ? 0.2 : 2 / 3;
}
function evaluateLivePaceStatus(current, line, isUnder, state, remainingFraction) {
  if (state === "PRE") return "PRE_GAME";
  if (!isUnder && current > line) return "CASHED";
  if (isUnder && current > line) return "BUSTED";
  if (state === "FINAL") {
    if (current === line) return "PUSH_VOID";
    return isUnder ? "CASHED" : "BUSTED";
  }
  const r = Math.min(1, Math.max(0, remainingFraction));
  const projected = current + line * r;
  const cushion = isUnder ? line - projected : projected - line;
  return cushion >= PACE_SAFETY_MARGIN - 1e-9 ? "ON_PACE" : "SWEAT";
}
function canonicalSweatMarketKey(rawMarket) {
  const clean = String(rawMarket || "Prop").trim().toUpperCase();
  if (clean === "SHOTS" || clean === "SHOTS ON GOAL" || clean === "PLAYER SHOTS ON GOAL") return "SOG";
  if (clean === "PTS" || clean === "PLAYER POINTS") return "POINTS";
  if (clean === "AST" || clean === "PLAYER ASSISTS") return "ASSISTS";
  if (clean === "GOAL" || clean === "ANYTIME GOAL" || clean === "ATGS" || clean === "GOALSCORER") return "GOALS";
  if (clean === "GOALIE SAVES" || clean === "TOTAL SAVES") return "SAVES";
  if (clean === "BLOCKED SHOTS" || clean === "BS") return "BLOCKS";
  if (clean === "REB" || clean === "TOTAL REBOUNDS") return "REBOUNDS";
  if (clean === "3PM" || clean === "THREES" || clean === "MADE THREES") return "THREES";
  if (clean === "PTS+REB+AST") return "PRA";
  if (clean === "PASS YARDS" || clean === "PASSING YDS") return "PASSING YARDS";
  if (clean === "RUSH YARDS" || clean === "RUSHING YDS") return "RUSHING YARDS";
  if (clean === "REC YARDS" || clean === "RECEIVING YDS") return "RECEIVING YARDS";
  if (clean === "ML") return "MONEYLINE";
  if (clean === "PUCK LINE" || clean === "RUN LINE" || clean === "POINT SPREAD") return "SPREAD";
  if (clean === "GAME TOTAL" || clean === "OVER/UNDER") return "TOTAL";
  return clean;
}
function findMatchupForGroup(grp, candidates) {
  const away = grp.awayTeam.toUpperCase();
  const home = grp.homeTeam.toUpperCase();
  if (away && home) {
    const exact = candidates.find(
      (m) => m.awayTeam === away && m.homeTeam === home || m.awayTeam === home && m.homeTeam === away
    );
    if (exact) return exact;
  }
  const teamHint = (away || home || grp.items[0]?.team || "").toUpperCase();
  if (teamHint) {
    const byTeam = candidates.find((m) => m.awayTeam === teamHint || m.homeTeam === teamHint);
    if (byTeam) return byTeam;
  }
  return null;
}
function computeRealizedPnl(item, status, hideStakes) {
  if (hideStakes || item.isPaper || item.stake <= 0) return 0;
  if (status === "CASHED") {
    const netDec = item.odds !== 0 ? americanToNetDecimal(item.odds) : 100 / 110;
    return Math.round(item.stake * netDec * 100) / 100;
  }
  if (status === "BUSTED") return -Math.round(item.stake * 100) / 100;
  return 0;
}
function evaluateTeamWager(index, item, matchup, mktKey, hideStakes) {
  const away = matchup.awayScore ?? 0;
  const home = matchup.homeScore ?? 0;
  const totalScore = away + home;
  const sideUpper = item.pick.toUpperCase();
  const lineNum = Number(item.line);
  if (matchup.state === "PRE") {
    return {
      index,
      item,
      status: "PRE_GAME",
      statusBadge: "⏳ PRE-GAME",
      currentStat: null,
      statHeadline: "0 – 0",
      statDetail: matchup.clockLabel || "Scheduled",
      realizedCashPnl: 0
    };
  }
  const teamAbbr = item.team.toUpperCase();
  const isHome = teamAbbr === matchup.homeTeam;
  const teamScore = isHome ? home : away;
  const oppScore = isHome ? away : home;
  const scoreSummary = `${matchup.awayTeam} ${away} – ${matchup.homeTeam} ${home}`;
  if (mktKey === "TOTAL" && Number.isFinite(lineNum)) {
    const isUnder = sideUpper === "UNDER";
    const status2 = evaluateLivePaceStatus(
      totalScore,
      lineNum,
      isUnder,
      matchup.state,
      resolveRemainingFraction(matchup)
    );
    return {
      index,
      item,
      status: status2,
      statusBadge: badgeForStatus(status2),
      currentStat: totalScore,
      statHeadline: `${totalScore} Total`,
      statDetail: scoreSummary,
      realizedCashPnl: computeRealizedPnl(item, status2, hideStakes)
    };
  }
  const margin = mktKey === "SPREAD" && Number.isFinite(lineNum) ? teamScore + lineNum - oppScore : teamScore - oppScore;
  let status = "ON_PACE";
  if (matchup.state === "FINAL") {
    status = margin > 0 ? "CASHED" : margin < 0 ? "BUSTED" : "PUSH_VOID";
  } else if (Math.abs(margin) <= 1 && matchup.isLateGame) {
    status = "SWEAT";
  }
  return {
    index,
    item,
    status,
    statusBadge: badgeForStatus(status),
    currentStat: teamScore,
    statHeadline: scoreSummary,
    statDetail: matchup.clockLabel,
    realizedCashPnl: computeRealizedPnl(item, status, hideStakes)
  };
}
function badgeForStatus(status) {
  switch (status) {
    case "CASHED":
      return "✅ CASHED";
    case "BUSTED":
      return "❌ BUSTED";
    case "SWEAT":
      return "🟡 SWEAT";
    case "ON_PACE":
      return "🟢 ON PACE";
    case "PRE_GAME":
      return "⏳ PRE-GAME";
    case "PUSH_VOID":
      return "➖ VOID / PUSH";
    case "UNMATCHED":
      return "⚪ UNLISTED";
  }
}
var SETTLED_UNIT_EXPAND = {
  AST: "Assists",
  PTS: "Points",
  G: "Goals",
  SV: "Saves",
  REB: "Rebounds",
  BS: "Blocks"
};
function normalizeSettledStatHeadline(rawResult) {
  const clean = String(rawResult || "").trim();
  if (!clean) return "";
  const m = /^(-?\d+(?:\.\d+)?)\s+(AST|PTS|G|SV|REB|BS)$/i.exec(clean);
  if (!m) return clean;
  const expanded = SETTLED_UNIT_EXPAND[m[2].toUpperCase()];
  return expanded ? `${m[1]} ${expanded}` : clean;
}
function settledGradeToStatus(grade) {
  if (grade === "WIN") return "CASHED";
  if (grade === "LOSS") return "BUSTED";
  if (grade === "PUSH") return "PUSH_VOID";
  return null;
}
function evaluatePlayerProp(index, item, matchup, allDateMatchups, mktKey, hideStakes) {
  const itemTeam = item.team.trim().toUpperCase();
  const belongsToMatchupTeam = Boolean(matchup && itemTeam) && (itemTeam === matchup.awayTeam.toUpperCase() || itemTeam === matchup.homeTeam.toUpperCase());
  if (matchup?.state === "PRE" && (belongsToMatchupTeam || !itemTeam)) {
    return {
      index,
      item,
      status: "PRE_GAME",
      statusBadge: "⏳ PRE-GAME",
      currentStat: 0,
      statHeadline: `0 ${item.market}`,
      statDetail: matchup.clockLabel || "Pre-Game",
      realizedCashPnl: 0
    };
  }
  let activeMatchup = matchup;
  let hit = activeMatchup && activeMatchup.state !== "PRE" ? activeMatchup.findPlayer(item.player, item.team) ?? activeMatchup.findPlayer(item.player, "") ?? null : null;
  if (!hit) {
    for (const other of allDateMatchups) {
      if (other === activeMatchup || other.state === "PRE") continue;
      const crossHit = (itemTeam ? other.findPlayer(item.player, item.team) : null) ?? (!belongsToMatchupTeam ? other.findPlayer(item.player, "") : null);
      if (crossHit) {
        activeMatchup = other;
        hit = crossHit;
        break;
      }
    }
  }
  if (!activeMatchup || activeMatchup.state === "PRE") {
    return {
      index,
      item,
      status: "PRE_GAME",
      statusBadge: "⏳ PRE-GAME",
      currentStat: 0,
      statHeadline: `0 ${item.market}`,
      statDetail: activeMatchup?.clockLabel || "Pre-Game",
      realizedCashPnl: 0
    };
  }
  if (!hit) {
    const status2 = activeMatchup.state === "FINAL" ? "PUSH_VOID" : "UNMATCHED";
    return {
      index,
      item,
      status: status2,
      statusBadge: status2 === "PUSH_VOID" ? "➖ DNP / VOID" : "⚪ NOT IN LINEUP",
      currentStat: null,
      statHeadline: "—",
      statDetail: activeMatchup.state === "FINAL" ? "Did not dress in final boxscore (refund/void)" : "Not yet listed in active game boxscore",
      realizedCashPnl: 0
    };
  }
  const statVal = hit.statsByMarket[mktKey];
  const lineNum = item.line !== "" ? Number(item.line) : 0.5;
  if (statVal === void 0 || !Number.isFinite(lineNum)) {
    return {
      index,
      item,
      status: "ON_PACE",
      statusBadge: "🟢 LIVE",
      currentStat: null,
      statHeadline: item.market,
      statDetail: hit.summaryText,
      realizedCashPnl: 0
    };
  }
  const isUnder = item.pick.toUpperCase() === "UNDER";
  const status = evaluateLivePaceStatus(
    statVal,
    lineNum,
    isUnder,
    activeMatchup.state,
    resolveRemainingFraction(activeMatchup)
  );
  return {
    index,
    item,
    status,
    statusBadge: badgeForStatus(status),
    currentStat: statVal,
    statHeadline: `${statVal} ${item.market}`,
    statDetail: hit.summaryText,
    realizedCashPnl: computeRealizedPnl(item, status, hideStakes)
  };
}
function evaluateLiveSweat(payload, matchupsByLeagueDate) {
  let index = 1;
  let cashedCount = 0;
  let bustedCount = 0;
  let sweatCount = 0;
  let liveOnPaceCount = 0;
  let preGameCount = 0;
  let pushVoidCount = 0;
  let totalCashRisk = 0;
  let activeCashRisk = 0;
  let realizedCashPnl = 0;
  const groups = payload.groups.map((grp) => {
    const key = `${grp.league.toUpperCase()}|${grp.gameDate}`;
    const dateMatchups = matchupsByLeagueDate.get(key) ?? [];
    const matchup = findMatchupForGroup(grp, dateMatchups);
    const allItemsSettled = grp.items.length > 0 && grp.items.every((it) => Boolean(it.settledGrade));
    const state = matchup?.state ?? (allItemsSettled ? "FINAL" : "PRE");
    const clockLabel = matchup?.clockLabel || (allItemsSettled ? "Final" : grp.startTime || "Scheduled");
    const wagers = grp.items.map((item) => {
      const mktKey = canonicalSweatMarketKey(item.market);
      const rawEv = matchup && TEAM_MARKETS.has(mktKey) ? evaluateTeamWager(index++, item, matchup, mktKey, payload.hideStakes) : evaluatePlayerProp(index++, item, matchup, dateMatchups, mktKey, payload.hideStakes);
      const settledStatus = settledGradeToStatus(item.settledGrade);
      let ev = rawEv;
      if (settledStatus !== null) {
        const hasLiveBoxscoreStat = rawEv.currentStat !== null && rawEv.status !== "PRE_GAME";
        const normalizedSettled = normalizeSettledStatHeadline(item.settledResult);
        const fallbackHeadline = normalizedSettled || (settledStatus === "CASHED" ? "Settled WIN" : settledStatus === "BUSTED" ? "Settled LOSS" : "Settled PUSH");
        ev = {
          ...rawEv,
          status: settledStatus,
          statusBadge: badgeForStatus(settledStatus),
          statHeadline: hasLiveBoxscoreStat ? rawEv.statHeadline : fallbackHeadline,
          statDetail: hasLiveBoxscoreStat ? rawEv.statDetail : "Settled in Wager Tracker",
          realizedCashPnl: computeRealizedPnl(item, settledStatus, payload.hideStakes)
        };
      }
      if (!item.isPaper && item.stake > 0 && !payload.hideStakes) {
        totalCashRisk += item.stake;
        if (ev.status !== "CASHED" && ev.status !== "BUSTED" && ev.status !== "PUSH_VOID") {
          activeCashRisk += item.stake;
        }
      }
      realizedCashPnl += ev.realizedCashPnl;
      if (ev.status === "CASHED") cashedCount += 1;
      else if (ev.status === "BUSTED") bustedCount += 1;
      else if (ev.status === "SWEAT") sweatCount += 1;
      else if (ev.status === "PRE_GAME") preGameCount += 1;
      else if (ev.status === "PUSH_VOID") pushVoidCount += 1;
      else liveOnPaceCount += 1;
      return ev;
    });
    const resolvedGroup = matchup ? {
      ...grp,
      awayTeam: matchup.awayTeam || grp.awayTeam,
      homeTeam: matchup.homeTeam || grp.homeTeam
    } : grp;
    return {
      group: resolvedGroup,
      state,
      awayScore: matchup?.awayScore ?? null,
      homeScore: matchup?.homeScore ?? null,
      clockLabel,
      wagers
    };
  });
  return {
    title: payload.title,
    hideStakes: payload.hideStakes,
    groups,
    summary: {
      totalCount: index - 1,
      cashedCount,
      bustedCount,
      sweatCount,
      liveOnPaceCount,
      preGameCount,
      pushVoidCount,
      totalCashRisk: Math.round(totalCashRisk * 100) / 100,
      activeCashRisk: Math.round(activeCashRisk * 100) / 100,
      realizedCashPnl: Math.round(realizedCashPnl * 100) / 100
    }
  };
}

// packages/betslip/src/live-sweat/notifications.ts
var SETTLED_NOTIFICATION_OPTIONS = [
  { value: "off", label: "🔕 Alerts: Off" },
  { value: "all", label: "🔔 Notify: Every Settled" },
  { value: "win_only", label: "✅ Notify: Wins Only" },
  { value: "loss_only", label: "❌ Notify: Losses Only" },
  { value: "other_only", label: "➖ Notify: Push / Void Only" }
];
function isSettledNotificationMode(val) {
  return val === "off" || val === "all" || val === "win_only" || val === "loss_only" || val === "other_only";
}
function toTerminalOutcome(status) {
  if (status === "CASHED") return "WIN";
  if (status === "BUSTED") return "LOSS";
  if (status === "PUSH_VOID") return "OTHER";
  return null;
}
function matchesSettledNotificationMode(outcome, mode) {
  if (mode === "off") return false;
  if (mode === "all") return true;
  if (mode === "win_only") return outcome === "WIN";
  if (mode === "loss_only") return outcome === "LOSS";
  return outcome === "OTHER";
}
var MODE_STORAGE_KEY = "vl_sweat_notify_mode";
var SEEN_STORAGE_KEY = "vl_sweat_notified_map_v1";
function createBrowserNotifierHost(win) {
  const getNotifCtor = () => {
    const ctor = win.Notification;
    return typeof ctor === "function" ? ctor : null;
  };
  return {
    getPermission() {
      const ctor = getNotifCtor();
      return ctor ? ctor.permission : "unsupported";
    },
    async requestPermission() {
      const ctor = getNotifCtor();
      if (!ctor || typeof ctor.requestPermission !== "function") return "unsupported";
      try {
        return await ctor.requestPermission();
      } catch {
        return ctor.permission;
      }
    },
    async show(title, body, tag) {
      const ctor = getNotifCtor();
      if (!ctor || ctor.permission !== "granted") return false;
      try {
        const nav = win.navigator;
        nav.vibrate?.([120, 60, 120]);
      } catch {
      }
      try {
        if ("serviceWorker" in win.navigator && win.navigator.serviceWorker) {
          const reg = await win.navigator.serviceWorker.getRegistration();
          if (reg && typeof reg.showNotification === "function") {
            await reg.showNotification(title, { body, tag });
            return true;
          }
        }
      } catch {
      }
      try {
        new ctor(title, { body, tag });
        return true;
      } catch {
        return false;
      }
    },
    readStorage(key) {
      try {
        return win.localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    writeStorage(key, value) {
      try {
        win.localStorage.setItem(key, value);
      } catch {
      }
    }
  };
}
function wagerSignature(gameDate, w) {
  const it = w.item;
  return `${gameDate}|${it.team}|${it.player.toLowerCase()}|${it.market.toUpperCase()}|${it.pick.toUpperCase()}|${it.line}`;
}
function formatAlertCopy(w, outcome, hideStakes) {
  const it = w.item;
  const prefix = outcome === "WIN" ? "✅ CASHED" : outcome === "LOSS" ? "❌ BUSTED" : "➖ VOID / PUSH";
  const teamTag = it.team ? ` (${it.team})` : "";
  const title = `${prefix} • ${it.player}${teamTag}`;
  const propExpr = formatPropExpression(it.market, it.pick, it.line);
  let pnlPart = "";
  if (!hideStakes && !it.isPaper && w.realizedCashPnl !== 0) {
    const abs = Math.abs(w.realizedCashPnl).toFixed(2);
    pnlPart = w.realizedCashPnl > 0 ? ` • +$${abs}` : ` • -$${abs}`;
  }
  const body = `${propExpr} → ${w.statHeadline} (${w.statDetail})${pnlPart}`;
  return { title, body };
}
var SettledBetNotifier = class {
  constructor(host, onDispatched) {
    this.host = host;
    this.onDispatched = onDispatched;
    const savedMode = host.readStorage(MODE_STORAGE_KEY);
    this.mode = isSettledNotificationMode(savedMode) ? savedMode : "off";
    const rawSeen = host.readStorage(SEEN_STORAGE_KEY);
    if (rawSeen) {
      try {
        const parsed = JSON.parse(rawSeen);
        for (const [k, v] of Object.entries(parsed)) {
          if (v === "WIN" || v === "LOSS" || v === "OTHER") {
            this.notifiedOutcomes.set(k, v);
            this.observedSignatures.add(k);
          }
        }
      } catch {
      }
    }
  }
  host;
  onDispatched;
  mode;
  observedSignatures = /* @__PURE__ */ new Set();
  notifiedOutcomes = /* @__PURE__ */ new Map();
  getMode() {
    return this.mode;
  }
  async setMode(next) {
    this.mode = next;
    this.host.writeStorage(MODE_STORAGE_KEY, next);
    if (next === "off") {
      return { mode: next, permission: this.host.getPermission() };
    }
    let perm = this.host.getPermission();
    if (perm === "default") {
      perm = await this.host.requestPermission();
    }
    return { mode: next, permission: perm };
  }
  /**
   * Processes a freshly evaluated card:
   * - First time a wager signature is seen while ALREADY terminal -> records baseline without spamming.
   * - First time seen while non-terminal (`PRE_GAME` / `ON_PACE` / `SWEAT`) -> marks observed so a later
   *   transition to `WIN` / `LOSS` / `OTHER` triggers a notification.
   */
  async processEvaluatedCard(card) {
    const fired = [];
    let dirty = false;
    for (const grp of card.groups) {
      for (const w of grp.wagers) {
        const sig = wagerSignature(grp.group.gameDate, w);
        const outcome = toTerminalOutcome(w.status);
        const wasObserved = this.observedSignatures.has(sig);
        const priorNotified = this.notifiedOutcomes.get(sig);
        if (!wasObserved) {
          this.observedSignatures.add(sig);
          if (outcome !== null) {
            this.notifiedOutcomes.set(sig, outcome);
            dirty = true;
          }
          continue;
        }
        if (outcome !== null && priorNotified !== outcome) {
          this.notifiedOutcomes.set(sig, outcome);
          dirty = true;
          if (matchesSettledNotificationMode(outcome, this.mode)) {
            const { title, body } = formatAlertCopy(w, outcome, card.hideStakes);
            await this.host.show(title, body, `vl-settled-${sig}`);
            const item = { signature: sig, outcome, title, body };
            fired.push(item);
            this.onDispatched?.(item);
          }
        }
      }
    }
    if (dirty) {
      const entries = Array.from(this.notifiedOutcomes.entries()).slice(-250);
      this.host.writeStorage(SEEN_STORAGE_KEY, JSON.stringify(Object.fromEntries(entries)));
    }
    return fired;
  }
  /** Emits settled notifications for newly auto-graded wagers inside the main Companion PWA (`index.html`). */
  async notifyNewlySettledLedgerWagers(settledWagers, hideStakes = false) {
    if (this.mode === "off" || settledWagers.length === 0) return [];
    const fired = [];
    for (const w of settledWagers) {
      if (!w.grade || w.grade === "OPEN") continue;
      const outcome = w.grade === "WIN" ? "WIN" : w.grade === "LOSS" ? "LOSS" : "OTHER";
      if (!matchesSettledNotificationMode(outcome, this.mode)) continue;
      const prefix = outcome === "WIN" ? "✅ CASHED" : outcome === "LOSS" ? "❌ BUSTED" : "➖ VOID / PUSH";
      const teamTag = w.team ? ` (${w.team})` : "";
      const title = `${prefix} • ${w.player}${teamTag}`;
      const propExpr = formatPropExpression(w.market, w.pick, w.line);
      const statPart = w.resultStat ? ` → ${w.resultStat}` : "";
      let pnlPart = "";
      if (!hideStakes && w.kind === "cash" && typeof w.netPnl === "number" && w.netPnl !== 0) {
        const abs = Math.abs(w.netPnl).toFixed(2);
        pnlPart = w.netPnl > 0 ? ` • +$${abs}` : ` • -$${abs}`;
      }
      const body = `${propExpr}${statPart}${pnlPart}`;
      const sig = `ledger|${w.player}|${w.market}|${w.pick}|${w.line}`;
      await this.host.show(title, body, `vl-settled-${sig}`);
      const alert = { signature: sig, outcome, title, body };
      fired.push(alert);
      this.onDispatched?.(alert);
    }
    return fired;
  }
};

// packages/betslip/src/live-sweat/view.ts
var SAVED_SYNC_KEY_STORAGE = "vl_live_sweat_sync_key";
var DEFAULT_LIVE_SWEAT_LOGO_URL = "./icons/icon-48.png";
function formatClockStamp(at) {
  return at.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: "2-digit" });
}
function formatSignedCurrency(val) {
  const abs = Math.abs(val).toFixed(2);
  if (val > 0) return `+$${abs}`;
  if (val < 0) return `-$${abs}`;
  return "$0.00";
}
var LIVE_STATUS_TOOLTIPS = {
  CASHED: "Line clinched (or settled Win).",
  BUSTED: "Cannot win from current/final score.",
  ON_PACE: "Ahead of required game pace.",
  SWEAT: "Behind pace or near Under bust limit.",
  PRE_GAME: "Awaiting puck drop."
};
function renderLiveSweatMaxEdgeBadge(doc, it, brandLogoUrl, brandMonogram) {
  if (typeof it.maxEdgeRank !== "number" || !Number.isFinite(it.maxEdgeRank) || it.maxEdgeRank < 1) {
    return null;
  }
  const rank = Math.round(it.maxEdgeRank);
  const total = typeof it.maxEdgeEventTotal === "number" && Number.isFinite(it.maxEdgeEventTotal) && it.maxEdgeEventTotal >= 1 ? Math.round(it.maxEdgeEventTotal) : void 0;
  const totalSuffix = total ? ` of ${total}` : "";
  const ariaLabel = `MaximumEdge Best Bet #${rank}${totalSuffix}`;
  const tipText = `MaximumEdge #${rank}${totalSuffix} — Event Best Bet.`;
  const badgeEl = h(
    doc,
    "span",
    {
      class: "vls-max-edge-badge",
      role: "img",
      "aria-label": ariaLabel,
      "data-vls-max-edge": String(rank),
      "data-vls-tip": tipText
    },
    []
  );
  if (brandLogoUrl) {
    const img = h(doc, "img", {
      class: "vls-max-edge-img",
      src: brandLogoUrl,
      alt: "",
      width: 18,
      height: 18,
      decoding: "async"
    });
    img.addEventListener("error", () => {
      badgeEl.replaceChildren(h(doc, "span", { class: "vls-max-edge-monogram" }, [brandMonogram || "VL"]));
    });
    badgeEl.appendChild(img);
  } else {
    badgeEl.appendChild(h(doc, "span", { class: "vls-max-edge-monogram" }, [brandMonogram || "VL"]));
  }
  return badgeEl;
}
function renderWagerRow(doc, w, hideStakes, brandLogoUrl, brandMonogram) {
  const it = w.item;
  const oddsStr = it.odds !== 0 ? ` (${formatSignedOdds(it.odds, { zeroAsBlank: true })})` : "";
  const propExpr = formatPropExpression(it.market, it.pick, it.line);
  const teamPart = it.team ? ` (${it.team})` : "";
  const paperPart = it.isPaper ? " [PAPER]" : "";
  const maxEdgeBadge = renderLiveSweatMaxEdgeBadge(doc, it, brandLogoUrl, brandMonogram);
  let stakePart = "";
  if (!hideStakes && it.stake > 0 && it.odds !== 0) {
    const toWin = it.stake * americanToNetDecimal(it.odds);
    stakePart = `${it.isPaper ? "Paper $" : "$"}${it.stake.toFixed(2)} → $${toWin.toFixed(2)}`;
  }
  return h(
    doc,
    "li",
    { class: `vls-wager vls-status-${w.status.toLowerCase()}` },
    [
      h(doc, "div", { class: "vls-wager-top" }, [
        h(
          doc,
          "span",
          {
            class: `vls-badge vls-badge-${w.status.toLowerCase()}`,
            "data-vls-tip": LIVE_STATUS_TOOLTIPS[w.status] ?? "Live wager status."
          },
          [w.statusBadge]
        ),
        h(
          doc,
          "span",
          {
            class: "vls-stat-pill",
            "data-vls-tip": "Current live stat vs. line.",
            "data-vls-tip-align": "end"
          },
          [w.statHeadline]
        )
      ]),
      h(doc, "div", { class: "vls-wager-title" }, [
        `${w.index}. `,
        maxEdgeBadge,
        `${it.player}${teamPart} — ${propExpr}${oddsStr}${paperPart}`
      ]),
      h(doc, "div", { class: "vls-wager-meta" }, [
        h(doc, "span", { class: "vls-stat-detail" }, [w.statDetail]),
        stakePart ? h(doc, "span", { class: "vls-stake" }, [stakePart]) : null
      ])
    ]
  );
}
function renderGroupCard(doc, grp, hideStakes, brandLogoUrl, brandMonogram) {
  const g = grp.group;
  const matchupTitle = g.awayTeam && g.homeTeam ? `${g.awayTeam} @ ${g.homeTeam}` : g.awayTeam || g.homeTeam || `${g.league} Matchup`;
  const scoreText = grp.state === "PRE" || grp.awayScore === null || grp.homeScore === null ? g.startTime || "Pre-Game" : `${g.awayTeam} ${grp.awayScore} – ${g.homeTeam} ${grp.homeScore}`;
  const stateClass = grp.state.toLowerCase();
  return h(doc, "section", { class: `vls-card vls-game-${stateClass}` }, [
    h(doc, "header", { class: "vls-card-head" }, [
      h(doc, "div", {}, [
        h(doc, "span", { class: "vls-league-tag" }, [g.league]),
        h(doc, "strong", { class: "vls-matchup" }, [matchupTitle])
      ]),
      h(doc, "div", { class: "vls-score-wrap" }, [
        h(doc, "span", { class: "vls-score" }, [scoreText]),
        h(doc, "span", { class: `vls-clock vls-clock-${stateClass}` }, [grp.clockLabel])
      ])
    ]),
    h(
      doc,
      "ul",
      { class: "vls-list", "aria-label": `${matchupTitle} wagers` },
      grp.wagers.map((w) => renderWagerRow(doc, w, hideStakes, brandLogoUrl, brandMonogram))
    )
  ]);
}
function renderSummaryBar(doc, card) {
  const s = card.summary;
  const chips = [
    h(doc, "div", { class: "vls-kpi vls-kpi-cashed" }, [
      h(doc, "span", { class: "vls-kpi-val" }, [String(s.cashedCount)]),
      h(doc, "span", { class: "vls-kpi-lbl" }, ["✅ Cashed"])
    ]),
    h(doc, "div", { class: "vls-kpi vls-kpi-busted" }, [
      h(doc, "span", { class: "vls-kpi-val" }, [String(s.bustedCount)]),
      h(doc, "span", { class: "vls-kpi-lbl" }, ["❌ Busted"])
    ]),
    h(doc, "div", { class: "vls-kpi vls-kpi-sweat" }, [
      h(doc, "span", { class: "vls-kpi-val" }, [String(s.sweatCount)]),
      h(doc, "span", { class: "vls-kpi-lbl" }, ["🟡 Sweat"])
    ]),
    h(doc, "div", { class: "vls-kpi vls-kpi-live" }, [
      h(doc, "span", { class: "vls-kpi-val" }, [String(s.liveOnPaceCount)]),
      h(doc, "span", { class: "vls-kpi-lbl" }, ["🟢 On Pace"])
    ]),
    h(doc, "div", { class: "vls-kpi vls-kpi-pre" }, [
      h(doc, "span", { class: "vls-kpi-val" }, [String(s.preGameCount)]),
      h(doc, "span", { class: "vls-kpi-lbl" }, ["⏳ Pre"])
    ])
  ];
  if (!card.hideStakes && s.totalCashRisk > 0) {
    chips.push(
      h(doc, "div", { class: "vls-kpi vls-kpi-pnl" }, [
        h(doc, "span", { class: "vls-kpi-val" }, [formatSignedCurrency(s.realizedCashPnl)]),
        h(doc, "span", { class: "vls-kpi-lbl" }, [`Realized ($${s.activeCashRisk.toFixed(0)} live)`])
      ])
    );
  }
  return h(doc, "section", { class: "vls-kpis", "aria-label": "Live sweat summary" }, chips);
}
function mountLiveSweatPage(win, container, options) {
  const doc = win.document;
  const now = options.now ?? (() => /* @__PURE__ */ new Date());
  const fetchImpl = options.fetch ?? (win.fetch ? win.fetch.bind(win) : globalThis.fetch.bind(globalThis));
  const pollIntervalMs = options.pollIntervalMs ?? 3e4;
  const liveFeedUrl = options.liveFeedUrl ?? "./live_sweat.json";
  const brandLogoUrl = options.brandLogoUrl !== void 0 ? options.brandLogoUrl : DEFAULT_LIVE_SWEAT_LOGO_URL;
  const brandMonogram = options.brandMonogram ?? "VL";
  const adapterByLeague = /* @__PURE__ */ new Map();
  for (const ad of options.adapters) {
    for (const lg of ad.leagues) {
      adapterByLeague.set(lg.toUpperCase(), ad);
    }
  }
  const notifHost = options.notifierHost ?? createBrowserNotifierHost(win);
  const alertToastBanner = h(doc, "div", { class: "vls-alert-banner", role: "alert" });
  alertToastBanner.hidden = true;
  const notifier = new SettledBetNotifier(notifHost, (alert) => {
    alertToastBanner.hidden = false;
    alertToastBanner.textContent = `${alert.title} — ${alert.body}`;
  });
  const readSavedKey = () => {
    const fromHash = extractLiveSweatSyncKey(win.location.hash);
    if (fromHash) {
      notifHost.writeStorage(SAVED_SYNC_KEY_STORAGE, fromHash);
      return fromHash;
    }
    const stored = notifHost.readStorage(SAVED_SYNC_KEY_STORAGE);
    return stored && stored.length >= 16 ? stored : null;
  };
  let destroyed = false;
  let refreshing = false;
  let pollTimer = null;
  let activeSyncKey = readSavedKey();
  let currentPayload = decodeLiveSweatHash(win.location.hash);
  const titleEl = h(doc, "h1", { class: "vls-title" }, [currentPayload?.title ?? "VectorLine Live Sweat"]);
  const statusEl = h(doc, "p", { class: "vls-updated", role: "status", "aria-live": "polite" }, [
    currentPayload || activeSyncKey ? "Connecting to live boxscore feed..." : "Scan QR code or paste a Live Sweat link below."
  ]);
  const notifySelect = h(
    doc,
    "select",
    { class: "vls-notify-select", "aria-label": "Settled bet notifications" },
    SETTLED_NOTIFICATION_OPTIONS.map((opt) => h(doc, "option", { value: opt.value }, [opt.label]))
  );
  notifySelect.value = notifier.getMode();
  const refreshBtn = h(
    doc,
    "button",
    { type: "button", class: "vls-btn-primary", "aria-label": "Refresh live boxscores" },
    ["↻ Refresh"]
  );
  const autoInput = h(doc, "input", { id: "vls-auto-poll", type: "checkbox" });
  autoInput.checked = true;
  const autoLabel = h(doc, "label", { for: "vls-auto-poll", class: "vls-auto-toggle" }, [
    autoInput,
    h(doc, "span", {}, ["Auto 30s"])
  ]);
  const headerBar = h(doc, "header", { class: "vls-topbar" }, [
    h(doc, "div", { class: "vls-title-col" }, [
      h(doc, "div", { class: "vls-brand" }, ["⚡ VECTORLINE LIVE SWEAT"]),
      titleEl,
      statusEl
    ]),
    h(doc, "div", { class: "vls-controls" }, [notifySelect, autoLabel, refreshBtn])
  ]);
  const bodyRegion = h(doc, "main", { class: "vls-body" });
  const pasteInput = h(doc, "input", {
    type: "url",
    class: "vls-paste-input",
    placeholder: "Paste Live Sweat URL (#k=... or #s=...) here",
    "aria-label": "Live Sweat URL"
  });
  const loadLinkBtn = h(doc, "button", { type: "button", class: "vls-btn-primary" }, ["Load Sweat Card"]);
  const emptyCard = h(doc, "section", { class: "vls-empty" }, [
    h(doc, "p", {}, [
      "Click 📱 Live Sweat inside your VectorLine extension and scan the VL QR code once — new bets added on desktop sync automatically!"
    ]),
    h(doc, "div", { class: "vls-paste-row" }, [pasteInput, loadLinkBtn])
  ]);
  container.replaceChildren(headerBar, alertToastBanner, bodyRegion);
  const renderCard = (card) => {
    doc.title = card.title;
    titleEl.textContent = card.title;
    if (card.groups.length === 0) {
      bodyRegion.replaceChildren(
        h(doc, "section", { class: "vls-empty" }, [
          h(doc, "p", {}, ["Connected to desktop sync — no open wagers right now. Log wagers on desktop and they will appear here automatically."])
        ])
      );
      return;
    }
    bodyRegion.replaceChildren(
      renderSummaryBar(doc, card),
      ...card.groups.map((grp) => renderGroupCard(doc, grp, card.hideStakes, brandLogoUrl, brandMonogram))
    );
  };
  const resolveLatestPayload = async () => {
    const hashSyncKey = extractLiveSweatSyncKey(win.location.hash);
    if (hashSyncKey) {
      activeSyncKey = hashSyncKey;
      notifHost.writeStorage(SAVED_SYNC_KEY_STORAGE, hashSyncKey);
    }
    const fromHash = await decodeLiveSweatHashAsync(win.location.hash);
    if (fromHash) {
      currentPayload = fromHash;
      return fromHash;
    }
    if (activeSyncKey) {
      const sep = liveFeedUrl.includes("?") ? "&" : "?";
      const resp = await fetchImpl(`${liveFeedUrl}${sep}_t=${now().getTime()}`, { cache: "no-store" });
      if (resp.ok) {
        const decrypted = await decryptLiveSweatEnvelope(await resp.json(), activeSyncKey, options.subtleCrypto);
        if (decrypted) {
          currentPayload = decrypted;
          return decrypted;
        }
      }
    }
    return currentPayload;
  };
  const refresh = async () => {
    if (destroyed || refreshing) return;
    refreshing = true;
    refreshBtn.disabled = true;
    refreshBtn.textContent = "⏳ Updating…";
    try {
      const payload = await resolveLatestPayload();
      if (!payload) {
        bodyRegion.replaceChildren(emptyCard);
        if (activeSyncKey) {
          statusEl.textContent = "⏳ Waiting for initial encrypted wager feed on GitHub Pages...";
        }
        return;
      }
      const neededPairs = /* @__PURE__ */ new Map();
      for (const grp of payload.groups) {
        const lg = grp.league.toUpperCase();
        const key = `${lg}|${grp.gameDate}`;
        if (!neededPairs.has(key)) neededPairs.set(key, { league: lg, date: grp.gameDate });
      }
      const fetchedEntries = await Promise.all(
        Array.from(neededPairs.entries()).map(async ([key, req]) => {
          const adapter = adapterByLeague.get(req.league);
          if (!adapter) return [key, []];
          const list = await adapter.fetchMatchupsForDate(req.league, req.date, fetchImpl);
          return [key, list];
        })
      );
      if (destroyed) return;
      const matchupMap = new Map(fetchedEntries);
      const evaluated = evaluateLiveSweat(payload, matchupMap);
      renderCard(evaluated);
      await notifier.processEvaluatedCard(evaluated);
      const syncTag = activeSyncKey ? " • Live-Synced" : "";
      statusEl.textContent = `Updated ${formatClockStamp(now())}${syncTag}`;
    } catch (err) {
      if (!destroyed) {
        statusEl.textContent = `⚠️ Refresh failed (${err instanceof Error ? err.message : String(err)}) — tap Refresh to retry.`;
      }
    } finally {
      refreshing = false;
      refreshBtn.disabled = false;
      refreshBtn.textContent = "↻ Refresh";
    }
  };
  const syncPolling = () => {
    if (pollTimer !== null) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
    const shouldPoll = autoInput.checked || notifier.getMode() !== "off";
    if (!destroyed && shouldPoll && (currentPayload || activeSyncKey)) {
      pollTimer = setInterval(() => {
        if (!doc.hidden || notifier.getMode() !== "off") {
          void refresh();
        }
      }, pollIntervalMs);
    }
  };
  const onVisibilityChange = () => {
    if (!doc.hidden && (currentPayload || activeSyncKey)) {
      void refresh();
    }
  };
  const onHashChange = () => {
    activeSyncKey = readSavedKey();
    syncPolling();
    void refresh();
  };
  notifySelect.addEventListener("change", () => {
    const chosen = isSettledNotificationMode(notifySelect.value) ? notifySelect.value : "off";
    void notifier.setMode(chosen).then(({ mode, permission }) => {
      syncPolling();
      if (mode === "off") {
        statusEl.textContent = "🔕 Settled-bet notifications turned off.";
      } else if (permission === "denied") {
        statusEl.textContent = "⚠️ OS notifications blocked by browser settings — in-app settled banners remain active.";
      } else {
        const label = SETTLED_NOTIFICATION_OPTIONS.find((o) => o.value === mode)?.label ?? mode;
        statusEl.textContent = `${label} active — auto-checking in background.`;
      }
    });
  });
  refreshBtn.addEventListener("click", () => void refresh());
  autoInput.addEventListener("change", syncPolling);
  loadLinkBtn.addEventListener("click", () => {
    const rawLink = pasteInput.value.trim();
    const syncKey = extractLiveSweatSyncKey(rawLink);
    if (syncKey) {
      win.location.hash = `#k=${encodeURIComponent(syncKey)}`;
      activeSyncKey = syncKey;
      notifHost.writeStorage(SAVED_SYNC_KEY_STORAGE, syncKey);
      syncPolling();
      void refresh();
      return;
    }
    void decodeLiveSweatHashAsync(rawLink).then((parsed) => {
      if (!parsed) {
        statusEl.textContent = "⚠️ Could not decode a valid #k=... or #s=... Live Sweat card from that link.";
        return;
      }
      const hashIdx = rawLink.indexOf("#");
      if (hashIdx >= 0) win.location.hash = rawLink.slice(hashIdx);
      currentPayload = parsed;
      syncPolling();
      void refresh();
    });
  });
  win.addEventListener("hashchange", onHashChange);
  doc.addEventListener("visibilitychange", onVisibilityChange);
  if (currentPayload) {
    renderCard(evaluateLiveSweat(currentPayload, /* @__PURE__ */ new Map()));
  }
  if (currentPayload || activeSyncKey) {
    syncPolling();
    void refresh();
  } else {
    bodyRegion.replaceChildren(emptyCard);
  }
  return {
    notifier,
    refresh,
    destroy() {
      destroyed = true;
      if (pollTimer !== null) clearInterval(pollTimer);
      win.removeEventListener("hashchange", onHashChange);
      doc.removeEventListener("visibilitychange", onVisibilityChange);
    }
  };
}

// packages/betslip/src/content-scraper.ts
var TICKET_ID_RE = /(?:bet\s*no\.?\s*#?|ticket\s*#?|bet\s*id\s*:?\s*#?|wager\s*#?|ref(?:erence)?\s*#?)\s*#?([A-Z0-9-]*\d[A-Z0-9-]{3,})/i;
var TICKET_ID_GLOBAL_SOURCE = TICKET_ID_RE.source;

// packages/betslip/src/leagues/player-names.ts
var FIRST_NAME_EQUIVALENT_GROUPS = [
  ["mitch", "mitchell"],
  ["doug", "douglas", "dougie"],
  ["mike", "michael", "mikey", "mick", "mikhail"],
  ["matt", "matthew", "matty", "mathieu", "mattias", "matias"],
  ["alex", "alexander", "alexandre", "alexandar", "alexei", "alexey", "aliaksei", "aleksander", "aleksanteri", "sasha"],
  ["nick", "nicholas", "nic", "nicolas", "nikolas", "nicklaus", "nik", "niko", "nikolai", "nikolaj"],
  ["zach", "zack", "zachary", "zackary"],
  ["josh", "joshua"],
  ["jake", "jacob", "jaccob", "jakob"],
  ["will", "william", "willie", "willy", "bill", "billy"],
  ["sam", "samuel", "sammy", "sami"],
  ["dan", "danny", "daniel", "danil", "daniil", "danila"],
  ["tom", "tommy", "thomas", "tomas"],
  ["ben", "benjamin", "benny"],
  ["max", "maxim", "maxime", "maxwell", "maksim"],
  ["chris", "christopher", "christian"],
  ["charlie", "charles", "charle-edouard"],
  ["joe", "joey", "joseph"],
  ["pat", "patrick", "patty"],
  ["rob", "robbie", "robert", "bob", "bobby"],
  ["dave", "davy", "david"],
  ["steve", "steven", "stephen", "stefan"],
  ["tony", "anthony"],
  ["jon", "jonny", "jonathan", "jonatan", "john", "johnny", "johnathan"],
  ["nate", "nathan", "nathaniel"],
  ["gabe", "gabriel"],
  ["vince", "vincent", "vinnie", "vinny"],
  ["fred", "freddy", "freddie", "frederic", "frederick", "frederik"],
  ["andy", "andrew", "andrei", "andrey", "andre", "andreas"],
  ["ed", "eddie", "edward", "edmund"],
  ["greg", "gregor", "gregory"],
  ["jeff", "jeffrey", "geoff", "geoffrey"],
  ["tim", "timmy", "timothy", "timo"],
  ["pete", "peter", "petr"],
  ["phil", "philip", "phillip"],
  ["brad", "bradley", "braden", "braeden", "brayden"],
  ["cam", "cameron"],
  ["connor", "conor"],
  ["colin", "collin"],
  ["egor", "yegor"],
  ["evgeni", "evgeny", "yevgeni", "geno"],
  ["ilya", "ilia"],
  ["vasily", "vasili", "vasilii"],
  ["dmitry", "dmitri", "dimitri"],
  ["artem", "artyom", "artemi", "artemiy"],
  ["sergei", "sergey"],
  ["grigori", "grigory"],
  ["valeri", "valery"],
  ["vitali", "vitaly"],
  ["matvei", "matvey"],
  ["pavel", "pavol"],
  ["lukas", "lucas", "luke", "luca"],
  ["marcus", "markus"],
  ["marc", "mark", "marco"],
  ["erik", "eric"],
  ["victor", "viktor"],
  ["emil", "emile"],
  ["hayden", "haydn"],
  ["jamie", "james", "jim", "jimmy"],
  ["ken", "kenny", "kenneth"],
  ["kris", "kristopher"],
  ["mackie", "mackenzie", "macklin"],
  ["ted", "teddy", "theo", "theodore"],
  ["k'andre", "kandre", "k andre"],
  ["pierre-luc", "pierre luc"],
  ["jj", "j.j.", "j j", "janis"],
  ["jt", "j.t.", "j t"],
  ["tj", "t.j.", "t j"],
  ["aj", "a.j.", "a j"],
  ["pj", "p.j.", "p j"]
];
var FIRST_NAME_LOOKUP = (() => {
  const lookup = /* @__PURE__ */ new Map();
  for (const group of FIRST_NAME_EQUIVALENT_GROUPS) {
    for (const name of group) {
      const existing = lookup.get(name) ?? /* @__PURE__ */ new Set();
      for (const variant of group) existing.add(variant);
      lookup.set(name, existing);
    }
  }
  return lookup;
})();
function expandFirstNameVariants(rawFirst) {
  const clean = String(rawFirst || "").trim().toLowerCase();
  const noDots = clean.replace(/\./g, "");
  const variants = new Set([clean, noDots].filter(Boolean));
  for (const key of [clean, noDots]) {
    const mapped = FIRST_NAME_LOOKUP.get(key);
    if (mapped) for (const v of mapped) variants.add(v);
  }
  const initials = /* @__PURE__ */ new Set();
  for (const v of variants) {
    const alpha = v.replace(/[^a-z]/g, "");
    const first = alpha[0];
    if (first !== void 0) initials.add(first);
  }
  return { variants: Array.from(variants), initials: Array.from(initials) };
}

// packages/betslip/src/leagues/nhl.ts
function normalizeBoxscorePlayerParts(nameStr) {
  const rawStr = String(nameStr || "");
  const posTagMatch = rawStr.match(/\(\s*([CDFLRW]{1,2})\s*\)\s*$/i);
  const posHint = posTagMatch?.[1] !== void 0 ? posTagMatch[1].toUpperCase() === "D" ? "D" : "F" : null;
  const stripped = rawStr.replace(/\(\s*[CDFLRW]{1,2}\s*\)\s*$/i, "");
  const clean = stripDiacritics(stripped).replace(/[^a-zA-Z0-9\s.'-]/g, " ").replace(/\s+/g, " ").trim();
  const parts = clean.split(" ").filter(Boolean);
  const rawFirst = (parts[0] || "").toLowerCase();
  const last = (parts.slice(1).join(" ") || rawFirst).toLowerCase();
  const { variants, initials } = expandFirstNameVariants(rawFirst);
  return { cleanLower: clean.toLowerCase(), rawFirst, last, variants, initials, posHint };
}

// packages/betslip/src/graders/espn-live-feed.ts
var LEAGUE_SPECS = {
  NHL: {
    path: "hockey/nhl",
    finalRegPeriod: 3,
    periodMinutes: 20,
    teamAliases: {
      TB: "TBL",
      NJ: "NJD",
      SJ: "SJS",
      LA: "LAK",
      UTAH: "UTA",
      VEG: "VGK",
      MON: "MTL"
    }
  },
  NBA: {
    path: "basketball/nba",
    finalRegPeriod: 4,
    periodMinutes: 12,
    teamAliases: {
      GS: "GSW",
      NO: "NOP",
      NY: "NYK",
      SA: "SAS",
      UTAH: "UTA",
      WSH: "WAS"
    }
  },
  NFL: {
    path: "football/nfl",
    finalRegPeriod: 4,
    periodMinutes: 15,
    teamAliases: {
      WSH: "WAS",
      JAC: "JAX"
    }
  },
  MLB: {
    path: "baseball/mlb",
    finalRegPeriod: 9,
    periodMinutes: 0,
    teamAliases: {
      CHW: "CWS",
      WSH: "WAS"
    }
  },
  NCAAF: {
    path: "football/college-football",
    finalRegPeriod: 4,
    periodMinutes: 15,
    teamAliases: {}
  },
  NCAAB: {
    path: "basketball/mens-college-basketball",
    finalRegPeriod: 2,
    periodMinutes: 20,
    teamAliases: {}
  }
};
function canonicalTeam(league, rawAbbr) {
  const upper = String(rawAbbr || "").trim().toUpperCase();
  if (!upper) return "";
  return LEAGUE_SPECS[league]?.teamAliases[upper] ?? upper;
}
function isRecord2(v) {
  return typeof v === "object" && v !== null;
}
function parseLeadingNumber(val) {
  const s = String(val ?? "").trim();
  if (!s || s === "--") return 0;
  const head = s.includes("-") && !s.startsWith("-") ? s.split("-")[0] ?? "0" : s;
  const n = Number(head);
  return Number.isFinite(n) ? n : 0;
}
function buildPlayerSummary(league, entry) {
  const s = entry.statsByMarket;
  if (league === "NHL") {
    if (entry.posCategory === "G" && entry.savesText) {
      return `${entry.savesText}${entry.toiOrMin ? ` • ${entry.toiOrMin} TOI` : ""}`;
    }
    const sog = s.SOG ?? 0;
    const g = s.GOALS ?? 0;
    const a = s.ASSISTS ?? 0;
    const pts = s.POINTS ?? g + a;
    return `${sog} SOG • ${g} G • ${a} A • ${pts} PTS${entry.toiOrMin ? ` • ${entry.toiOrMin} TOI` : ""}`;
  }
  if (league === "NBA" || league === "NCAAB") {
    const pts = s.POINTS ?? 0;
    const reb = s.REBOUNDS ?? 0;
    const ast = s.ASSISTS ?? 0;
    return `${pts} PTS • ${reb} REB • ${ast} AST${entry.toiOrMin ? ` • ${entry.toiOrMin} MIN` : ""}`;
  }
  if (league === "NFL" || league === "NCAAF") {
    const bits2 = [];
    if (s["PASSING YARDS"]) bits2.push(`${s["PASSING YARDS"]} Pass Yds`);
    if (s["RUSHING YARDS"]) bits2.push(`${s["RUSHING YARDS"]} Rush Yds`);
    if (s["RECEIVING YARDS"]) bits2.push(`${s["RECEIVING YARDS"]} Rec Yds`);
    if (s.RECEPTIONS) bits2.push(`${s.RECEPTIONS} Rec`);
    return bits2.join(" • ") || "Active";
  }
  const bits = Object.entries(s).map(([k, v]) => `${v} ${k}`);
  return bits.join(" • ") || "Active";
}
function extractPlayersFromSummary(league, summaryJson) {
  if (!isRecord2(summaryJson) || !isRecord2(summaryJson.boxscore)) return [];
  const playersArr = Array.isArray(summaryJson.boxscore.players) ? summaryJson.boxscore.players : [];
  const merged = /* @__PURE__ */ new Map();
  for (const teamBlock of playersArr) {
    if (!isRecord2(teamBlock)) continue;
    const teamObj = isRecord2(teamBlock.team) ? teamBlock.team : {};
    const teamAbbr = canonicalTeam(league, String(teamObj.abbreviation ?? ""));
    const statGroups = Array.isArray(teamBlock.statistics) ? teamBlock.statistics : [];
    for (const grp of statGroups) {
      if (!isRecord2(grp)) continue;
      const grpName = String(grp.name ?? "").toLowerCase();
      if (league === "NHL" && grpName === "skaters") continue;
      const keys = Array.isArray(grp.keys) ? grp.keys.map((k) => String(k)) : [];
      const labels = Array.isArray(grp.labels) ? grp.labels.map((l) => String(l).toUpperCase()) : [];
      const athletes = Array.isArray(grp.athletes) ? grp.athletes : [];
      const idxOf = (...candidates) => {
        for (const c of candidates) {
          const ki = keys.indexOf(c);
          if (ki >= 0) return ki;
          const li = labels.indexOf(c.toUpperCase());
          if (li >= 0) return li;
        }
        return -1;
      };
      for (const row of athletes) {
        if (!isRecord2(row) || !isRecord2(row.athlete)) continue;
        const ath = row.athlete;
        const athId = String(ath.id ?? ath.displayName ?? "");
        const displayName = String(ath.displayName ?? "").trim();
        if (!displayName) continue;
        const posObj = isRecord2(ath.position) ? ath.position : {};
        const posAbbr = String(posObj.abbreviation ?? "").toUpperCase();
        const posCategory = grpName === "goalies" || posAbbr === "G" ? "G" : grpName === "defenses" || posAbbr === "D" ? "D" : grpName === "forwards" || ["C", "LW", "RW", "F", "W"].includes(posAbbr) ? "F" : "OTHER";
        const mapKey = `${teamAbbr}|${athId}`;
        let entry = merged.get(mapKey);
        if (!entry) {
          entry = {
            displayName,
            teamAbbr,
            position: posAbbr,
            posCategory,
            statsByMarket: {},
            toiOrMin: "",
            savesText: ""
          };
          merged.set(mapKey, entry);
        }
        const stats = Array.isArray(row.stats) ? row.stats : [];
        const readNum = (...names) => {
          const idx = idxOf(...names);
          return idx >= 0 && idx < stats.length ? parseLeadingNumber(stats[idx]) : null;
        };
        const readStr = (...names) => {
          const idx = idxOf(...names);
          return idx >= 0 && idx < stats.length ? String(stats[idx] ?? "").trim() : "";
        };
        if (league === "NHL") {
          const toi = readStr("timeOnIce", "TOI");
          if (toi) entry.toiOrMin = toi;
          if (posCategory === "G") {
            const sv = readNum("saves", "SV") ?? 0;
            const sa = readNum("shotsAgainst", "SA") ?? 0;
            const ga = readNum("goalsAgainst", "GA") ?? 0;
            entry.statsByMarket.SAVES = sv;
            entry.statsByMarket.GA = ga;
            entry.savesText = `${sv} SV / ${sa} SA • ${ga} GA`;
          } else {
            const sog = readNum("shotsTotal") ?? 0;
            const goals = readNum("goals", "G") ?? 0;
            const assists = readNum("assists", "A") ?? 0;
            const blocks = readNum("blockedShots", "BS") ?? 0;
            entry.statsByMarket.SOG = sog;
            entry.statsByMarket.GOALS = goals;
            entry.statsByMarket.ASSISTS = assists;
            entry.statsByMarket.POINTS = goals + assists;
            entry.statsByMarket.BLOCKS = blocks;
          }
        } else if (league === "NBA" || league === "NCAAB") {
          const min = readStr("minutes", "MIN");
          if (min) entry.toiOrMin = min;
          const pts = readNum("points", "PTS") ?? 0;
          const reb = readNum("rebounds", "REB") ?? 0;
          const ast = readNum("assists", "AST") ?? 0;
          const threes = readNum("threePointFieldGoalsMade-threePointFieldGoalsAttempted", "3PT") ?? 0;
          entry.statsByMarket.POINTS = pts;
          entry.statsByMarket.REBOUNDS = reb;
          entry.statsByMarket.ASSISTS = ast;
          entry.statsByMarket.PRA = pts + reb + ast;
          entry.statsByMarket.THREES = threes;
        } else if (league === "NFL" || league === "NCAAF") {
          if (grpName === "passing") {
            const yds = readNum("passingYards", "YDS");
            const td = readNum("passingTouchdowns", "TD");
            if (yds !== null) entry.statsByMarket["PASSING YARDS"] = yds;
            if (td !== null) entry.statsByMarket["PASSING TDS"] = td;
          } else if (grpName === "rushing") {
            const yds = readNum("rushingYards", "YDS");
            if (yds !== null) entry.statsByMarket["RUSHING YARDS"] = yds;
          } else if (grpName === "receiving") {
            const rec = readNum("receptions", "REC");
            const yds = readNum("receivingYards", "YDS");
            if (rec !== null) entry.statsByMarket.RECEPTIONS = rec;
            if (yds !== null) entry.statsByMarket["RECEIVING YARDS"] = yds;
          }
        } else if (league === "MLB") {
          if (grpName === "pitching") {
            const so = readNum("strikeouts", "K", "SO");
            if (so !== null) entry.statsByMarket.STRIKEOUTS = so;
          } else if (grpName === "batting") {
            const h2 = readNum("hits", "H");
            const hr = readNum("homeRuns", "HR");
            const rbi = readNum("RBIs", "RBI");
            if (h2 !== null) entry.statsByMarket.HITS = h2;
            if (hr !== null) entry.statsByMarket["HOME RUNS"] = hr;
            if (rbi !== null) entry.statsByMarket.RBIS = rbi;
          }
        }
      }
    }
  }
  return Array.from(merged.values()).map((entry) => ({
    displayName: entry.displayName,
    teamAbbr: entry.teamAbbr,
    position: entry.posCategory === "OTHER" ? entry.position : entry.posCategory,
    summaryText: buildPlayerSummary(league, entry),
    statsByMarket: entry.statsByMarket
  }));
}
function matchPlayerInList(players, league, playerName, teamAbbr) {
  const target = normalizeBoxscorePlayerParts(playerName);
  if (!target.last) return null;
  const canonTeam = canonicalTeam(league, teamAbbr);
  const targetFirstAlpha = target.rawFirst.replace(/[^a-z]/g, "");
  const targetHasFirst = target.rawFirst !== "" && target.rawFirst !== target.last && targetFirstAlpha.length > 0;
  const targetIsInitialOnly = targetHasFirst && targetFirstAlpha.length === 1;
  const hits = [];
  for (const line of players) {
    if (canonTeam && line.teamAbbr !== canonTeam) continue;
    if (target.posHint === "D" && line.position !== "D") continue;
    if (target.posHint === "F" && line.position !== "F") continue;
    const parsed = normalizeBoxscorePlayerParts(line.displayName);
    if (parsed.last !== target.last) continue;
    const variantOverlap = parsed.variants.some((v) => target.variants.includes(v));
    const initialOverlap = parsed.initials.some((ini) => target.initials.includes(ini));
    const parsedFirstAlpha = parsed.rawFirst.replace(/[^a-z]/g, "");
    const parsedHasFirst = parsed.rawFirst !== "" && parsed.rawFirst !== parsed.last && parsedFirstAlpha.length > 0;
    const parsedIsInitialOnly = parsedHasFirst && parsedFirstAlpha.length === 1;
    if (targetHasFirst && parsedHasFirst) {
      if (!variantOverlap && !initialOverlap) continue;
      if (!canonTeam && !targetIsInitialOnly && !parsedIsInitialOnly && !variantOverlap) continue;
    }
    hits.push({ line, score: variantOverlap ? 3 : initialOverlap ? 2 : 1 });
  }
  if (hits.length === 0) return null;
  hits.sort((a, b) => b.score - a.score);
  const top = hits[0];
  if (hits.length > 1 && hits[1].score === top.score && top.score < 3) return null;
  return top.line;
}
function parseClockMinutes(clockRaw) {
  const m = clockRaw.match(/(\d{1,2}):(\d{2})(?:\.\d+)?/);
  if (!m) return null;
  const mins = Number(m[1]);
  const secs = Number(m[2]);
  if (!Number.isFinite(mins) || !Number.isFinite(secs)) return null;
  return mins + secs / 60;
}
function computeLiveRemainingFraction(period, displayClock, shortDetail, spec) {
  const { finalRegPeriod, periodMinutes } = spec;
  if (periodMinutes <= 0) {
    const inn = period > 0 ? period : 1;
    if (inn > finalRegPeriod) return 1 / 18;
    let completed = inn - 1;
    if (/\b(?:mid|bot|bottom)\b/i.test(shortDetail)) completed = inn - 0.5;
    else if (/\bend\b/i.test(shortDetail)) completed = inn;
    return Math.min(1, Math.max(0.03, (finalRegPeriod - completed) / finalRegPeriod));
  }
  const totalMinutes = finalRegPeriod * periodMinutes;
  if (period > finalRegPeriod || /\b(?:ot|overtime|so|shootout)\b/i.test(shortDetail)) {
    const otClock = parseClockMinutes(displayClock) ?? parseClockMinutes(shortDetail);
    if (otClock !== null && totalMinutes > 0) {
      return Math.min(0.085, Math.max(0.03, otClock / totalMinutes));
    }
    return 0.08;
  }
  if (/\bhalftime\b/i.test(shortDetail)) {
    return 0.5;
  }
  if (/\bend of\b/i.test(shortDetail)) {
    const done = Math.min(finalRegPeriod, Math.max(1, period || 1));
    return Math.max(0, (finalRegPeriod - done) / finalRegPeriod);
  }
  const activePeriod = Math.min(finalRegPeriod, Math.max(1, period || 1));
  const parsedMin = parseClockMinutes(displayClock) ?? parseClockMinutes(shortDetail);
  const remInPeriod = parsedMin !== null ? Math.min(periodMinutes, Math.max(0, parsedMin)) : periodMinutes / 2;
  const remTotal = remInPeriod + (finalRegPeriod - activePeriod) * periodMinutes;
  return Math.min(1, Math.max(0, remTotal / totalMinutes));
}
function parseStatusState(statusObj, spec) {
  if (!isRecord2(statusObj)) {
    return { state: "PRE", clockLabel: "Scheduled", isLateGame: false, remainingFraction: 1 };
  }
  const period = Number(statusObj.period) || 0;
  const displayClock = String(statusObj.displayClock ?? "").trim();
  const typeObj = isRecord2(statusObj.type) ? statusObj.type : {};
  const rawState = String(typeObj.state ?? "pre").toLowerCase();
  const completed = Boolean(typeObj.completed);
  const shortDetail = String(typeObj.shortDetail ?? typeObj.detail ?? "").trim();
  if (completed || rawState === "post") {
    return { state: "FINAL", clockLabel: shortDetail || "Final", isLateGame: false, remainingFraction: 0 };
  }
  if (rawState === "in") {
    return {
      state: "LIVE",
      clockLabel: shortDetail || `Period ${period}`,
      isLateGame: period >= spec.finalRegPeriod,
      remainingFraction: computeLiveRemainingFraction(period, displayClock, shortDetail, spec)
    };
  }
  return { state: "PRE", clockLabel: shortDetail || "Pre-Game", isLateGame: false, remainingFraction: 1 };
}
function createEspnLiveSweatAdapter(baseApiUrl = "https://site.api.espn.com/apis/site/v2/sports") {
  return {
    leagues: Object.keys(LEAGUE_SPECS),
    async fetchMatchupsForDate(league, ymd, fetchImpl, teamsFilter) {
      const upperLeague = league.trim().toUpperCase();
      const spec = LEAGUE_SPECS[upperLeague];
      if (!spec) return [];
      const compactYmd = ymd.replace(/-/g, "");
      const sbUrl = `${baseApiUrl}/${spec.path}/scoreboard?dates=${encodeURIComponent(compactYmd)}`;
      const sbResp = await fetchImpl(sbUrl, { cache: "no-store" });
      if (!sbResp.ok) return [];
      const sbJson = await sbResp.json();
      if (!isRecord2(sbJson) || !Array.isArray(sbJson.events)) return [];
      const normFilter = teamsFilter && teamsFilter.size > 0 ? new Set(Array.from(teamsFilter).map((t) => canonicalTeam(upperLeague, t)).filter(Boolean)) : null;
      const events = [];
      for (const ev of sbJson.events) {
        if (!isRecord2(ev)) continue;
        const eventId = String(ev.id ?? "").trim();
        const comp = Array.isArray(ev.competitions) && isRecord2(ev.competitions[0]) ? ev.competitions[0] : {};
        const competitors = Array.isArray(comp.competitors) ? comp.competitors : [];
        let awayTeam = "";
        let homeTeam = "";
        let awayScore = null;
        let homeScore = null;
        for (const c of competitors) {
          if (!isRecord2(c)) continue;
          const tObj = isRecord2(c.team) ? c.team : {};
          const abbr = canonicalTeam(upperLeague, String(tObj.abbreviation ?? ""));
          const side = String(c.homeAway ?? "").toLowerCase();
          const sc = c.score !== void 0 && c.score !== null && String(c.score) !== "" ? Number(c.score) : null;
          if (side === "away") {
            awayTeam = abbr;
            awayScore = sc !== null && Number.isFinite(sc) ? sc : null;
          } else if (side === "home") {
            homeTeam = abbr;
            homeScore = sc !== null && Number.isFinite(sc) ? sc : null;
          }
        }
        if (!awayTeam || !homeTeam) continue;
        const statusSource = comp.status ?? ev.status;
        const { state, clockLabel, isLateGame, remainingFraction } = parseStatusState(statusSource, spec);
        const matchesFilter = !normFilter || normFilter.has(awayTeam) || normFilter.has(homeTeam);
        events.push({
          eventId,
          awayTeam,
          homeTeam,
          awayScore: state === "PRE" ? null : awayScore,
          homeScore: state === "PRE" ? null : homeScore,
          state,
          clockLabel,
          isLateGame,
          remainingFraction,
          needsBoxscore: Boolean(eventId && state !== "PRE" && matchesFilter)
        });
      }
      const summaries = await Promise.all(
        events.map(async (ev) => {
          if (!ev.needsBoxscore) return [];
          try {
            const sumUrl = `${baseApiUrl}/${spec.path}/summary?event=${encodeURIComponent(ev.eventId)}`;
            const resp = await fetchImpl(sumUrl, { cache: "no-store" });
            if (!resp.ok) return [];
            return extractPlayersFromSummary(upperLeague, await resp.json());
          } catch {
            return [];
          }
        })
      );
      return events.map((ev, idx) => {
        const roster = summaries[idx] ?? [];
        return {
          league: upperLeague,
          gameDate: ymd,
          awayTeam: ev.awayTeam,
          homeTeam: ev.homeTeam,
          awayScore: ev.awayScore,
          homeScore: ev.homeScore,
          state: ev.state,
          clockLabel: ev.clockLabel,
          isLateGame: ev.isLateGame,
          remainingFraction: ev.remainingFraction,
          findPlayer: (playerName, teamAbbr) => matchPlayerInList(roster, upperLeague, playerName, teamAbbr)
        };
      });
    }
  };
}

// apps/web/src/sweat/main.ts
function boot() {
  if (typeof navigator !== "undefined" && "serviceWorker" in navigator && /^https?:$/i.test(window.location.protocol)) {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let reloadedForSw = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (hadController && !reloadedForSw) {
        reloadedForSw = true;
        window.location.reload();
      }
    });
    void navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).then((reg) => reg.update()).catch(() => {
    });
  }
  const root = document.getElementById("sweat-root");
  if (!root) return;
  mountLiveSweatPage(window, root, {
    adapters: [createEspnLiveSweatAdapter()]
  });
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
}
//# sourceMappingURL=sweat.js.map
