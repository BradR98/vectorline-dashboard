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
var UNPARSEABLE_PT_MINUTES = 9999;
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
function parsePtMinutes(ptTime) {
  const m = String(ptTime || "").trim().match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!m || m[1] === void 0 || m[2] === void 0 || m[3] === void 0) return UNPARSEABLE_PT_MINUTES;
  let hr = Number(m[1]);
  const ampm = m[3].toUpperCase();
  if (ampm === "PM" && hr !== 12) hr += 12;
  if (ampm === "AM" && hr === 12) hr = 0;
  return hr * 60 + Number(m[2]);
}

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

// packages/betslip/src/leagues/sport-taxonomy.ts
var SPORT_SORT_ORDER = [
  "HOCKEY",
  "FOOTBALL",
  "BASKETBALL",
  "BASEBALL",
  "SOCCER",
  "COMBAT",
  "TENNIS",
  "GOLF",
  "LACROSSE",
  "MOTORSPORTS",
  "MULTI",
  "OTHER"
];
var STATIC_LEAGUE_TAXONOMY = {
  // Hockey
  NHL: { sportKey: "HOCKEY", sportLabel: "Hockey", leagueId: "NHL", leagueLabel: "NHL" },
  PWHL: { sportKey: "HOCKEY", sportLabel: "Hockey", leagueId: "PWHL", leagueLabel: "PWHL" },
  AHL: { sportKey: "HOCKEY", sportLabel: "Hockey", leagueId: "AHL", leagueLabel: "AHL" },
  KHL: { sportKey: "HOCKEY", sportLabel: "Hockey", leagueId: "KHL", leagueLabel: "KHL" },
  SHL: { sportKey: "HOCKEY", sportLabel: "Hockey", leagueId: "SHL", leagueLabel: "SHL" },
  IIHF: { sportKey: "HOCKEY", sportLabel: "Hockey", leagueId: "IIHF", leagueLabel: "IIHF" },
  CHL: { sportKey: "HOCKEY", sportLabel: "Hockey", leagueId: "CHL", leagueLabel: "CHL / Junior" },
  OHL: { sportKey: "HOCKEY", sportLabel: "Hockey", leagueId: "OHL", leagueLabel: "OHL" },
  WHL: { sportKey: "HOCKEY", sportLabel: "Hockey", leagueId: "WHL", leagueLabel: "WHL" },
  QMJHL: { sportKey: "HOCKEY", sportLabel: "Hockey", leagueId: "QMJHL", leagueLabel: "QMJHL" },
  ECHL: { sportKey: "HOCKEY", sportLabel: "Hockey", leagueId: "ECHL", leagueLabel: "ECHL" },
  LIIGA: { sportKey: "HOCKEY", sportLabel: "Hockey", leagueId: "LIIGA", leagueLabel: "Liiga" },
  HOCKEY: { sportKey: "HOCKEY", sportLabel: "Hockey", leagueId: "OTHER_HOCKEY", leagueLabel: "Other Hockey" },
  OTHER_HOCKEY: { sportKey: "HOCKEY", sportLabel: "Hockey", leagueId: "OTHER_HOCKEY", leagueLabel: "Other Hockey" },
  // Football
  NFL: { sportKey: "FOOTBALL", sportLabel: "Football", leagueId: "NFL", leagueLabel: "NFL" },
  NCAAF: { sportKey: "FOOTBALL", sportLabel: "Football", leagueId: "NCAAF", leagueLabel: "NCAAF" },
  CFB: { sportKey: "FOOTBALL", sportLabel: "Football", leagueId: "NCAAF", leagueLabel: "NCAAF" },
  CFL: { sportKey: "FOOTBALL", sportLabel: "Football", leagueId: "CFL", leagueLabel: "CFL" },
  UFL: { sportKey: "FOOTBALL", sportLabel: "Football", leagueId: "UFL", leagueLabel: "UFL" },
  FOOTBALL: { sportKey: "FOOTBALL", sportLabel: "Football", leagueId: "FOOTBALL", leagueLabel: "Football" },
  // Basketball
  NBA: { sportKey: "BASKETBALL", sportLabel: "Basketball", leagueId: "NBA", leagueLabel: "NBA" },
  WNBA: { sportKey: "BASKETBALL", sportLabel: "Basketball", leagueId: "WNBA", leagueLabel: "WNBA" },
  NCAAB: { sportKey: "BASKETBALL", sportLabel: "Basketball", leagueId: "NCAAB", leagueLabel: "NCAAB" },
  CBB: { sportKey: "BASKETBALL", sportLabel: "Basketball", leagueId: "NCAAB", leagueLabel: "NCAAB" },
  EUROLEAGUE: { sportKey: "BASKETBALL", sportLabel: "Basketball", leagueId: "EUROLEAGUE", leagueLabel: "EuroLeague" },
  BASKETBALL: { sportKey: "BASKETBALL", sportLabel: "Basketball", leagueId: "BASKETBALL", leagueLabel: "Basketball" },
  // Baseball
  MLB: { sportKey: "BASEBALL", sportLabel: "Baseball", leagueId: "MLB", leagueLabel: "MLB" },
  WBC: { sportKey: "BASEBALL", sportLabel: "Baseball", leagueId: "WBC", leagueLabel: "World Baseball Classic" },
  NPB: { sportKey: "BASEBALL", sportLabel: "Baseball", leagueId: "NPB", leagueLabel: "NPB" },
  KBO: { sportKey: "BASEBALL", sportLabel: "Baseball", leagueId: "KBO", leagueLabel: "KBO" },
  NCAA_BASEBALL: { sportKey: "BASEBALL", sportLabel: "Baseball", leagueId: "NCAA_BASEBALL", leagueLabel: "NCAA Baseball" },
  BASEBALL: { sportKey: "BASEBALL", sportLabel: "Baseball", leagueId: "BASEBALL", leagueLabel: "Baseball" },
  // Soccer
  EPL: { sportKey: "SOCCER", sportLabel: "Soccer", leagueId: "EPL", leagueLabel: "EPL" },
  MLS: { sportKey: "SOCCER", sportLabel: "Soccer", leagueId: "MLS", leagueLabel: "MLS" },
  UCL: { sportKey: "SOCCER", sportLabel: "Soccer", leagueId: "UCL", leagueLabel: "Champions League" },
  LA_LIGA: { sportKey: "SOCCER", sportLabel: "Soccer", leagueId: "LA_LIGA", leagueLabel: "La Liga" },
  SERIE_A: { sportKey: "SOCCER", sportLabel: "Soccer", leagueId: "SERIE_A", leagueLabel: "Serie A" },
  BUNDESLIGA: { sportKey: "SOCCER", sportLabel: "Soccer", leagueId: "BUNDESLIGA", leagueLabel: "Bundesliga" },
  LIGUE_1: { sportKey: "SOCCER", sportLabel: "Soccer", leagueId: "LIGUE_1", leagueLabel: "Ligue 1" },
  LIGA_MX: { sportKey: "SOCCER", sportLabel: "Soccer", leagueId: "LIGA_MX", leagueLabel: "Liga MX" },
  FIFA: { sportKey: "SOCCER", sportLabel: "Soccer", leagueId: "FIFA", leagueLabel: "International / FIFA" },
  SOCCER: { sportKey: "SOCCER", sportLabel: "Soccer", leagueId: "SOCCER", leagueLabel: "Soccer" },
  // Combat Sports
  UFC: { sportKey: "COMBAT", sportLabel: "Combat", leagueId: "UFC", leagueLabel: "UFC" },
  MMA: { sportKey: "COMBAT", sportLabel: "Combat", leagueId: "MMA", leagueLabel: "MMA" },
  BOXING: { sportKey: "COMBAT", sportLabel: "Combat", leagueId: "BOXING", leagueLabel: "Boxing" },
  PFL: { sportKey: "COMBAT", sportLabel: "Combat", leagueId: "PFL", leagueLabel: "PFL / Bellator" },
  // Tennis
  ATP: { sportKey: "TENNIS", sportLabel: "Tennis", leagueId: "ATP", leagueLabel: "ATP" },
  WTA: { sportKey: "TENNIS", sportLabel: "Tennis", leagueId: "WTA", leagueLabel: "WTA" },
  GRAND_SLAM: { sportKey: "TENNIS", sportLabel: "Tennis", leagueId: "GRAND_SLAM", leagueLabel: "Grand Slam" },
  TENNIS: { sportKey: "TENNIS", sportLabel: "Tennis", leagueId: "TENNIS", leagueLabel: "Tennis" },
  // Golf
  PGA: { sportKey: "GOLF", sportLabel: "Golf", leagueId: "PGA", leagueLabel: "PGA Tour" },
  LIV: { sportKey: "GOLF", sportLabel: "Golf", leagueId: "LIV", leagueLabel: "LIV Golf" },
  LPGA: { sportKey: "GOLF", sportLabel: "Golf", leagueId: "LPGA", leagueLabel: "LPGA" },
  DP_WORLD: { sportKey: "GOLF", sportLabel: "Golf", leagueId: "DP_WORLD", leagueLabel: "DP World Tour" },
  GOLF: { sportKey: "GOLF", sportLabel: "Golf", leagueId: "GOLF", leagueLabel: "Golf" },
  // Lacrosse
  NLL: { sportKey: "LACROSSE", sportLabel: "Lacrosse", leagueId: "NLL", leagueLabel: "NLL" },
  PLL: { sportKey: "LACROSSE", sportLabel: "Lacrosse", leagueId: "PLL", leagueLabel: "PLL" },
  LACROSSE: { sportKey: "LACROSSE", sportLabel: "Lacrosse", leagueId: "LACROSSE", leagueLabel: "Lacrosse" },
  // Motorsports
  F1: { sportKey: "MOTORSPORTS", sportLabel: "Motorsports", leagueId: "F1", leagueLabel: "Formula 1" },
  NASCAR: { sportKey: "MOTORSPORTS", sportLabel: "Motorsports", leagueId: "NASCAR", leagueLabel: "NASCAR" },
  INDYCAR: { sportKey: "MOTORSPORTS", sportLabel: "Motorsports", leagueId: "INDYCAR", leagueLabel: "IndyCar" },
  // Multi-Sport / Parlay / Other
  PARLAY: { sportKey: "MULTI", sportLabel: "Multi-Sport", leagueId: "PARLAY", leagueLabel: "Parlay" },
  OTHER: { sportKey: "OTHER", sportLabel: "Other", leagueId: "OTHER", leagueLabel: "Other" },
  SPORTS: { sportKey: "OTHER", sportLabel: "Other", leagueId: "OTHER", leagueLabel: "Other" }
};
function toTitleWord(raw) {
  if (raw.length <= 4 && /^[A-Z0-9]+$/.test(raw)) return raw;
  return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
}
function formatDynamicLabel(raw) {
  return raw.trim().split(/[\s_]+/).filter(Boolean).map(toTitleWord).join(" ");
}
function resolveSportLeagueNode(rawLeague, defaultLeague = "OTHER") {
  const cleaned = String(rawLeague || defaultLeague || "OTHER").trim();
  if (!cleaned) {
    return {
      sportKey: "OTHER",
      sportLabel: "Other",
      leagueId: "OTHER",
      leagueLabel: "Other",
      displayPath: "Other > Other"
    };
  }
  const pairMatch = cleaned.match(/^([A-Za-z][A-Za-z\s/&]{1,22}?)\s*(?:>|›|:|\s-\s)\s*([A-Za-z0-9][A-Za-z0-9\s.&'-]{1,28})$/);
  if (pairMatch?.[1] && pairMatch[2]) {
    const rhsKey = pairMatch[2].trim().toUpperCase().replace(/[\s-]+/g, "_");
    const knownRhs = STATIC_LEAGUE_TAXONOMY[rhsKey];
    if (knownRhs) {
      return {
        ...knownRhs,
        displayPath: `${knownRhs.sportLabel} > ${knownRhs.leagueLabel}`
      };
    }
    const sportLabel = formatDynamicLabel(pairMatch[1]);
    const sportKey = sportLabel.toUpperCase().replace(/[^A-Z0-9]+/g, "_");
    const leagueLabel = pairMatch[2].trim();
    const leagueId = `${sportKey}_${rhsKey}`;
    return {
      sportKey,
      sportLabel,
      leagueId,
      leagueLabel,
      displayPath: `${sportLabel} > ${leagueLabel}`
    };
  }
  const upperKey = cleaned.toUpperCase().replace(/[\s-]+/g, "_");
  const hit = STATIC_LEAGUE_TAXONOMY[upperKey];
  if (hit) {
    return {
      ...hit,
      displayPath: `${hit.sportLabel} > ${hit.leagueLabel}`
    };
  }
  const label = cleaned.length <= 5 ? cleaned.toUpperCase() : formatDynamicLabel(cleaned);
  return {
    sportKey: "OTHER",
    sportLabel: "Other",
    leagueId: upperKey,
    leagueLabel: label,
    displayPath: `Other > ${label}`
  };
}
function isSportLeagueFilter(value) {
  if (typeof value !== "string") return false;
  return value === "ALL" || value.startsWith("SPORT:") || value.startsWith("LEAGUE:");
}
function matchesSportLeagueFilter(wagerLeague, filter, defaultLeague = "OTHER") {
  const f = String(filter || "ALL").trim();
  if (!f || f.toUpperCase() === "ALL") return true;
  const node = resolveSportLeagueNode(wagerLeague, defaultLeague);
  if (f.toUpperCase().startsWith("SPORT:")) {
    const targetSport = f.slice("SPORT:".length).trim().toUpperCase();
    return !targetSport || node.sportKey === targetSport;
  }
  const rawTargetLeague = f.toUpperCase().startsWith("LEAGUE:") ? f.slice("LEAGUE:".length).trim() : f;
  const targetNode = resolveSportLeagueNode(rawTargetLeague, defaultLeague);
  return node.leagueId === targetNode.leagueId;
}
function buildSportLeagueFilterGroups(wagers, defaultLeague = "OTHER") {
  const bySport = /* @__PURE__ */ new Map();
  for (const w of wagers) {
    const node = resolveSportLeagueNode(w.league, defaultLeague);
    let sportBucket = bySport.get(node.sportKey);
    if (!sportBucket) {
      sportBucket = {
        sportKey: node.sportKey,
        sportLabel: node.sportLabel,
        count: 0,
        byLeague: /* @__PURE__ */ new Map()
      };
      bySport.set(node.sportKey, sportBucket);
    }
    sportBucket.count += 1;
    const existingLeague = sportBucket.byLeague.get(node.leagueId);
    if (existingLeague) {
      existingLeague.count += 1;
    } else {
      sportBucket.byLeague.set(node.leagueId, {
        leagueId: node.leagueId,
        leagueLabel: node.leagueLabel,
        displayPath: node.displayPath,
        count: 1
      });
    }
  }
  const sportRank = (sportKey) => {
    const idx = SPORT_SORT_ORDER.indexOf(sportKey);
    return idx === -1 ? SPORT_SORT_ORDER.length : idx;
  };
  return [...bySport.values()].sort((a, b) => {
    const rankDiff = sportRank(a.sportKey) - sportRank(b.sportKey);
    return rankDiff !== 0 ? rankDiff : a.sportLabel.localeCompare(b.sportLabel);
  }).map((bucket) => ({
    sportKey: bucket.sportKey,
    sportLabel: bucket.sportLabel,
    allSportValue: `SPORT:${bucket.sportKey}`,
    count: bucket.count,
    leagues: [...bucket.byLeague.values()].sort((a, b) => a.leagueLabel.localeCompare(b.leagueLabel)).map((lg) => ({
      leagueId: lg.leagueId,
      leagueLabel: lg.leagueLabel,
      displayPath: lg.displayPath,
      value: `LEAGUE:${lg.leagueId}`,
      count: lg.count
    }))
  }));
}

// packages/betslip/src/leagues/catalog.ts
var DEFAULT_LEAGUE_CATALOG = {
  badges: [
    { league: "NFL", regex: /\b(nfl|national\s+football\s+league)\b/i },
    { league: "NCAAF", regex: /\b(ncaaf|college\s+football|cfb|cfl|canadian\s+football)\b/i },
    { league: "NBA", regex: /\b(nba|wnba|national\s+basketball)\b/i },
    { league: "NCAAB", regex: /\b(ncaab|college\s+basketball|cbb|euroleague)\b/i },
    { league: "MLB", regex: /\b(mlb|major\s+league\s+baseball)\b/i },
    { league: "OTHER_HOCKEY", regex: /\b(ahl|khl|shl|ohl|whl|qmjhl|echl|iihf|pwhl|liiga)\b/i },
    {
      league: "SOCCER",
      regex: /\b(epl|premier\s+league|mls|la\s+liga|serie\s+a|bundesliga|ligue\s+1|uefa|champions\s+league|fifa|soccer)\b/i
    },
    { league: "MMA", regex: /\b(ufc|mma|bellator|pfl|boxing)\b/i },
    { league: "TENNIS", regex: /\b(atp|wta|itf|grand\s+slam)\b/i },
    { league: "GOLF", regex: /\b(pga|liv\s+golf|dp\s+world\s+tour|lpga)\b/i }
  ],
  markets: [
    {
      league: "NFL",
      regex: /\b(passing\s+yards?|rushing\s+yards?|receiving\s+yards?|pass\s+completions?|pass\s+attempts?|interceptions?\s+thrown|receptions?|anytime\s+td|touchdowns?|longest\s+reception|longest\s+rush|rushing\s*\+\s*receiving|kicking\s+points|field\s+goals?\s+made)\b/i
    },
    {
      league: "NBA",
      regex: /\b(rebounds?|three\s+pointers?|made\s+threes|3-?pt\s+made|pts\s*\+\s*reb|pts\s*\+\s*ast|reb\s*\+\s*ast|pra\b|double\s+double|triple\s+double|steals?|turnovers?)\b/i
    },
    {
      league: "MLB",
      regex: /\b(strikeouts?|pitcher\s+outs|earned\s+runs|total\s+bases|hits\s*\+\s*runs\s*\+\s*rbis?|home\s+runs?|stolen\s+bases|rbis?)\b/i
    }
  ],
  teams: [
    {
      league: "NFL",
      regex: /\b(new\s+york\s+jets|ny\s+jets|carolina\s+panthers|kansas\s+city\s+chiefs|buffalo\s+bills|miami\s+dolphins|new\s+england\s+patriots|baltimore\s+ravens|cincinnati\s+bengals|cleveland\s+browns|pittsburgh\s+steelers|houston\s+texans|indianapolis\s+colts|jacksonville\s+jaguars|tennessee\s+titans|denver\s+broncos|las\s+vegas\s+raiders|los\s+angeles\s+chargers|la\s+chargers|dallas\s+cowboys|new\s+york\s+giants|ny\s+giants|philadelphia\s+eagles|washington\s+commanders|chicago\s+bears|detroit\s+lions|green\s+bay\s+packers|minnesota\s+vikings|atlanta\s+falcons|new\s+orleans\s+saints|tampa\s+bay\s+buccaneers|arizona\s+cardinals|los\s+angeles\s+rams|la\s+rams|san\s+francisco\s+49ers|seattle\s+seahawks)\b/i
    },
    {
      league: "NBA",
      regex: /\b(sacramento\s+kings|boston\s+celtics|brooklyn\s+nets|new\s+york\s+knicks|ny\s+knicks|philadelphia\s+76ers|toronto\s+raptors|chicago\s+bulls|cleveland\s+cavaliers|detroit\s+pistons|indiana\s+pacers|milwaukee\s+bucks|atlanta\s+hawks|charlotte\s+hornets|miami\s+heat|orlando\s+magic|washington\s+wizards|denver\s+nuggets|minnesota\s+timberwolves|oklahoma\s+city\s+thunder|okc\s+thunder|portland\s+trail\s+blazers|utah\s+jazz|golden\s+state\s+warriors|los\s+angeles\s+clippers|la\s+clippers|los\s+angeles\s+lakers|la\s+lakers|phoenix\s+suns|dallas\s+mavericks|houston\s+rockets|memphis\s+grizzlies|new\s+orleans\s+pelicans|san\s+antonio\s+spurs)\b/i
    },
    {
      league: "MLB",
      regex: /\b(texas\s+rangers|baltimore\s+orioles|boston\s+red\s+sox|new\s+york\s+yankees|ny\s+yankees|tampa\s+bay\s+rays|toronto\s+blue\s+jays|chicago\s+white\s+sox|cleveland\s+guardians|detroit\s+tigers|kansas\s+city\s+royals|minnesota\s+twins|houston\s+astros|los\s+angeles\s+angels|la\s+angels|oakland\s+athletics|seattle\s+mariners|atlanta\s+braves|miami\s+marlins|new\s+york\s+mets|ny\s+mets|philadelphia\s+phillies|washington\s+nationals|chicago\s+cubs|cincinnati\s+reds|milwaukee\s+brewers|pittsburgh\s+pirates|st\.?\s*louis\s+cardinals|arizona\s+diamondbacks|colorado\s+rockies|los\s+angeles\s+dodgers|la\s+dodgers|san\s+diego\s+padres|san\s+francisco\s+giants)\b/i
    }
  ]
};

// packages/betslip/src/leagues/pwhl.ts
var PWHL_EXPLICIT_BADGE = /\b(pwhl|professional\s+women'?s\s+hockey(?:\s+league)?|walter\s+cup)\b/i;
var PWHL_ENABLED_LEAGUE_CATALOG = {
  badges: [
    { league: "PWHL", regex: PWHL_EXPLICIT_BADGE },
    { league: "NHL", regex: /\b(nhl|national\s+hockey\s+league|stanley\s+cup)\b/i },
    { league: "OTHER_HOCKEY", regex: /\b(ahl|khl|shl|ohl|whl|qmjhl|echl|iihf|liiga)\b/i },
    ...DEFAULT_LEAGUE_CATALOG.badges.filter((b) => b.league !== "OTHER_HOCKEY")
  ],
  markets: DEFAULT_LEAGUE_CATALOG.markets,
  teams: [
    {
      league: "PWHL",
      regex: /\b(boston\s+fleet|detroit\s+clutch|hamilton\s+havoc|minnesota\s+frost|montr[eé]al\s+victoire|new\s+york\s+sirens|ottawa\s+charge|seattle\s+torrent|san\s+jose\s+sea\s+lions|toronto\s+sceptres|vancouver\s+goldeneyes|vegas\s+vanguards)\b/i
    },
    ...DEFAULT_LEAGUE_CATALOG.teams
  ]
};

// packages/betslip/src/leagues/multi-sport.ts
var MULTI_SPORT_LEAGUE_CATALOG = {
  badges: [
    { league: "PWHL", regex: /\b(pwhl|professional\s+women'?s\s+hockey(?:\s+league)?|walter\s+cup)\b/i },
    { league: "NHL", regex: /\b(nhl|national\s+hockey\s+league|stanley\s+cup)\b/i },
    { league: "CFL", regex: /\b(cfl|canadian\s+football\s+league|grey\s+cup)\b/i },
    { league: "NFL", regex: /\b(nfl|national\s+football\s+league|super\s+bowl)\b/i },
    { league: "NCAAF", regex: /\b(ncaaf|college\s+football|cfb)\b/i },
    { league: "WNBA", regex: /\b(wnba)\b/i },
    { league: "NBA", regex: /\b(nba|national\s+basketball\s+association)\b/i },
    { league: "EUROLEAGUE", regex: /\b(euroleague)\b/i },
    { league: "NCAAB", regex: /\b(ncaab|college\s+basketball|cbb|march\s+madness)\b/i },
    { league: "MLB", regex: /\b(mlb|major\s+league\s+baseball|world\s+series)\b/i },
    { league: "EPL", regex: /\b(epl|english\s+premier\s+league|premier\s+league)\b/i },
    { league: "MLS", regex: /\b(mls|major\s+league\s+soccer)\b/i },
    { league: "UCL", regex: /\b(ucl|uefa\s+champions\s+league|champions\s+league)\b/i },
    { league: "LA_LIGA", regex: /\b(la\s+liga)\b/i },
    { league: "SERIE_A", regex: /\b(serie\s+a)\b/i },
    { league: "BUNDESLIGA", regex: /\b(bundesliga)\b/i },
    { league: "LIGUE_1", regex: /\b(ligue\s+1)\b/i },
    { league: "SOCCER", regex: /\b(uefa|fifa|world\s+cup|liga\s+mx|eredivisie|soccer)\b/i },
    { league: "UFC", regex: /\b(ufc)\b/i },
    { league: "BOXING", regex: /\b(boxing)\b/i },
    { league: "MMA", regex: /\b(mma|bellator|pfl)\b/i },
    { league: "ATP", regex: /\b(atp)\b/i },
    { league: "WTA", regex: /\b(wta)\b/i },
    { league: "TENNIS", regex: /\b(itf|grand\s+slam|wimbledon|roland\s+garros|us\s+open\s+tennis|australian\s+open|tennis)\b/i },
    { league: "PGA", regex: /\b(pga(?:\s+tour)?)\b/i },
    { league: "LIV", regex: /\b(liv\s+golf)\b/i },
    { league: "LPGA", regex: /\b(lpga)\b/i },
    { league: "GOLF", regex: /\b(dp\s+world\s+tour|masters\s+tournament|ryder\s+cup|golf)\b/i },
    { league: "NLL", regex: /\b(nll|national\s+lacrosse\s+league)\b/i },
    { league: "PLL", regex: /\b(pll|premier\s+lacrosse\s+league)\b/i },
    { league: "LACROSSE", regex: /\b(lacrosse)\b/i },
    { league: "F1", regex: /\b(formula\s*1|f1\b)\b/i },
    { league: "NASCAR", regex: /\b(nascar)\b/i },
    { league: "AHL", regex: /\b(ahl|american\s+hockey\s+league)\b/i },
    { league: "KHL", regex: /\b(khl)\b/i },
    { league: "IIHF", regex: /\b(iihf|world\s+juniors)\b/i },
    { league: "OTHER_HOCKEY", regex: /\b(shl|ohl|whl|qmjhl|echl|liiga)\b/i }
  ],
  markets: PWHL_ENABLED_LEAGUE_CATALOG.markets,
  teams: [
    ...PWHL_ENABLED_LEAGUE_CATALOG.teams,
    {
      league: "CFL",
      regex: /\b(bc\s+lions|calgary\s+stampeders|edmonton\s+elks|saskatchewan\s+roughriders|winnipeg\s+blue\s+bombers|hamilton\s+tiger-?cats|toronto\s+argonauts|ottawa\s+redblacks|montr[eé]al\s+alouettes)\b/i
    }
  ]
};

// packages/betslip/src/ai-sweat/platform.ts
function isMobileOrTabletDevice(userAgent, maxTouchPoints = 0) {
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(userAgent)) return true;
  return /Macintosh/i.test(userAgent) && maxTouchPoints > 1;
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
function setChildren(parent, children) {
  parent.replaceChildren(...children.filter((c) => c !== null && c !== void 0 && c !== false));
}

// packages/betslip/src/ui/tracker-sorting.ts
function populateSportLeagueSelect(doc, selectEl, openWagers, settledWagers, previousValue, defaultLeague = "OTHER", allOptionLabel) {
  const openGroups = buildSportLeagueFilterGroups(openWagers, defaultLeague);
  const allGroups = buildSportLeagueFilterGroups([...openWagers, ...settledWagers], defaultLeague);
  const openSportCounts = /* @__PURE__ */ new Map();
  const openLeagueCounts = /* @__PURE__ */ new Map();
  for (const g of openGroups) {
    openSportCounts.set(g.sportKey, g.count);
    for (const lg of g.leagues) {
      openLeagueCounts.set(lg.leagueId, lg.count);
    }
  }
  const formatCount = (openCount, totalCount) => {
    if (openCount > 0) return String(openCount);
    return `${totalCount} settled`;
  };
  const defaultTopLabel = allOptionLabel ?? (openWagers.length > 0 ? `All Open Wagers (${openWagers.length})` : "All Open Wagers");
  const validValues = /* @__PURE__ */ new Set(["ALL"]);
  const children = [h(doc, "option", { value: "ALL" }, [defaultTopLabel])];
  for (const grp of allGroups) {
    const optElements = [];
    if (grp.leagues.length >= 2) {
      validValues.add(grp.allSportValue);
      const sportCountStr = formatCount(openSportCounts.get(grp.sportKey) ?? 0, grp.count);
      optElements.push(
        h(doc, "option", { value: grp.allSportValue }, [`${grp.sportLabel} > All (${sportCountStr})`])
      );
    }
    for (const lg of grp.leagues) {
      validValues.add(lg.value);
      const lgCountStr = formatCount(openLeagueCounts.get(lg.leagueId) ?? 0, lg.count);
      optElements.push(
        h(doc, "option", { value: lg.value }, [`${lg.displayPath} (${lgCountStr})`])
      );
    }
    children.push(h(doc, "optgroup", { label: grp.sportLabel }, optElements));
  }
  setChildren(selectEl, children);
  const candidate = isSportLeagueFilter(previousValue) && validValues.has(previousValue) ? previousValue : "ALL";
  selectEl.value = candidate;
  return candidate;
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
function parseEnvelopeTimestampMs(env) {
  if (typeof env.updated_at_ms === "number" && Number.isFinite(env.updated_at_ms) && env.updated_at_ms > 0) {
    return Math.round(env.updated_at_ms);
  }
  const raw = typeof env.updatedAt === "string" && env.updatedAt.trim() ? env.updatedAt.trim() : typeof env.updated_at === "string" && env.updated_at.trim() ? env.updated_at.trim() : "";
  if (!raw) return 0;
  const ptMatch = /^(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2}(?::\d{2})?)\s+PT$/i.exec(raw);
  if (ptMatch) {
    const timePart = ptMatch[2].length === 5 ? `${ptMatch[2]}:00` : ptMatch[2];
    const parsedPt = Date.parse(`${ptMatch[1]}T${timePart}-07:00`);
    return Number.isFinite(parsedPt) ? parsedPt : 0;
  }
  const parsedIso = Date.parse(raw);
  return Number.isFinite(parsedIso) ? parsedIso : 0;
}
async function decryptLiveSweatEnvelopeWithMeta(envelope, keyB64Url, subtle = globalThis.crypto.subtle) {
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
    const payload = fromWireSweatEnvelope(parsed, true);
    if (!payload) return null;
    return { payload, updatedAtMs: parseEnvelopeTimestampMs(env) };
  } catch {
    return null;
  }
}

// packages/betslip/src/live-sweat/team-evaluator.ts
var TEAM_MARKETS = /* @__PURE__ */ new Set([
  "MONEYLINE",
  "ML",
  "SPREAD",
  "PUCK LINE",
  "RUN LINE",
  "POINT SPREAD",
  "TOTAL",
  "GAME TOTAL",
  "TEAM TOTAL",
  "DRAW",
  "60M DRAW"
]);
var SCOPED_TEAM_MARKET_RE = /^(?:([123])P|([1-4])Q|([12])H|(60M))\s+(TOTAL|TEAM TOTAL|SPREAD|PUCK LINE|RUN LINE|POINT SPREAD|MONEYLINE|ML|DRAW)$/;
function isTeamOrScopedGameMarket(mktKey) {
  return TEAM_MARKETS.has(mktKey) || SCOPED_TEAM_MARKET_RE.test(mktKey);
}
function roundCents(val) {
  const r = Math.round(val * 100) / 100;
  return Object.is(r, -0) ? 0 : r;
}
function computeToWinAmount(item, hideStakes) {
  if (hideStakes || item.stake <= 0) return 0;
  const netDec = item.odds !== 0 ? americanToNetDecimal(item.odds) : 100 / 110;
  return roundCents(item.stake * netDec);
}
function computeDisplayNetAmount(item, status, hideStakes) {
  if (hideStakes || item.stake <= 0) return 0;
  const toWin = computeToWinAmount(item, hideStakes);
  if (status === "CASHED" || status === "ON_PACE" || status === "PRE_GAME" || status === "UNMATCHED") {
    return toWin;
  }
  if (status === "SWEAT" || status === "BUSTED") {
    return -roundCents(item.stake);
  }
  return 0;
}
function computeRealizedPnl(item, status, hideStakes) {
  if (hideStakes || item.isPaper || item.stake <= 0) return 0;
  if (status === "CASHED") return computeToWinAmount(item, hideStakes);
  if (status === "BUSTED") return -roundCents(item.stake);
  return 0;
}
function badgeForStatus(status) {
  switch (status) {
    case "CASHED":
      return "CASHED";
    case "BUSTED":
      return "BUSTED";
    case "SWEAT":
      return "SWEAT";
    case "ON_PACE":
      return "ON PACE";
    case "PRE_GAME":
      return "PRE-GAME";
    case "PUSH_VOID":
      return "VOID / PUSH";
    case "UNMATCHED":
      return "UNLISTED";
  }
}
function buildEvaluatedWager(params) {
  const { index, item, status, currentStat, statHeadline, statDetail, hideStakes } = params;
  return {
    index,
    item,
    status,
    statusBadge: params.statusBadge ?? badgeForStatus(status),
    currentStat,
    statHeadline,
    statDetail,
    toWinAmount: computeToWinAmount(item, hideStakes),
    displayNetAmount: computeDisplayNetAmount(item, status, hideStakes),
    isVoidNoAction: Boolean(params.isVoidNoAction),
    realizedCashPnl: computeRealizedPnl(item, status, hideStakes)
  };
}
function evaluateScopedMarginOrDraw(baseMkt, teamScore, oppScore, lineNum, isThreeWayMl, effectiveState, effectiveRemFrac) {
  if (baseMkt === "DRAW") {
    if (effectiveState === "FINAL") return teamScore === oppScore ? "CASHED" : "BUSTED";
    return teamScore === oppScore ? "ON_PACE" : "SWEAT";
  }
  const isSpread = baseMkt === "SPREAD" || baseMkt === "PUCK LINE" || baseMkt === "RUN LINE" || baseMkt === "POINT SPREAD";
  const margin = isSpread && Number.isFinite(lineNum) ? teamScore + lineNum - oppScore : teamScore - oppScore;
  const block = resolveCompletedPaceBlocks(effectiveRemFrac);
  if (effectiveState === "FINAL") {
    if (margin > 0) return "CASHED";
    if (margin < 0) return "BUSTED";
    return isThreeWayMl && !isSpread ? "BUSTED" : "PUSH_VOID";
  }
  return margin < 0 || margin === 0 && block >= 3 ? "SWEAT" : "ON_PACE";
}
function evaluateTeamWager(index, item, matchup, mktKey, hideStakes) {
  const away = matchup.awayScore ?? 0;
  const home = matchup.homeScore ?? 0;
  const totalScore = away + home;
  const sideUpper = item.pick.toUpperCase();
  const isUnder = sideUpper === "UNDER";
  const lineNum = Number(item.line);
  if (matchup.state === "PRE") {
    return buildEvaluatedWager({
      index,
      item,
      status: "PRE_GAME",
      currentStat: null,
      statHeadline: "—",
      statDetail: matchup.clockLabel || "Scheduled",
      hideStakes
    });
  }
  const teamAbbr = item.team.toUpperCase();
  const isHome = teamAbbr === matchup.homeTeam;
  const teamScore = isHome ? home : away;
  const oppScore = isHome ? away : home;
  const scoreSummary = `${matchup.awayTeam} ${away} – ${matchup.homeTeam} ${home}`;
  const scopedHit = SCOPED_TEAM_MARKET_RE.exec(mktKey);
  const periodNum = scopedHit?.[1] ? Number(scopedHit[1]) : scopedHit?.[2] ? Number(scopedHit[2]) : null;
  const isReg60m = scopedHit?.[4] === "60M" || mktKey === "60M DRAW";
  const baseMkt = scopedHit?.[5] ?? (mktKey === "60M DRAW" ? "DRAW" : mktKey === "GAME TOTAL" ? "TOTAL" : mktKey);
  const totalRegPeriods = scopedHit?.[2] ? 4 : 3;
  if (periodNum !== null) {
    const unitTag = scopedHit?.[2] ? `${periodNum}Q` : `${periodNum}P`;
    const curPeriod = matchup.currentPeriod ?? 0;
    if (matchup.state === "LIVE" && curPeriod > 0 && curPeriod < periodNum) {
      return buildEvaluatedWager({
        index,
        item,
        status: "PRE_GAME",
        currentStat: null,
        statHeadline: "—",
        statDetail: `${matchup.clockLabel || "Live"} • Starts ${unitTag}`,
        hideStakes
      });
    }
    const hasPeriodScores = Boolean(matchup.awayPeriodScores && matchup.homePeriodScores) && (matchup.awayPeriodScores?.length ?? 0) >= periodNum && (matchup.homePeriodScores?.length ?? 0) >= periodNum;
    if (!hasPeriodScores) {
      if (baseMkt === "TOTAL" && isUnder && matchup.state === "FINAL" && Number.isFinite(lineNum) && totalScore < lineNum) {
        return buildEvaluatedWager({
          index,
          item,
          status: "CASHED",
          currentStat: totalScore,
          statHeadline: `${unitTag} Total`,
          statDetail: scoreSummary,
          hideStakes
        });
      }
      return buildEvaluatedWager({
        index,
        item,
        status: "ON_PACE",
        statusBadge: "LIVE",
        currentStat: null,
        statHeadline: item.market,
        statDetail: scoreSummary,
        hideStakes
      });
    }
    const pAway = matchup.awayPeriodScores[periodNum - 1];
    const pHome = matchup.homePeriodScores[periodNum - 1];
    const pTot = pAway + pHome;
    const pTeam = isHome ? pHome : pAway;
    const pOpp = isHome ? pAway : pHome;
    const periodEnded = matchup.state === "FINAL" || curPeriod > periodNum || new RegExp(`\\bend\\s+of\\s+${periodNum}`, "i").test(matchup.clockLabel);
    const pState = periodEnded ? "FINAL" : "LIVE";
    const pRem = periodEnded ? 0 : Math.min(1, Math.max(0, resolveRemainingFraction(matchup) * totalRegPeriods - (totalRegPeriods - periodNum)));
    const pSummary = `${unitTag}: ${matchup.awayTeam} ${pAway} – ${matchup.homeTeam} ${pHome}`;
    if ((baseMkt === "TOTAL" || baseMkt === "TEAM TOTAL") && Number.isFinite(lineNum)) {
      const val = baseMkt === "TEAM TOTAL" ? pTeam : pTot;
      const status3 = evaluateLivePaceStatus(val, lineNum, isUnder, pState, pRem);
      return buildEvaluatedWager({
        index,
        item,
        status: status3,
        currentStat: val,
        statHeadline: baseMkt === "TEAM TOTAL" ? `${val} ${teamAbbr} (${unitTag})` : `${val} (${unitTag})`,
        statDetail: pSummary,
        hideStakes
      });
    }
    const status2 = evaluateScopedMarginOrDraw(baseMkt, pTeam, pOpp, lineNum, true, pState, pRem);
    return buildEvaluatedWager({
      index,
      item,
      status: status2,
      currentStat: pTeam,
      statHeadline: pSummary,
      statDetail: matchup.clockLabel,
      hideStakes
    });
  }
  if (isReg60m) {
    const curPeriod = matchup.currentPeriod ?? 0;
    const inOrPastOt = curPeriod > 3 || /\b(?:ot|overtime|so|shootout)\b/i.test(matchup.clockLabel);
    let regAway = away;
    let regHome = home;
    if ((matchup.awayPeriodScores?.length ?? 0) >= 3 && (matchup.homePeriodScores?.length ?? 0) >= 3) {
      regAway = (matchup.awayPeriodScores[0] ?? 0) + (matchup.awayPeriodScores[1] ?? 0) + (matchup.awayPeriodScores[2] ?? 0);
      regHome = (matchup.homePeriodScores[0] ?? 0) + (matchup.homePeriodScores[1] ?? 0) + (matchup.homePeriodScores[2] ?? 0);
    } else if (inOrPastOt && matchup.state === "FINAL") {
      const tied = Math.min(away, home);
      regAway = tied;
      regHome = tied;
    }
    const regState = matchup.state === "FINAL" || inOrPastOt ? "FINAL" : "LIVE";
    const regRem = regState === "FINAL" ? 0 : resolveRemainingFraction(matchup);
    const regTot = regAway + regHome;
    const regTeam = isHome ? regHome : regAway;
    const regOpp = isHome ? regAway : regHome;
    const regSummary = `60m: ${matchup.awayTeam} ${regAway} – ${matchup.homeTeam} ${regHome}`;
    if ((baseMkt === "TOTAL" || baseMkt === "TEAM TOTAL") && Number.isFinite(lineNum)) {
      const val = baseMkt === "TEAM TOTAL" ? regTeam : regTot;
      const status3 = evaluateLivePaceStatus(val, lineNum, isUnder, regState, regRem);
      return buildEvaluatedWager({
        index,
        item,
        status: status3,
        currentStat: val,
        statHeadline: baseMkt === "TEAM TOTAL" ? `${val} ${teamAbbr} (60m)` : `${val} (60m)`,
        statDetail: regSummary,
        hideStakes
      });
    }
    const status2 = evaluateScopedMarginOrDraw(baseMkt, regTeam, regOpp, lineNum, true, regState, regRem);
    return buildEvaluatedWager({
      index,
      item,
      status: status2,
      currentStat: regTeam,
      statHeadline: regSummary,
      statDetail: matchup.clockLabel,
      hideStakes
    });
  }
  if ((baseMkt === "TOTAL" || baseMkt === "TEAM TOTAL") && Number.isFinite(lineNum)) {
    const val = baseMkt === "TEAM TOTAL" ? teamScore : totalScore;
    const status2 = evaluateLivePaceStatus(val, lineNum, isUnder, matchup.state, resolveRemainingFraction(matchup));
    return buildEvaluatedWager({
      index,
      item,
      status: status2,
      currentStat: val,
      statHeadline: baseMkt === "TEAM TOTAL" ? `${val} ${teamAbbr} Goals` : `${val} Total`,
      statDetail: scoreSummary,
      hideStakes,
      isVoidNoAction: false
    });
  }
  const status = evaluateScopedMarginOrDraw(
    baseMkt,
    teamScore,
    oppScore,
    lineNum,
    false,
    matchup.state,
    resolveRemainingFraction(matchup)
  );
  return buildEvaluatedWager({
    index,
    item,
    status,
    currentStat: teamScore,
    statHeadline: scoreSummary,
    statDetail: matchup.clockLabel,
    hideStakes,
    isVoidNoAction: false
  });
}

// packages/betslip/src/live-sweat/evaluator.ts
var GAME_CLOCK_PACE_SEGMENTS = 6;
var PACE_SAFETY_MARGIN = 1 / GAME_CLOCK_PACE_SEGMENTS;
function resolveRemainingFraction(matchup) {
  if (matchup.state === "PRE") return 1;
  if (matchup.state === "FINAL") return 0;
  if (typeof matchup.remainingFraction === "number" && Number.isFinite(matchup.remainingFraction)) {
    return Math.min(1, Math.max(0, matchup.remainingFraction));
  }
  return matchup.isLateGame ? 0.2 : 2 / 3;
}
function resolveCompletedPaceBlocks(remainingFraction) {
  const r = Math.min(1, Math.max(0, remainingFraction));
  return Math.min(
    GAME_CLOCK_PACE_SEGMENTS - 1,
    Math.max(0, Math.floor((1 - r) * GAME_CLOCK_PACE_SEGMENTS + 1e-9))
  );
}
function evaluateLivePaceStatus(current, line, isUnder, state, remainingFraction) {
  if (state === "PRE") return "PRE_GAME";
  if (!isUnder && current > line) return "CASHED";
  if (isUnder && current > line) return "BUSTED";
  if (state === "FINAL") {
    if (current === line) return "PUSH_VOID";
    return isUnder ? "CASHED" : "BUSTED";
  }
  const block = resolveCompletedPaceBlocks(remainingFraction);
  const thresholdCount = Math.max(1, Math.floor(line) + 1);
  if (!isUnder) {
    const required = thresholdCount === 1 ? block >= 3 ? 1 : 0 : Math.floor(block * thresholdCount / GAME_CLOCK_PACE_SEGMENTS + 1e-9);
    return current >= required ? "ON_PACE" : "SWEAT";
  }
  if (block === 0) return "SWEAT";
  if (thresholdCount === 1) {
    return block >= 3 && current === 0 ? "ON_PACE" : "SWEAT";
  }
  const allowance = block * thresholdCount / GAME_CLOCK_PACE_SEGMENTS;
  return allowance >= 1 - 1e-9 && current < allowance - 1e-9 ? "ON_PACE" : "SWEAT";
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
function isSettledVoidResultText(rawResult) {
  const clean = String(rawResult || "").trim();
  if (!clean) return false;
  return /\b(?:dnp|void|no\s*action|scratch|refund|cancel)/i.test(clean);
}
function evaluatePlayerProp(index, item, matchup, allDateMatchups, mktKey, hideStakes) {
  const itemTeam = item.team.trim().toUpperCase();
  const belongsToMatchupTeam = Boolean(matchup && itemTeam) && (itemTeam === matchup.awayTeam.toUpperCase() || itemTeam === matchup.homeTeam.toUpperCase());
  if (matchup?.state === "PRE" && (belongsToMatchupTeam || !itemTeam)) {
    return buildEvaluatedWager({
      index,
      item,
      status: "PRE_GAME",
      currentStat: null,
      statHeadline: "—",
      statDetail: matchup.clockLabel || "Pre-Game",
      hideStakes
    });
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
    return buildEvaluatedWager({
      index,
      item,
      status: "PRE_GAME",
      currentStat: null,
      statHeadline: "—",
      statDetail: activeMatchup?.clockLabel || "Pre-Game",
      hideStakes
    });
  }
  if (!hit) {
    const isFinalDnp = activeMatchup.state === "FINAL";
    const status2 = isFinalDnp ? "PUSH_VOID" : "UNMATCHED";
    return buildEvaluatedWager({
      index,
      item,
      status: status2,
      statusBadge: isFinalDnp ? "DNP / VOID" : "NOT IN LINEUP",
      currentStat: null,
      statHeadline: "—",
      statDetail: isFinalDnp ? "Did not dress in final boxscore (refund/void)" : "Not yet listed in active game boxscore",
      hideStakes,
      isVoidNoAction: isFinalDnp
    });
  }
  const statVal = hit.statsByMarket[mktKey];
  const lineNum = item.line !== "" ? Number(item.line) : 0.5;
  if (statVal === void 0 || !Number.isFinite(lineNum)) {
    return buildEvaluatedWager({
      index,
      item,
      status: "ON_PACE",
      statusBadge: "LIVE",
      currentStat: null,
      statHeadline: item.market,
      statDetail: hit.summaryText,
      hideStakes
    });
  }
  const isUnder = item.pick.toUpperCase() === "UNDER";
  const status = evaluateLivePaceStatus(
    statVal,
    lineNum,
    isUnder,
    activeMatchup.state,
    resolveRemainingFraction(activeMatchup)
  );
  return buildEvaluatedWager({
    index,
    item,
    status,
    currentStat: statVal,
    statHeadline: `${statVal} ${item.market}`,
    statDetail: hit.summaryText,
    hideStakes,
    isVoidNoAction: false
  });
}
function evaluateLiveSweat(payload, matchupsByLeagueDate) {
  let index = 1;
  let cashWagerCount = 0;
  let cashedCount = 0;
  let bustedCount = 0;
  let sweatCount = 0;
  let liveOnPaceCount = 0;
  let preGameCount = 0;
  let pushVoidCount = 0;
  let totalCashRisk = 0;
  let activeCashRisk = 0;
  let realizedCashPnl = 0;
  let cashedNetWon = 0;
  let bustedNetLost = 0;
  let sweatPotentialLost = 0;
  let onPacePotentialWon = 0;
  let preGameStaked = 0;
  let settledActionStaked = 0;
  const groups = payload.groups.map((grp) => {
    const key = `${grp.league.toUpperCase()}|${grp.gameDate}`;
    const dateMatchups = matchupsByLeagueDate.get(key) ?? [];
    const matchup = findMatchupForGroup(grp, dateMatchups);
    const allItemsSettled = grp.items.length > 0 && grp.items.every((it) => Boolean(it.settledGrade));
    const state = matchup?.state ?? (allItemsSettled ? "FINAL" : "PRE");
    const clockLabel = matchup?.clockLabel || (allItemsSettled ? "Final" : grp.startTime || "Scheduled");
    const remainingFraction = matchup ? resolveRemainingFraction(matchup) : state === "FINAL" ? 0 : 1;
    const wagers = grp.items.map((item) => {
      const mktKey = canonicalSweatMarketKey(item.market);
      const rawEv = isTeamOrScopedGameMarket(mktKey) ? matchup ? evaluateTeamWager(index++, item, matchup, mktKey, payload.hideStakes) : buildEvaluatedWager({
        index: index++,
        item,
        status: "PRE_GAME",
        currentStat: null,
        statHeadline: "—",
        statDetail: grp.startTime || "Scheduled",
        hideStakes: payload.hideStakes
      }) : evaluatePlayerProp(index++, item, matchup, dateMatchups, mktKey, payload.hideStakes);
      const settledStatus = settledGradeToStatus(item.settledGrade);
      let ev = rawEv;
      if (settledStatus !== null) {
        const hasLiveBoxscoreStat = rawEv.currentStat !== null && rawEv.status !== "PRE_GAME";
        const normalizedSettled = normalizeSettledStatHeadline(item.settledResult);
        const fallbackHeadline = normalizedSettled || (settledStatus === "CASHED" ? "Settled WIN" : settledStatus === "BUSTED" ? "Settled LOSS" : "Settled PUSH");
        const isHalfLineProp = /\.5$/.test(item.line.trim());
        const settledVoidNoAction = settledStatus === "PUSH_VOID" && (isSettledVoidResultText(item.settledResult) || rawEv.isVoidNoAction || !normalizedSettled && isHalfLineProp);
        ev = buildEvaluatedWager({
          index: rawEv.index,
          item,
          status: settledStatus,
          currentStat: rawEv.currentStat,
          statHeadline: hasLiveBoxscoreStat ? rawEv.statHeadline : fallbackHeadline,
          statDetail: hasLiveBoxscoreStat ? rawEv.statDetail : "Settled in Wager Tracker",
          hideStakes: payload.hideStakes,
          isVoidNoAction: settledVoidNoAction
        });
      }
      const isCashStake = !item.isPaper && item.stake > 0 && !payload.hideStakes;
      if (isCashStake) {
        totalCashRisk += item.stake;
        if (ev.status !== "CASHED" && ev.status !== "BUSTED" && ev.status !== "PUSH_VOID") {
          activeCashRisk += item.stake;
        }
        if (ev.status === "CASHED") {
          cashedNetWon += ev.toWinAmount;
          settledActionStaked += item.stake;
        } else if (ev.status === "BUSTED") {
          bustedNetLost -= item.stake;
          settledActionStaked += item.stake;
        } else if (ev.status === "PUSH_VOID" && !ev.isVoidNoAction) {
          settledActionStaked += item.stake;
        } else if (ev.status === "SWEAT") {
          sweatPotentialLost -= item.stake;
        } else if (ev.status === "PRE_GAME") {
          preGameStaked += item.stake;
        } else if (ev.status === "ON_PACE" || ev.status === "UNMATCHED") {
          onPacePotentialWon += ev.toWinAmount;
        }
      }
      realizedCashPnl += ev.realizedCashPnl;
      if (!item.isPaper) {
        cashWagerCount += 1;
        if (ev.status === "CASHED") cashedCount += 1;
        else if (ev.status === "BUSTED") bustedCount += 1;
        else if (ev.status === "SWEAT") sweatCount += 1;
        else if (ev.status === "PRE_GAME") preGameCount += 1;
        else if (ev.status === "PUSH_VOID") pushVoidCount += 1;
        else liveOnPaceCount += 1;
      }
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
      remainingFraction,
      wagers
    };
  });
  const roundedPnl = roundCents(realizedCashPnl);
  const roundedSettledAction = roundCents(settledActionStaked);
  const rawReturnPct = roundedSettledAction > 0 ? Math.round(roundedPnl / roundedSettledAction * 1e3) / 10 : 0;
  const returnPct = Object.is(rawReturnPct, -0) ? 0 : rawReturnPct;
  return {
    title: payload.title,
    hideStakes: payload.hideStakes,
    groups,
    summary: {
      totalCount: cashWagerCount,
      cashedCount,
      bustedCount,
      sweatCount,
      liveOnPaceCount,
      preGameCount,
      pushVoidCount,
      totalCashRisk: roundCents(totalCashRisk),
      activeCashRisk: roundCents(activeCashRisk),
      realizedCashPnl: roundedPnl,
      cashedNetWon: roundCents(cashedNetWon),
      bustedNetLost: roundCents(bustedNetLost),
      sweatPotentialLost: roundCents(sweatPotentialLost),
      onPacePotentialWon: roundCents(onPacePotentialWon),
      preGameStaked: roundCents(preGameStaked),
      settledActionStaked: roundedSettledAction,
      returnPct
    }
  };
}

// packages/betslip/src/live-sweat/notifications.ts
var SETTLED_NOTIFICATION_OPTIONS = [
  { value: "off", label: "Alerts: Off" },
  { value: "all", label: "Notify: Every Settled" },
  { value: "win_only", label: "Notify: Wins Only" },
  { value: "loss_only", label: "Notify: Losses Only" },
  { value: "other_only", label: "Notify: Push / Void Only" }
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
function urlBase64ToUint8Array(base64UrlKey) {
  const clean = base64UrlKey.trim().replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - clean.length % 4) % 4;
  const padded = clean + "=".repeat(padLen);
  const raw = atob(padded);
  const buf = new ArrayBuffer(raw.length);
  const out = new Uint8Array(buf);
  for (let i = 0; i < raw.length; i++) {
    out[i] = raw.charCodeAt(i);
  }
  return out;
}
function normalizePushSubscription(sub) {
  if (!sub || !sub.endpoint) return null;
  const json = typeof sub.toJSON === "function" ? sub.toJSON() : void 0;
  return {
    endpoint: json?.endpoint ?? sub.endpoint,
    expirationTime: json?.expirationTime ?? sub.expirationTime ?? null,
    keys: {
      p256dh: json?.keys?.p256dh ?? "",
      auth: json?.keys?.auth ?? ""
    }
  };
}
var MODE_STORAGE_KEY = "vl_sweat_notify_mode";
var SEEN_STORAGE_KEY = "vl_sweat_notified_map_v1";
function createBrowserNotifierHost(win) {
  const getNotifCtor = () => {
    const ctor = win.Notification;
    return typeof ctor === "function" ? ctor : null;
  };
  const getPushManager = async () => {
    if (!("serviceWorker" in win.navigator) || !win.navigator.serviceWorker) return null;
    try {
      const reg = await win.navigator.serviceWorker.getRegistration();
      return reg?.pushManager ?? null;
    } catch {
      return null;
    }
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
    },
    supportsWebPush() {
      return Boolean(
        getNotifCtor() && "serviceWorker" in win.navigator && win.navigator.serviceWorker && "PushManager" in win
      );
    },
    async getWebPushSubscription() {
      const pm = await getPushManager();
      if (!pm) return null;
      return normalizePushSubscription(await pm.getSubscription());
    },
    async subscribeWebPush(vapidPublicKey) {
      const pm = await getPushManager();
      if (!pm || !vapidPublicKey.trim()) return null;
      const existing = await pm.getSubscription();
      if (existing) return normalizePushSubscription(existing);
      const created = await pm.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey)
      });
      return normalizePushSubscription(created);
    },
    async unsubscribeWebPush() {
      const pm = await getPushManager();
      if (!pm) return null;
      const existing = await pm.getSubscription();
      if (!existing) return null;
      const endpoint = existing.endpoint;
      await existing.unsubscribe();
      return endpoint;
    }
  };
}
function wagerSignature(gameDate, w) {
  const it = w.item;
  return `${gameDate}|${it.team}|${it.player.toLowerCase()}|${it.market.toUpperCase()}|${it.pick.toUpperCase()}|${it.line}`;
}
function formatAlertCopy(w, outcome, hideStakes) {
  const it = w.item;
  const prefix = outcome === "WIN" ? "CASHED" : outcome === "LOSS" ? "BUSTED" : "VOID / PUSH";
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
  constructor(host, onDispatched, webPushConfig) {
    this.host = host;
    this.onDispatched = onDispatched;
    this.webPushConfig = webPushConfig ?? null;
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
  webPushConfig = null;
  observedSignatures = /* @__PURE__ */ new Set();
  notifiedOutcomes = /* @__PURE__ */ new Map();
  getMode() {
    return this.mode;
  }
  /** Attaches or updates the optional VAPID Web Push transport for closed-app PWA background push delivery. */
  configureWebPush(config) {
    this.webPushConfig = config;
  }
  supportsWebPush() {
    return Boolean(this.host.supportsWebPush?.());
  }
  /** Synchronizes the browser's W3C `PushManager` subscription with the active notification mode. */
  async syncWebPushSubscription() {
    if (!this.webPushConfig) return null;
    if (this.mode === "off") {
      const endpoint = await this.host.unsubscribeWebPush?.();
      if (endpoint && this.webPushConfig.unregisterSubscription) {
        await this.webPushConfig.unregisterSubscription(endpoint);
      }
      return null;
    }
    if (this.host.getPermission() !== "granted") return null;
    const sub = await this.host.subscribeWebPush?.(this.webPushConfig.vapidPublicKey) ?? null;
    if (sub && this.webPushConfig.registerSubscription) {
      await this.webPushConfig.registerSubscription(sub, this.mode);
    }
    return sub;
  }
  async setMode(next) {
    this.mode = next;
    this.host.writeStorage(MODE_STORAGE_KEY, next);
    if (next === "off") {
      const pushSubscription2 = await this.syncWebPushSubscription();
      return { mode: next, permission: this.host.getPermission(), pushSubscription: pushSubscription2 };
    }
    let perm = this.host.getPermission();
    if (perm === "default") {
      perm = await this.host.requestPermission();
    }
    const pushSubscription = perm === "granted" ? await this.syncWebPushSubscription() : null;
    return { mode: next, permission: perm, pushSubscription };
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
      const prefix = outcome === "WIN" ? "CASHED" : outcome === "LOSS" ? "BUSTED" : "VOID / PUSH";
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

// packages/betslip/src/live-sweat/view-render.ts
function formatSignedCurrency(val) {
  const abs = Math.abs(val).toFixed(2);
  if (val > 0) return `+$${abs}`;
  if (val < 0) return `-$${abs}`;
  return "$0.00";
}
function formatPlainCurrency(val) {
  return `$${Math.abs(val).toFixed(2)}`;
}
function formatSignedPercent(val) {
  const abs = Math.abs(val).toFixed(1);
  if (val > 0) return `+${abs}%`;
  if (val < 0) return `-${abs}%`;
  return "0.0%";
}
function formatSweatDateHeading(rawTitle) {
  const clean = String(rawTitle || "").trim();
  if (!clean || /^VectorLine\s+Live\s+Sweat$/i.test(clean)) return "Today";
  return clean.replace(/\s+—\s+.*?\bSweat\b.*$/i, "").trim() || clean;
}
function groupOrderKey(grp) {
  const g = grp.group;
  if (g.awayTeam && g.homeTeam) return `${g.league}|${g.gameDate}|${g.awayTeam}@${g.homeTeam}`;
  if (g.gameId) return `${g.league}|${g.gameId}`;
  return `${g.league}|${g.gameDate}|${g.items[0]?.team ?? ""}|${g.items[0]?.player ?? ""}`;
}
function isTerminalStatus(status) {
  return status === "CASHED" || status === "BUSTED" || status === "PUSH_VOID";
}
function hasDecidedCashGroupNet(grp) {
  const cashWagers = grp.wagers.filter((w) => !w.item.isPaper);
  if (cashWagers.length === 0) return false;
  const allCashTerminal = cashWagers.every((w) => isTerminalStatus(w.status));
  const hasCashCashedOrBusted = cashWagers.some((w) => w.status === "CASHED" || w.status === "BUSTED");
  return allCashTerminal && hasCashCashedOrBusted;
}
function isGroupAllDecided(grp) {
  if (grp.wagers.length === 0) return false;
  const cashWagers = grp.wagers.filter((w) => !w.item.isPaper);
  if (cashWagers.length > 0) {
    return hasDecidedCashGroupNet(grp);
  }
  const allTerminal = grp.wagers.every((w) => isTerminalStatus(w.status));
  const hasCashedOrBusted = grp.wagers.some((w) => w.status === "CASHED" || w.status === "BUSTED");
  return allTerminal && hasCashedOrBusted;
}
function computeGroupDecidedNetPnl(grp) {
  let sum = 0;
  for (const w of grp.wagers) {
    if (!w.item.isPaper && (w.status === "CASHED" || w.status === "BUSTED")) {
      sum += w.realizedCashPnl;
    }
  }
  const rounded = Math.round(sum * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}
function groupSortTier(grp) {
  if (grp.state === "FINAL" || isGroupAllDecided(grp)) return 2;
  if (grp.state === "LIVE") return 0;
  return 1;
}
function sortLiveSweatGroups(groups) {
  return [...groups].map((grp, idx) => ({ grp, idx })).sort((a, b) => {
    const tierA = groupSortTier(a.grp);
    const tierB = groupSortTier(b.grp);
    if (tierA !== tierB) return tierA - tierB;
    if (tierA === 0) {
      const remDiff = a.grp.remainingFraction - b.grp.remainingFraction;
      if (Math.abs(remDiff) > 1e-6) return remDiff;
    }
    if (tierA === 1) {
      const dateA = a.grp.group.gameDate || "9999-99-99";
      const dateB = b.grp.group.gameDate || "9999-99-99";
      if (dateA !== dateB) return dateA.localeCompare(dateB);
      const startDiff = parsePtMinutes(a.grp.group.startTime) - parsePtMinutes(b.grp.group.startTime);
      if (startDiff !== 0) return startDiff;
    }
    return a.idx - b.idx;
  }).map((entry) => entry.grp);
}
function matchesDashboardFilter(wager, filter) {
  if (filter === null) return true;
  if (wager.item.isPaper) return false;
  if (filter === "CASHED") return wager.status === "CASHED";
  if (filter === "BUSTED") return wager.status === "BUSTED";
  if (filter === "SWEAT") return wager.status === "SWEAT";
  if (filter === "ON_PACE") return wager.status === "ON_PACE" || wager.status === "UNMATCHED";
  if (filter === "PRE_GAME") return wager.status === "PRE_GAME";
  return wager.status === "CASHED" || wager.status === "BUSTED" || wager.status === "PUSH_VOID";
}
function dashboardFilterLabel(filter) {
  switch (filter) {
    case "CASHED":
      return "Cashed";
    case "BUSTED":
      return "Busted";
    case "SWEAT":
      return "Sweat";
    case "ON_PACE":
      return "On Pace";
    case "PRE_GAME":
      return "Pre-Game";
    case "NET_WIN":
      return "Net Win";
  }
}
function renderHeaderBrandLogo(doc, brandLogoUrl, brandMonogram) {
  const wrap = h(doc, "span", { class: "vls-header-logo", "aria-hidden": "true" }, []);
  if (brandLogoUrl) {
    const img = h(doc, "img", {
      class: "vls-header-logo-img",
      src: brandLogoUrl,
      alt: "",
      width: 24,
      height: 24,
      decoding: "async"
    });
    img.addEventListener("error", () => {
      wrap.replaceChildren(h(doc, "span", { class: "vls-header-monogram" }, [brandMonogram || "VL"]));
    });
    wrap.appendChild(img);
  } else {
    wrap.appendChild(h(doc, "span", { class: "vls-header-monogram" }, [brandMonogram || "VL"]));
  }
  return wrap;
}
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
      width: 16,
      height: 16,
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
function formatRightColumnNet(w, hideStakes) {
  if (hideStakes || w.item.stake <= 0) return "—";
  if (w.status === "PUSH_VOID") return "$0.00";
  return formatSignedCurrency(w.displayNetAmount);
}
function accessibleStatusName(status) {
  switch (status) {
    case "CASHED":
      return "Cashed";
    case "BUSTED":
      return "Busted";
    case "SWEAT":
      return "Sweat";
    case "ON_PACE":
      return "On Pace";
    case "PRE_GAME":
      return "Pre-Game";
    case "PUSH_VOID":
      return "Push / Void";
    case "UNMATCHED":
      return "Unlisted";
  }
}
function renderWagerRow(doc, w, hideStakes, brandLogoUrl, brandMonogram) {
  const it = w.item;
  const oddsStr = it.odds !== 0 ? ` (${formatSignedOdds(it.odds, { zeroAsBlank: true })})` : "";
  const propExpr = formatPropExpression(it.market, it.pick, it.line);
  const teamPart = it.team ? ` (${it.team})` : "";
  const maxEdgeBadge = renderLiveSweatMaxEdgeBadge(doc, it, brandLogoUrl, brandMonogram);
  const statusSlug = w.status.toLowerCase();
  const stakeText = !hideStakes && it.stake > 0 ? formatPlainCurrency(it.stake) : "—";
  const rightNetText = formatRightColumnNet(w, hideStakes);
  const rowAria = `${it.player}${teamPart}, ${propExpr}${oddsStr}, ${accessibleStatusName(w.status)}`;
  return h(
    doc,
    "li",
    {
      class: `vls-wager vls-status-${statusSlug}`,
      "data-vls-status": w.status,
      "aria-label": rowAria
    },
    [
      h(doc, "div", { class: "vls-wager-stake-col" }, [
        stakeText,
        it.isPaper ? h(doc, "span", { class: "vls-paper-tag" }, ["PAPER"]) : null
      ]),
      h(doc, "div", { class: "vls-wager-info-col" }, [
        h(doc, "div", { class: "vls-wager-player" }, [
          maxEdgeBadge,
          h(doc, "span", { class: "vls-wager-player-name" }, [`${it.player}${teamPart}`])
        ]),
        h(doc, "div", { class: "vls-wager-market" }, [`${propExpr}${oddsStr}`]),
        h(doc, "div", { class: "vls-wager-detail" }, [w.statDetail])
      ]),
      h(doc, "div", { class: "vls-wager-stat-col" }, [w.statHeadline]),
      h(doc, "div", { class: `vls-wager-net-col vls-net-${statusSlug}` }, [rightNetText])
    ]
  );
}
function renderGroupCard(doc, grp, wagersToRender, hideStakes, brandLogoUrl, brandMonogram) {
  const g = grp.group;
  const matchupTitle = g.awayTeam && g.homeTeam ? `${g.awayTeam} @ ${g.homeTeam}` : g.awayTeam || g.homeTeam || `${g.league} Matchup`;
  const scoreText = grp.state === "PRE" || grp.awayScore === null || grp.homeScore === null ? g.startTime || "Pre-Game" : `${g.awayTeam} ${grp.awayScore} – ${g.homeTeam} ${grp.homeScore}`;
  const allDecided = isGroupAllDecided(grp);
  const showCashNetPill = hasDecidedCashGroupNet(grp) && !hideStakes;
  const stateClass = allDecided ? "final" : grp.state.toLowerCase();
  const rightHeaderPill = showCashNetPill ? (() => {
    const gameNet = computeGroupDecidedNetPnl(grp);
    const formattedNet = formatSignedCurrency(gameNet);
    const toneClass = gameNet > 0 ? "vls-game-net-pos" : gameNet < 0 ? "vls-game-net-neg" : "vls-game-net-even";
    return h(
      doc,
      "span",
      {
        class: `vls-game-net ${toneClass}`,
        "data-vls-game-net": formattedNet,
        "aria-label": `${matchupTitle} net result ${formattedNet}`
      },
      [formattedNet]
    );
  })() : h(doc, "span", { class: `vls-clock vls-clock-${stateClass}` }, [grp.clockLabel]);
  return h(doc, "section", { class: `vls-card vls-game-${stateClass}`, "data-vls-matchup": matchupTitle }, [
    h(doc, "header", { class: "vls-card-head" }, [
      h(doc, "div", {}, [
        h(doc, "span", { class: "vls-league-tag" }, [g.league]),
        h(doc, "strong", { class: "vls-matchup" }, [matchupTitle])
      ]),
      h(doc, "div", { class: "vls-score-wrap" }, [
        h(doc, "span", { class: "vls-score" }, [scoreText]),
        rightHeaderPill
      ])
    ]),
    h(
      doc,
      "ul",
      { class: "vls-list", "aria-label": `${matchupTitle} wagers` },
      wagersToRender.map((w) => renderWagerRow(doc, w, hideStakes, brandLogoUrl, brandMonogram))
    )
  ]);
}
function renderSummaryBar(doc, card, activeFilter, onToggleFilter) {
  const s = card.summary;
  const showMoney = !card.hideStakes;
  const buildPill = (key, toneClass, title, mainValue, bottomValue) => {
    const isActive = activeFilter === key;
    const btn = h(
      doc,
      "button",
      {
        type: "button",
        class: `vls-kpi ${toneClass}${isActive ? " vls-kpi-active" : ""}`,
        "data-vls-filter": key,
        "aria-pressed": isActive ? "true" : "false",
        "aria-label": `Filter by ${title}`
      },
      [
        h(doc, "span", { class: "vls-kpi-lbl" }, [title]),
        h(doc, "span", { class: "vls-kpi-val" }, [mainValue]),
        bottomValue !== null ? h(doc, "span", { class: "vls-kpi-amt" }, [bottomValue]) : null
      ]
    );
    btn.addEventListener("click", () => onToggleFilter(key));
    return btn;
  };
  const netWinTone = s.realizedCashPnl > 0 ? "vls-kpi-cashed" : s.realizedCashPnl < 0 ? "vls-kpi-busted" : "vls-kpi-pre";
  const pills = [
    buildPill("CASHED", "vls-kpi-cashed", "Cashed", String(s.cashedCount), showMoney ? formatSignedCurrency(s.cashedNetWon) : null),
    buildPill("BUSTED", "vls-kpi-busted", "Busted", String(s.bustedCount), showMoney ? formatSignedCurrency(s.bustedNetLost) : null),
    buildPill("SWEAT", "vls-kpi-sweat", "Sweat", String(s.sweatCount), showMoney ? formatSignedCurrency(s.sweatPotentialLost) : null),
    buildPill("ON_PACE", "vls-kpi-pace", "On Pace", String(s.liveOnPaceCount), showMoney ? formatSignedCurrency(s.onPacePotentialWon) : null),
    buildPill("PRE_GAME", "vls-kpi-pre", "Pre-Game", String(s.preGameCount), showMoney ? formatPlainCurrency(s.preGameStaked) : null)
  ];
  if (showMoney) {
    pills.push(
      buildPill(
        "NET_WIN",
        netWinTone,
        "Net Win",
        formatSignedCurrency(s.realizedCashPnl),
        formatSignedPercent(s.returnPct)
      )
    );
  }
  return h(
    doc,
    "section",
    {
      class: `vls-kpis${activeFilter !== null ? " vls-kpis-filtered" : ""}`,
      "aria-label": "Wager tracker summary"
    },
    pills
  );
}

// packages/betslip/src/live-sweat/view.ts
var SAVED_SYNC_KEY_STORAGE = "vl_live_sweat_sync_key";
var SAME_ORIGIN_SWEAT_WIRE_STORAGE = "vl_live_sweat_local_wire";
var DEFAULT_LIVE_SWEAT_LOGO_URL = "./icons/icon-48.png";
var DEFAULT_SMART_SORT_INTERVAL_MS = 10 * 6e4;
var FOCUS_REFRESH_THROTTLE_MS = 1500;
function formatClockStamp(at) {
  return at.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: "2-digit" });
}
function mountLiveSweatPage(win, container, options) {
  const doc = win.document;
  const now = options.now ?? (() => /* @__PURE__ */ new Date());
  const fetchImpl = options.fetch ?? (win.fetch ? win.fetch.bind(win) : globalThis.fetch.bind(globalThis));
  const pollIntervalMs = options.pollIntervalMs ?? 3e4;
  const sortIntervalMs = options.sortIntervalMs ?? DEFAULT_SMART_SORT_INTERVAL_MS;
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
  const notifier = new SettledBetNotifier(
    notifHost,
    (alert) => {
      alertToastBanner.hidden = false;
      alertToastBanner.textContent = `${alert.title} — ${alert.body}`;
    },
    options.webPush ?? null
  );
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
  let hashLoadedAtMs = now().getTime();
  let lastRefreshCompletedAtMs = 0;
  let latestEvaluatedCard = null;
  let activeFilter = null;
  let activeSportLeagueFilter = "ALL";
  let lockedGroupOrder = [];
  let lastSortedAtMs = null;
  const titleEl = h(doc, "h1", { class: "vls-title" }, ["Wager Tracker"]);
  const dateEl = h(doc, "p", { class: "vls-date" }, [
    currentPayload ? formatSweatDateHeading(currentPayload.title) : ""
  ]);
  dateEl.hidden = !currentPayload;
  const statusEl = h(doc, "p", { class: "vls-updated", role: "status", "aria-live": "polite" }, [
    currentPayload || activeSyncKey ? "Connecting to live boxscore feed..." : "Scan QR code or paste a Wager Tracker link below."
  ]);
  const sportLeagueSelect = h(
    doc,
    "select",
    { class: "vls-notify-select vls-sport-select", "aria-label": "Sport > League" },
    [h(doc, "option", { value: "ALL" }, ["All Sports > Leagues"])]
  );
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
    ["Refresh"]
  );
  const autoInput = h(doc, "input", { id: "vls-auto-poll", type: "checkbox" });
  autoInput.checked = true;
  refreshBtn.hidden = autoInput.checked;
  const autoLabel = h(doc, "label", { for: "vls-auto-poll", class: "vls-auto-toggle" }, [
    autoInput,
    h(doc, "span", {}, ["Auto 30s"])
  ]);
  const headerBar = h(doc, "header", { class: "vls-topbar" }, [
    h(doc, "div", { class: "vls-title-col" }, [
      h(doc, "div", { class: "vls-brand-row" }, [
        renderHeaderBrandLogo(doc, brandLogoUrl, brandMonogram),
        titleEl
      ]),
      dateEl,
      statusEl
    ]),
    h(doc, "div", { class: "vls-controls" }, [sportLeagueSelect, notifySelect, autoLabel, refreshBtn])
  ]);
  const bodyRegion = h(doc, "main", { class: "vls-body" });
  const pasteInput = h(doc, "input", {
    type: "url",
    class: "vls-paste-input",
    placeholder: "Paste Wager Tracker URL (#k=... or #s=...) here",
    "aria-label": "Wager Tracker URL"
  });
  const loadLinkBtn = h(doc, "button", { type: "button", class: "vls-btn-primary" }, ["Load Wager Tracker"]);
  const emptyCard = h(doc, "section", { class: "vls-empty" }, [
    h(doc, "p", {}, [
      "Open Live Sweat inside your VectorLine extension and scan the VL QR code once — new bets added on desktop sync automatically."
    ]),
    h(doc, "div", { class: "vls-paste-row" }, [pasteInput, loadLinkBtn])
  ]);
  container.replaceChildren(headerBar, alertToastBanner, bodyRegion);
  const resolveOrderedGroups = (groups, allowResort) => {
    const nowMs = now().getTime();
    const shouldResort = allowResort && (lastSortedAtMs === null || nowMs - lastSortedAtMs >= sortIntervalMs);
    if (shouldResort) {
      const sorted = sortLiveSweatGroups(groups);
      lockedGroupOrder = sorted.map(groupOrderKey);
      lastSortedAtMs = nowMs;
      return sorted;
    }
    if (lockedGroupOrder.length === 0) {
      return [...groups];
    }
    const byKey = /* @__PURE__ */ new Map();
    const extras = [];
    for (const grp of groups) {
      byKey.set(groupOrderKey(grp), grp);
    }
    const ordered = [];
    const seen = /* @__PURE__ */ new Set();
    for (const k of lockedGroupOrder) {
      const hit = byKey.get(k);
      if (hit) {
        ordered.push(hit);
        seen.add(k);
      }
    }
    for (const grp of groups) {
      const k = groupOrderKey(grp);
      if (!seen.has(k)) {
        extras.push(grp);
        lockedGroupOrder.push(k);
      }
    }
    return [...ordered, ...extras];
  };
  const renderCard = (card, allowResort) => {
    latestEvaluatedCard = card;
    const cleanDate = formatSweatDateHeading(card.title);
    doc.title = cleanDate ? `${cleanDate} — Wager Tracker` : "Wager Tracker";
    dateEl.textContent = cleanDate;
    dateEl.hidden = !cleanDate;
    if (card.groups.length === 0) {
      bodyRegion.replaceChildren(
        h(doc, "section", { class: "vls-empty" }, [
          h(doc, "p", {}, [
            "Connected to desktop sync — no open wagers right now. Log wagers on desktop and they will appear here automatically."
          ])
        ])
      );
      return;
    }
    const allGroupWagerLeagues = card.groups.flatMap(
      (g) => g.wagers.map(() => ({ league: g.group.league }))
    );
    activeSportLeagueFilter = populateSportLeagueSelect(
      doc,
      sportLeagueSelect,
      allGroupWagerLeagues,
      [],
      activeSportLeagueFilter,
      "OTHER",
      "All Sports > Leagues"
    );
    const orderedGroups = resolveOrderedGroups(card.groups, allowResort);
    const summaryBar = renderSummaryBar(doc, card, activeFilter, (clickedKey) => {
      activeFilter = activeFilter === clickedKey ? null : clickedKey;
      if (latestEvaluatedCard) {
        renderCard(latestEvaluatedCard, false);
      }
    });
    const visibleCards = [];
    for (const grp of orderedGroups) {
      if (!matchesSportLeagueFilter(grp.group.league, activeSportLeagueFilter, "OTHER")) continue;
      const matchingWagers = grp.wagers.filter((w) => matchesDashboardFilter(w, activeFilter));
      if (matchingWagers.length === 0) continue;
      visibleCards.push(
        renderGroupCard(doc, grp, matchingWagers, card.hideStakes, brandLogoUrl, brandMonogram)
      );
    }
    if (visibleCards.length === 0 && (activeFilter !== null || activeSportLeagueFilter !== "ALL")) {
      const emptyMsg = activeFilter !== null ? `No wagers currently in ${dashboardFilterLabel(activeFilter)} — tap the pill again to show all.` : "No wagers match the selected Sport > League filter — switch back to All Sports > Leagues to show all.";
      visibleCards.push(
        h(doc, "section", { class: "vls-empty" }, [h(doc, "p", {}, [emptyMsg])])
      );
    }
    bodyRegion.replaceChildren(summaryBar, ...visibleCards);
  };
  const countPayloadItems = (p) => p.groups.reduce((sum, g) => sum + g.items.length, 0);
  const payloadDateSignature = (p) => Array.from(new Set(p.groups.map((g) => g.gameDate).filter(Boolean))).sort().join("|");
  const readSameOriginLocalWire = () => {
    const raw = notifHost.readStorage(SAME_ORIGIN_SWEAT_WIRE_STORAGE);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      if (parsed?.v !== 1 || !parsed.wire) return null;
      const payload = fromWireSweatEnvelope(parsed.wire, true);
      if (!payload) return null;
      const updatedAtMs = typeof parsed.updated_at_ms === "number" && Number.isFinite(parsed.updated_at_ms) ? parsed.updated_at_ms : 0;
      return { payload, updatedAtMs };
    } catch {
      return null;
    }
  };
  const fetchEncryptedFeed = async (feedUrl, syncKey, timeoutMs) => {
    const controller = timeoutMs && typeof AbortController === "function" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    try {
      const sep = feedUrl.includes("?") ? "&" : "?";
      const resp = await fetchImpl(`${feedUrl}${sep}_t=${now().getTime()}`, {
        cache: "no-store",
        ...controller ? { signal: controller.signal } : {}
      });
      if (!resp.ok) return null;
      return await decryptLiveSweatEnvelopeWithMeta(await resp.json(), syncKey, options.subtleCrypto);
    } catch {
      return null;
    } finally {
      if (timer !== null) clearTimeout(timer);
    }
  };
  const upgradeUrlHashToSyncedKey = (syncKey) => {
    const targetHash = `#k=${encodeURIComponent(syncKey)}`;
    if (win.location.hash === targetHash) return;
    try {
      if (typeof win.history?.replaceState === "function") {
        win.history.replaceState(null, "", targetHash);
      } else {
        win.location.hash = targetHash;
      }
    } catch {
    }
  };
  const resolveLatestPayload = async () => {
    const hashSyncKey = extractLiveSweatSyncKey(win.location.hash);
    if (hashSyncKey) {
      activeSyncKey = hashSyncKey;
      notifHost.writeStorage(SAVED_SYNC_KEY_STORAGE, hashSyncKey);
    }
    const [fromHash, bestSynced] = await Promise.all([
      decodeLiveSweatHashAsync(win.location.hash),
      (async () => {
        if (!activeSyncKey) return null;
        const [remoteRes, bridgeRes] = await Promise.all([
          fetchEncryptedFeed(liveFeedUrl, activeSyncKey),
          options.localBridgeFeedUrl ? fetchEncryptedFeed(options.localBridgeFeedUrl, activeSyncKey, 800) : Promise.resolve(null)
        ]);
        if (bridgeRes && remoteRes) {
          if (bridgeRes.updatedAtMs !== remoteRes.updatedAtMs) {
            return bridgeRes.updatedAtMs > remoteRes.updatedAtMs ? bridgeRes : remoteRes;
          }
          return countPayloadItems(bridgeRes.payload) >= countPayloadItems(remoteRes.payload) ? bridgeRes : remoteRes;
        }
        return bridgeRes ?? remoteRes;
      })()
    ]);
    const sameOriginLocal = readSameOriginLocalWire();
    if (fromHash) {
      if (bestSynced && activeSyncKey) {
        const sameSlateDates = payloadDateSignature(bestSynced.payload) !== "" && payloadDateSignature(bestSynced.payload) === payloadDateSignature(fromHash);
        const syncedIsNewer = bestSynced.updatedAtMs >= hashLoadedAtMs || sameSlateDates && countPayloadItems(bestSynced.payload) > countPayloadItems(fromHash);
        if (syncedIsNewer) {
          upgradeUrlHashToSyncedKey(activeSyncKey);
          currentPayload = bestSynced.payload;
          return currentPayload;
        }
      }
      if (sameOriginLocal && sameOriginLocal.updatedAtMs > hashLoadedAtMs) {
        currentPayload = sameOriginLocal.payload;
        return currentPayload;
      }
      currentPayload = fromHash;
      return fromHash;
    }
    if (bestSynced) {
      if (sameOriginLocal && sameOriginLocal.updatedAtMs > bestSynced.updatedAtMs && sameOriginLocal.updatedAtMs >= hashLoadedAtMs) {
        currentPayload = sameOriginLocal.payload;
        return currentPayload;
      }
      currentPayload = bestSynced.payload;
      return currentPayload;
    }
    if (!activeSyncKey && sameOriginLocal && sameOriginLocal.updatedAtMs >= hashLoadedAtMs) {
      currentPayload = sameOriginLocal.payload;
      return currentPayload;
    }
    return currentPayload;
  };
  const refresh = async () => {
    if (destroyed || refreshing) return;
    refreshing = true;
    refreshBtn.disabled = true;
    refreshBtn.textContent = "Updating...";
    try {
      const payload = await resolveLatestPayload();
      if (!payload) {
        bodyRegion.replaceChildren(emptyCard);
        if (activeSyncKey) {
          statusEl.textContent = "Waiting for initial encrypted wager feed on GitHub Pages...";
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
      renderCard(evaluated, true);
      await notifier.processEvaluatedCard(evaluated);
      lastRefreshCompletedAtMs = now().getTime();
      statusEl.textContent = `Updated ${formatClockStamp(now())}`;
    } catch (err) {
      if (!destroyed) {
        statusEl.textContent = `Refresh failed (${err instanceof Error ? err.message : String(err)}) — tap Refresh to retry.`;
      }
    } finally {
      refreshing = false;
      refreshBtn.disabled = false;
      refreshBtn.textContent = "Refresh";
    }
  };
  const syncPolling = () => {
    refreshBtn.hidden = autoInput.checked;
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
  const onWindowFocus = () => {
    if ((currentPayload || activeSyncKey) && now().getTime() - lastRefreshCompletedAtMs >= FOCUS_REFRESH_THROTTLE_MS) {
      void refresh();
    }
  };
  const onStorageChange = (ev) => {
    if (!ev.key || ev.key === SAME_ORIGIN_SWEAT_WIRE_STORAGE || ev.key === SAVED_SYNC_KEY_STORAGE) {
      activeSyncKey = readSavedKey();
      syncPolling();
      void refresh();
    }
  };
  const onHashChange = () => {
    hashLoadedAtMs = now().getTime();
    activeSyncKey = readSavedKey();
    lastSortedAtMs = null;
    lockedGroupOrder = [];
    syncPolling();
    void refresh();
  };
  sportLeagueSelect.addEventListener("change", () => {
    activeSportLeagueFilter = isSportLeagueFilter(sportLeagueSelect.value) ? sportLeagueSelect.value : "ALL";
    if (latestEvaluatedCard) {
      renderCard(latestEvaluatedCard, false);
    }
  });
  notifySelect.addEventListener("change", () => {
    const chosen = isSettledNotificationMode(notifySelect.value) ? notifySelect.value : "off";
    void notifier.setMode(chosen).then(({ mode, permission }) => {
      syncPolling();
      if (mode === "off") {
        statusEl.textContent = "Settled-bet notifications turned off.";
      } else if (permission === "denied") {
        statusEl.textContent = "OS notifications blocked by browser settings — in-app settled banners remain active.";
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
      lastSortedAtMs = null;
      lockedGroupOrder = [];
      notifHost.writeStorage(SAVED_SYNC_KEY_STORAGE, syncKey);
      syncPolling();
      void refresh();
      return;
    }
    void decodeLiveSweatHashAsync(rawLink).then((parsed) => {
      if (!parsed) {
        statusEl.textContent = "Could not decode a valid #k=... or #s=... Wager Tracker card from that link.";
        return;
      }
      hashLoadedAtMs = now().getTime();
      const hashIdx = rawLink.indexOf("#");
      if (hashIdx >= 0) win.location.hash = rawLink.slice(hashIdx);
      currentPayload = parsed;
      lastSortedAtMs = null;
      lockedGroupOrder = [];
      syncPolling();
      void refresh();
    });
  });
  win.addEventListener("hashchange", onHashChange);
  win.addEventListener("focus", onWindowFocus);
  win.addEventListener("storage", onStorageChange);
  doc.addEventListener("visibilitychange", onVisibilityChange);
  if (currentPayload) {
    renderCard(evaluateLiveSweat(currentPayload, /* @__PURE__ */ new Map()), false);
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
    getActiveFilter() {
      return activeFilter;
    },
    setActiveFilter(next) {
      activeFilter = next;
      if (latestEvaluatedCard) renderCard(latestEvaluatedCard, false);
    },
    getSportLeagueFilter() {
      return activeSportLeagueFilter;
    },
    setSportLeagueFilter(next) {
      activeSportLeagueFilter = next;
      sportLeagueSelect.value = next;
      if (latestEvaluatedCard) renderCard(latestEvaluatedCard, false);
    },
    destroy() {
      destroyed = true;
      if (pollTimer !== null) clearInterval(pollTimer);
      win.removeEventListener("hashchange", onHashChange);
      win.removeEventListener("focus", onWindowFocus);
      win.removeEventListener("storage", onStorageChange);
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
function extractLinescores(raw) {
  if (!Array.isArray(raw)) return [];
  const scores = [];
  for (const item of raw) {
    if (!isRecord2(item)) continue;
    const rawVal = item.value !== void 0 ? item.value : item.displayValue;
    const n = Number(rawVal);
    scores.push(Number.isFinite(n) ? n : 0);
  }
  return scores;
}
function parseStatusState(statusObj, spec) {
  if (!isRecord2(statusObj)) {
    return { state: "PRE", clockLabel: "Scheduled", isLateGame: false, remainingFraction: 1, currentPeriod: 0 };
  }
  const period = Number(statusObj.period) || 0;
  const displayClock = String(statusObj.displayClock ?? "").trim();
  const typeObj = isRecord2(statusObj.type) ? statusObj.type : {};
  const rawState = String(typeObj.state ?? "pre").toLowerCase();
  const completed = Boolean(typeObj.completed);
  const shortDetail = String(typeObj.shortDetail ?? typeObj.detail ?? "").trim();
  if (completed || rawState === "post") {
    return {
      state: "FINAL",
      clockLabel: shortDetail || "Final",
      isLateGame: false,
      remainingFraction: 0,
      currentPeriod: period
    };
  }
  if (rawState === "in") {
    return {
      state: "LIVE",
      clockLabel: shortDetail || `Period ${period}`,
      isLateGame: period >= spec.finalRegPeriod,
      remainingFraction: computeLiveRemainingFraction(period, displayClock, shortDetail, spec),
      currentPeriod: period
    };
  }
  return { state: "PRE", clockLabel: shortDetail || "Pre-Game", isLateGame: false, remainingFraction: 1, currentPeriod: 0 };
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
        let awayPeriodScores = [];
        let homePeriodScores = [];
        for (const c of competitors) {
          if (!isRecord2(c)) continue;
          const tObj = isRecord2(c.team) ? c.team : {};
          const abbr = canonicalTeam(upperLeague, String(tObj.abbreviation ?? ""));
          const side = String(c.homeAway ?? "").toLowerCase();
          const sc = c.score !== void 0 && c.score !== null && String(c.score) !== "" ? Number(c.score) : null;
          if (side === "away") {
            awayTeam = abbr;
            awayScore = sc !== null && Number.isFinite(sc) ? sc : null;
            awayPeriodScores = extractLinescores(c.linescores);
          } else if (side === "home") {
            homeTeam = abbr;
            homeScore = sc !== null && Number.isFinite(sc) ? sc : null;
            homePeriodScores = extractLinescores(c.linescores);
          }
        }
        if (!awayTeam || !homeTeam) continue;
        const statusSource = comp.status ?? ev.status;
        const { state, clockLabel, isLateGame, remainingFraction, currentPeriod } = parseStatusState(statusSource, spec);
        const matchesFilter = !normFilter || normFilter.has(awayTeam) || normFilter.has(homeTeam);
        events.push({
          eventId,
          awayTeam,
          homeTeam,
          awayScore: state === "PRE" ? null : awayScore,
          homeScore: state === "PRE" ? null : homeScore,
          awayPeriodScores: state === "PRE" ? [] : awayPeriodScores,
          homePeriodScores: state === "PRE" ? [] : homePeriodScores,
          currentPeriod,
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
          ...ev.awayPeriodScores.length > 0 ? { awayPeriodScores: ev.awayPeriodScores } : {},
          ...ev.homePeriodScores.length > 0 ? { homePeriodScores: ev.homePeriodScores } : {},
          ...ev.currentPeriod > 0 ? { currentPeriod: ev.currentPeriod } : {},
          findPlayer: (playerName, teamAbbr) => matchPlayerInList(roster, upperLeague, playerName, teamAbbr)
        };
      });
    }
  };
}

// apps/web/src/sweat/main.ts
var LOCAL_BRIDGE_LIVE_SWEAT_URL = "http://127.0.0.1:8765/api/sweat/live";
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
  const isGithubPagesDesktop = typeof window !== "undefined" && window.location.hostname.toLowerCase().endsWith(".github.io") && !isMobileOrTabletDevice(navigator.userAgent, navigator.maxTouchPoints);
  mountLiveSweatPage(window, root, {
    adapters: [createEspnLiveSweatAdapter()],
    ...isGithubPagesDesktop ? { localBridgeFeedUrl: LOCAL_BRIDGE_LIVE_SWEAT_URL } : {}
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
