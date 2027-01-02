"use strict";
(() => {
  // packages/edge-core/src/odds.ts
  var MISSING_ODDS_NET_DECIMAL = 0.9091;
  function americanToNetDecimal(input) {
    const odds = Number(input);
    if (!Number.isFinite(odds) || odds === 0) return MISSING_ODDS_NET_DECIMAL;
    if (odds < 0) return 100 / -odds;
    return odds / 100;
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
  function formatBcYmd(date) {
    return bcYmdFormatter.format(date);
  }
  function getTodayBcYmd(now = /* @__PURE__ */ new Date()) {
    return formatBcYmd(now);
  }

  // packages/edge-core/src/brand-theme.ts
  var HEX_COLOR_PATTERN = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
  function defineBrand(config) {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(config.id)) throw new Error(`Invalid brand id: ${config.id}`);
    if (!config.productName.trim()) throw new Error(`Brand ${config.id}: productName is required`);
    const monogramLength = [...config.monogram].length;
    if (monogramLength < 1 || monogramLength > 3) throw new Error(`Brand ${config.id}: monogram must be 1-3 characters`);
    for (const [slot, color] of Object.entries(config.palette)) {
      if (!HEX_COLOR_PATTERN.test(color)) throw new Error(`Brand ${config.id}: palette.${slot} is not a hex colour`);
    }
    if (!config.store.shortName.trim() || [...config.store.shortName].length > 12) {
      throw new Error(`Brand ${config.id}: store.shortName must be 1-12 characters`);
    }
    return Object.freeze({
      ...config,
      palette: Object.freeze({ ...config.palette }),
      store: Object.freeze({ ...config.store })
    });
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
  var ANALYTICS_DIMENSION_UI_LABELS = {
    edge_bucket: "Edge %",
    odds_bucket: "Odds",
    selection: "Pick (OVER / UNDER)",
    line: "Line (0.5 / 1.5 / 2.5 / 3.5)",
    selection_line: "Pick & Line (OVER 2.5 vs UNDER 2.5)",
    market: "Market",
    market_selection: "Market • Pick",
    market_line_selection: "Market • Pick • Line",
    team: "Player Team",
    rel_size_bucket: "Relative Stake Size (vs Avg)",
    wager_action: "Execution (Cash Backed vs Unbet)",
    bet_type: "Source (Cash vs Model)",
    sportsbook: "Sportsbook",
    event_date: "Slate Date"
  };
  var ANALYTICS_PRESET_UI_LABELS = {
    edge_x_odds: "Edge % × Odds",
    sel_line_x_edge: "Pick & Line × Edge %",
    sel_line_x_odds: "Pick & Line × Odds",
    market_x_selection: "Market × Pick",
    mls_x_odds: "Market • Pick • Line × Odds",
    edge_x_selection: "Edge % × Pick",
    team_x_selection: "Team × Pick",
    size_x_odds: "Rel Stake Size × Odds"
  };
  function formatAnalyticsDimensionLabel(dimKey, fallback) {
    return ANALYTICS_DIMENSION_UI_LABELS[dimKey] ?? fallback ?? dimKey;
  }
  function formatAnalyticsPresetLabel(presetId, fallback) {
    return ANALYTICS_PRESET_UI_LABELS[presetId] ?? fallback ?? presetId;
  }
  function formatAnalyticsKeyLabel(dimKey, rawKey) {
    if (dimKey === "selection" || dimKey === "selection_line" || dimKey === "market_selection" || dimKey === "market_line_selection") {
      return rawKey.replace(/\b(Over|Under)\b/gi, (m) => m.toUpperCase());
    }
    return rawKey;
  }

  // packages/betslip/src/kpi-analytics.ts
  var FALLBACK_SPORTSBOOK = "FanDuel";
  function computeNetPnl(stake, odds, grade) {
    const s = Number(stake) || 0;
    const o = Number(odds) || -110;
    if (s <= 0) return 0;
    if (grade === "WIN") return Number((s * americanToNetDecimal(o)).toFixed(2));
    if (grade === "LOSS") return Number((-s).toFixed(2));
    return 0;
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

  // packages/betslip/src/analytics/constants.ts
  var EDGE_BUCKET_ORDER = [
    "< -10.0% (Strong Fade)",
    "-10.0% to -5.01% (-EV)",
    "-5.0% to -0.01% (Vig Zone)",
    "0.0% to +3.99% (Small +EV)",
    "4.0% – 4.99%",
    "5.0% – 6.99%",
    "7.0% – 9.99%",
    "10.0% – 11.99%",
    "12.0%+ (2G2BT)",
    "Unmodeled"
  ];
  var ODDS_BUCKET_ORDER = [
    "<= -201 (Chalk Cap)",
    "-151 to -200 (Heavy Fav)",
    "-126 to -150 (Mod Fav)",
    "-101 to -125 (Light Fav)",
    "+100 to +129 (Plus)",
    "+130+ (Underdog)"
  ];
  var MARKET_ORDER = [
    "SOG",
    "Points",
    "Assists",
    "Goals",
    "Saves",
    "Moneyline",
    "Spread",
    "Total",
    "Prop"
  ];
  var SELECTION_ORDER = ["Over", "Under", "ML", "Other"];
  var REL_SIZE_BUCKET_ORDER = [
    "< 0.75x Avg (Small)",
    "0.75x – 1.24x Avg (Standard)",
    "1.25x – 1.49x Avg (Elevated)",
    "1.50x+ Avg (Outsized)"
  ];
  var BET_TYPE_ORDER = ["Cash", "Model", "ModelEV", "ModelLean", "Paper"];
  var WAGER_ACTION_ORDER = [
    "Placed (Cash)",
    "Unbet (Model Only)",
    "Tracked (Paper)"
  ];
  var DIMENSIONS = {
    edge_bucket: "Value Edge %",
    odds_bucket: "Attached Moneyline",
    selection: "Selection (Over / Under)",
    line: "Posted Total (0.5 / 1.5 / 2.5 / 3.5)",
    selection_line: "Side & Total (Over 2.5 vs Under 2.5)",
    market: "Market",
    market_selection: "Market • Selection",
    market_line_selection: "Market • Side • Total",
    team: "Player Team",
    rel_size_bucket: "Relative Wager Size (vs Avg)",
    wager_action: "Execution (Cash Backed vs Unbet)",
    bet_type: "Source (Cash vs Model)",
    sportsbook: "Sportsbook",
    event_date: "Slate Date"
  };
  var PRESET_CROSSTABS = [
    { id: "edge_x_odds", label: "Edge % × Moneyline", rowDim: "edge_bucket", colDim: "odds_bucket" },
    {
      id: "sel_line_x_edge",
      label: "Side & Total (O/U 2.5) × Edge %",
      rowDim: "selection_line",
      colDim: "edge_bucket"
    },
    {
      id: "sel_line_x_odds",
      label: "Side & Total (O/U 2.5) × Moneyline",
      rowDim: "selection_line",
      colDim: "odds_bucket"
    },
    { id: "market_x_selection", label: "Market × Over/Under", rowDim: "market", colDim: "selection" },
    {
      id: "mls_x_odds",
      label: "Market•Side•Total × Moneyline",
      rowDim: "market_line_selection",
      colDim: "odds_bucket"
    },
    { id: "edge_x_selection", label: "Edge % × Over/Under", rowDim: "edge_bucket", colDim: "selection" },
    { id: "team_x_selection", label: "Team × Over/Under", rowDim: "team", colDim: "selection" },
    { id: "size_x_odds", label: "Rel Bet Size × Moneyline", rowDim: "rel_size_bucket", colDim: "odds_bucket" }
  ];
  function classifyEdgeBucket(edgePct) {
    if (edgePct === null || edgePct === void 0 || !Number.isFinite(edgePct)) return "Unmodeled";
    if (edgePct < -10) return "< -10.0% (Strong Fade)";
    if (edgePct < -5) return "-10.0% to -5.01% (-EV)";
    if (edgePct < 0) return "-5.0% to -0.01% (Vig Zone)";
    if (edgePct < 4) return "0.0% to +3.99% (Small +EV)";
    if (edgePct < 5) return "4.0% – 4.99%";
    if (edgePct < 7) return "5.0% – 6.99%";
    if (edgePct < 10) return "7.0% – 9.99%";
    if (edgePct < 12) return "10.0% – 11.99%";
    return "12.0%+ (2G2BT)";
  }
  function classifyOddsBucket(odds) {
    if (odds <= -201) return "<= -201 (Chalk Cap)";
    if (odds <= -151) return "-151 to -200 (Heavy Fav)";
    if (odds <= -126) return "-126 to -150 (Mod Fav)";
    if (odds < 100) return "-101 to -125 (Light Fav)";
    if (odds < 130) return "+100 to +129 (Plus)";
    return "+130+ (Underdog)";
  }
  function classifyRelSizeBucket(stake, baseAvg) {
    if (!baseAvg || baseAvg <= 0 || !stake || stake <= 0) return "0.75x – 1.24x Avg (Standard)";
    const r = stake / baseAvg;
    if (r < 0.75) return "< 0.75x Avg (Small)";
    if (r < 1.25) return "0.75x – 1.24x Avg (Standard)";
    if (r < 1.5) return "1.25x – 1.49x Avg (Elevated)";
    return "1.50x+ Avg (Outsized)";
  }

  // packages/betslip/src/analytics/internal-math.ts
  function round2(n) {
    return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
  }
  function roundHalfDollar(n) {
    return Math.round(Number(n) * 2) / 2;
  }
  function safeFloat(val, fallback) {
    if (val === null || val === void 0) return fallback;
    if (typeof val === "number") return Number.isFinite(val) ? val : fallback;
    const s = String(val).trim().replace(/[$,%]/g, "");
    if (!s || /^(paper|none|null|n\/a|na)$/i.test(s)) return fallback;
    const n = Number(s);
    return Number.isFinite(n) ? n : fallback;
  }
  function americanToDecimalNet(odds) {
    const o = Number(odds);
    if (!Number.isFinite(o) || o === 0) return 100 / 110;
    return o > 0 ? o / 100 : 100 / Math.abs(o);
  }
  function americanToImpliedProb2(odds) {
    const o = Number(odds);
    if (!Number.isFinite(o) || o === 0) return 110 / 210;
    if (o > 0) return 100 / (o + 100);
    const absO = Math.abs(o);
    return absO / (absO + 100);
  }
  function probToAmericanInt(prob) {
    const p = Math.max(5e-3, Math.min(0.995, Number(prob) || 0.5));
    if (Math.abs(p - 0.5) < 1e-9) return 100;
    if (p > 0.5) return -Math.round(p / (1 - p) * 100);
    return Math.round((1 - p) / p * 100);
  }
  function isDnpVoid(w) {
    return String(w.result_stat || "").startsWith("DNP");
  }
  function isSettledGrade(g) {
    return g === "WIN" || g === "LOSS" || g === "PUSH";
  }
  function mean(arr) {
    if (arr.length === 0) return 0;
    return arr.reduce((a, b) => a + b, 0) / arr.length;
  }
  function median(arr) {
    if (arr.length === 0) return 0;
    const sorted = arr.slice().sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    if (sorted.length % 2 === 1) {
      return sorted[mid] ?? 0;
    }
    return ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
  }

  // packages/betslip/src/analytics/normalize.ts
  var FIRST_NAME_ALIASES = {
    joseph: "joe",
    nicholas: "nick",
    nicolas: "nic",
    alexander: "alex",
    alexandar: "alex",
    matthew: "matt",
    michael: "mike",
    william: "will",
    christopher: "chris",
    mitchell: "mitch",
    zachary: "zach",
    joshua: "josh",
    samuel: "sam",
    jacob: "jake",
    cameron: "cam",
    anthony: "tony",
    patrick: "pat",
    maxim: "max"
  };
  function normalizeAnalyticsPlayerKey(name) {
    const clean = String(name ?? "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/\([A-Za-z/]+\)\s*$/, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    if (!clean) return "";
    const parts = clean.split(/\s+/);
    const first = parts[0];
    if (first && FIRST_NAME_ALIASES[first]) {
      parts[0] = FIRST_NAME_ALIASES[first];
    }
    return parts.join(" ");
  }
  function normalizeMarketLabel(rawMarket) {
    const m = String(rawMarket || "Prop").trim();
    const low = m.toLowerCase();
    if (["sog", "shots", "shots on goal", "player shots on goal"].includes(low)) return "SOG";
    if (["points", "player points", "pts"].includes(low)) return "Points";
    if (["assists", "player assists", "ast"].includes(low)) return "Assists";
    if (["goals", "goal", "anytime goal", "goalscorer", "atgs"].includes(low)) return "Goals";
    if (["saves", "goalie saves", "total saves"].includes(low)) return "Saves";
    if (["ml", "moneyline", "money line"].includes(low)) return "Moneyline";
    if (["spread", "point spread", "run line", "goal line", "puck line", "puckline", "handicap"].includes(low)) {
      return "Spread";
    }
    if (["total", "game total", "over/under"].includes(low)) return "Total";
    return m;
  }
  function normalizeSelectionLabel(rawPick) {
    const p = String(rawPick || "").trim();
    const low = p.toLowerCase();
    if (low.startsWith("over") || low === "o" || ["yes", "atgs", "anytime"].includes(low)) return "Over";
    if (low.startsWith("under") || low === "u" || low === "no") return "Under";
    if (low === "ml" || low === "moneyline") return "ML";
    return p ? p.charAt(0).toUpperCase() + p.slice(1).toLowerCase() : "Other";
  }
  function normalizeGradeLabel(rawGrade) {
    const g = String(rawGrade || "OPEN").trim().toUpperCase();
    if (["W", "WIN", "WON", "CASHED"].includes(g)) return "WIN";
    if (["L", "LOSS", "LOST"].includes(g)) return "LOSS";
    if (["P", "PUSH", "VOID", "CANCELLED", "REFUNDED"].includes(g)) return "PUSH";
    return "OPEN";
  }
  function estimateKellyStake(odds, edgePct, bankroll = 500) {
    if (edgePct === null || !Number.isFinite(edgePct) || edgePct <= 0) {
      return roundHalfDollar(bankroll * 0.02);
    }
    const b = americanToDecimalNet(odds);
    const pBook = americanToImpliedProb2(odds);
    const pModel = Math.max(0.01, Math.min(0.99, pBook + edgePct / 100));
    const q = 1 - pModel;
    const fullKelly = b > 0 ? (b * pModel - q) / b : 0;
    if (fullKelly <= 0) return 5;
    const raw = bankroll * 0.25 * fullKelly;
    const capped = Math.max(5, Math.min(bankroll * 0.05, raw));
    return Math.max(0.5, roundHalfDollar(capped));
  }
  function propSignature(w) {
    return `${w.event_date}|${w.player_norm}|${String(w.market || "").toUpperCase()}|${w.line}|${String(w.selection || "").toUpperCase()}`;
  }
  var fallbackCounter = 0;
  function normalizeWager(rawInput, opts = {}) {
    const raw = rawInput;
    const paperSizingMode = opts.paperSizingMode ?? "kelly_if_missing";
    const bankroll = Number(opts.bankroll) || 500;
    const flatUnitStake = Number(opts.flatUnitStake) || 10;
    const defaultLeague = opts.defaultLeague ?? "UNKNOWN";
    const rawStakeVal = raw.stake !== void 0 ? raw.stake : raw.Stake_USD;
    const rawBetType = String(raw.betType || raw.Bet_Type || "").trim().toUpperCase();
    const explicitBetType = String(raw.bet_type || "").trim();
    const isModelRecord = ["Model", "ModelEV", "ModelLean"].includes(explicitBetType);
    const isTypedPaper = raw.kind === "paper";
    const isPaper = isModelRecord || isTypedPaper || Boolean(raw.is_paper) || String(rawStakeVal || "").trim().toUpperCase() === "PAPER" || rawBetType === "PAPER";
    let odds = safeFloat(raw.odds !== void 0 ? raw.odds : raw.Odds, -110);
    if (!odds) odds = -110;
    const rawEdge = raw.edge_pct !== void 0 ? raw.edge_pct : raw.edgePct !== void 0 ? raw.edgePct : raw.Edge_Pct;
    let edgePct = safeFloat(rawEdge, null);
    const rawFair = raw.fair_odds !== void 0 ? raw.fair_odds : raw.fairOdds !== void 0 ? raw.fairOdds : raw.VectorLine_Edge_Fair;
    const fairOdds = safeFloat(rawFair, null);
    if (edgePct === null && fairOdds !== null && fairOdds !== 0) {
      edgePct = round2((americanToImpliedProb2(fairOdds) - americanToImpliedProb2(odds)) * 100);
    }
    const cashStake = isPaper ? 0 : safeFloat(rawStakeVal, 0);
    const explicitPaperCandidate = (isModelRecord || isTypedPaper) && Number(rawStakeVal) > 0 ? rawStakeVal : raw.paper_stake !== void 0 && Number(raw.paper_stake) > 0 ? raw.paper_stake : raw.paperStake !== void 0 && Number(raw.paperStake) > 0 ? raw.paperStake : raw.Paper_Stake_USD !== void 0 && Number(raw.Paper_Stake_USD) > 0 ? raw.Paper_Stake_USD : raw.portfolioAdviceStake;
    const explicitPaper = safeFloat(explicitPaperCandidate, 0);
    let stakeSource = "recorded";
    let paperStake = 0;
    let effectiveStake = cashStake;
    if (isPaper) {
      if (paperSizingMode === "flat_unit") {
        paperStake = flatUnitStake;
        stakeSource = "unit_default";
      } else if (explicitPaper > 0) {
        paperStake = explicitPaper;
        stakeSource = "recorded";
      } else if (paperSizingMode === "kelly_if_missing") {
        paperStake = estimateKellyStake(odds, edgePct, bankroll);
        stakeSource = "kelly_implied";
      } else {
        paperStake = flatUnitStake;
        stakeSource = "unit_default";
      }
      effectiveStake = paperStake;
    }
    const grade = normalizeGradeLabel(raw.grade !== void 0 ? raw.grade : raw.Grade);
    const netDec = americanToDecimalNet(odds);
    const impliedProb = americanToImpliedProb2(odds);
    let amountWon = 0;
    let amountLost = 0;
    let unitReturn = 0;
    const cashNetCandidate = raw.net_profit !== void 0 ? raw.net_profit : raw.Net_PnL_USD !== void 0 ? raw.Net_PnL_USD : raw.betType === "LIVE" || !isPaper && raw.wagerId ? raw.payout : !isPaper && raw.netPnl !== void 0 ? raw.netPnl : null;
    const recordedCashNet = safeFloat(cashNetCandidate, null);
    const paperNetCandidate = raw.paperPayout !== void 0 ? raw.paperPayout : raw.Paper_PnL_USD !== void 0 ? raw.Paper_PnL_USD : isTypedPaper && raw.netPnl !== void 0 ? raw.netPnl : null;
    const recordedPaperNet = safeFloat(paperNetCandidate, null);
    if (grade === "WIN") {
      if (!isPaper && recordedCashNet !== null && recordedCashNet > 0) {
        amountWon = round2(recordedCashNet);
        unitReturn = effectiveStake > 0 ? amountWon / effectiveStake : netDec;
      } else if (isPaper && stakeSource === "recorded" && recordedPaperNet !== null && recordedPaperNet > 0) {
        amountWon = round2(recordedPaperNet);
        unitReturn = effectiveStake > 0 ? amountWon / effectiveStake : netDec;
      } else {
        amountWon = round2(effectiveStake * netDec);
        unitReturn = netDec;
      }
    } else if (grade === "LOSS") {
      if (!isPaper && recordedCashNet !== null && recordedCashNet < 0) {
        amountLost = round2(Math.abs(recordedCashNet));
      } else {
        amountLost = round2(effectiveStake);
      }
      unitReturn = -1;
    }
    const netProfit = round2(amountWon - amountLost);
    const playerTeam = String(raw.player_team || raw.player || raw.Player || "Unknown").trim();
    const market = normalizeMarketLabel(raw.market || raw.Market || "Prop");
    const line = String(raw.line !== void 0 && raw.line !== null ? raw.line : raw.Line || "").trim();
    const selection = normalizeSelectionLabel(
      raw.selection || raw.Selection || raw.pick || raw.side || raw.Pick || "Over"
    );
    const eventDate = String(raw.event_date || raw.date || raw.Date || raw.date_placed || "").trim().slice(0, 10);
    const wagerId = String(raw.wager_id || raw.wagerId || raw.ticket_no || raw.ticketNo || raw.id || "").trim();
    const resolvedBetType = isModelRecord ? explicitBetType : isPaper ? "Paper" : "Cash";
    const modelProb = safeFloat(raw.model_prob !== void 0 ? raw.model_prob : raw.modelProb, null);
    const nextFallbackId = opts.fallbackId ?? (() => `W-${++fallbackCounter}`);
    return {
      wager_id: wagerId || nextFallbackId(),
      event_date: eventDate,
      sportsbook: String(raw.sportsbook || raw.Sportsbook || "Unspecified Book").trim(),
      league: String(raw.league || raw.League || defaultLeague).trim().toUpperCase(),
      game_id: String(raw.game_id || raw.gameId || raw.Game_ID || "").trim(),
      player_team: playerTeam,
      player_norm: normalizeAnalyticsPlayerKey(playerTeam),
      team: String(raw.team || raw.Team || "").trim().toUpperCase(),
      market,
      line,
      selection,
      odds: round2(odds),
      implied_prob: impliedProb,
      net_decimal: netDec,
      is_paper: isPaper,
      bet_type: resolvedBetType,
      stake: round2(effectiveStake),
      stake_source: typeof raw.stake_source === "string" && raw.stake_source ? raw.stake_source : stakeSource,
      fair_odds: fairOdds !== null ? round2(fairOdds) : null,
      edge_pct: edgePct !== null ? round2(edgePct) : null,
      model_prob: modelProb !== null ? Math.round(modelProb * 1e4) / 1e4 : null,
      funnel_stage: String(raw.funnel_stage || raw.funnelStage || "").trim(),
      grade,
      result_stat: String(raw.result_stat || raw.resultStat || raw.Actual_Stat || "").trim(),
      wager_action: typeof raw.wager_action === "string" && raw.wager_action ? raw.wager_action : isPaper ? "Tracked (Paper)" : "Placed (Cash)",
      rec_tier: String(raw.rec_tier || "Standard"),
      amount_won: amountWon,
      amount_lost: amountLost,
      net_profit: netProfit,
      unit_return: unitReturn
    };
  }
  function applyPaperGameCapScaling(wagers, bankroll = 500, gameCapPct = 15) {
    const maxGameDollars = bankroll * (gameCapPct / 100);
    if (maxGameDollars <= 0) return;
    const byGame = /* @__PURE__ */ new Map();
    for (const w of wagers) {
      if (!w.is_paper || w.stake_source !== "kelly_implied") continue;
      const key = `${w.event_date}|${w.game_id || w.team || w.wager_id}`;
      const group = byGame.get(key) ?? [];
      group.push(w);
      byGame.set(key, group);
    }
    for (const group of byGame.values()) {
      const sumRaw = group.reduce((acc, w) => acc + w.stake, 0);
      if (sumRaw > maxGameDollars && sumRaw > 0) {
        const scale = maxGameDollars / sumRaw;
        for (const w of group) {
          w.stake = Math.max(0.5, roundHalfDollar(w.stake * scale));
          if (w.grade === "WIN") {
            w.amount_won = round2(w.stake * w.net_decimal);
            w.amount_lost = 0;
          } else if (w.grade === "LOSS") {
            w.amount_won = 0;
            w.amount_lost = round2(w.stake);
          }
          w.net_profit = round2(w.amount_won - w.amount_lost);
        }
      }
    }
  }
  function dedupeShadowOpen(wagers) {
    const settledKeys = /* @__PURE__ */ new Set();
    for (const w of wagers) {
      if (w.grade === "WIN" || w.grade === "LOSS" || w.grade === "PUSH") {
        settledKeys.add(`${propSignature(w)}|${w.is_paper ? 1 : 0}`);
      }
    }
    const seenOpenSigs = /* @__PURE__ */ new Set();
    const cleaned = [];
    let droppedShadows = 0;
    for (const w of wagers) {
      const baseKey = `${propSignature(w)}|${w.is_paper ? 1 : 0}`;
      if (w.grade === "OPEN") {
        if (settledKeys.has(baseKey)) {
          droppedShadows++;
          continue;
        }
        const openSig = `${baseKey}|${w.odds}|${w.stake}`;
        if (seenOpenSigs.has(openSig)) {
          droppedShadows++;
          continue;
        }
        seenOpenSigs.add(openSig);
      }
      cleaned.push(w);
    }
    return { wagers: cleaned, droppedShadows };
  }
  function normalizeBatch(rawList, opts = {}) {
    const list = (rawList ?? []).map((r) => normalizeWager(r, opts));
    if ((opts.paperSizingMode ?? "kelly_if_missing") === "kelly_if_missing") {
      applyPaperGameCapScaling(list, Number(opts.bankroll) || 500, 15);
    }
    if (opts.dedupeShadows !== false) {
      return dedupeShadowOpen(list);
    }
    return { wagers: list, droppedShadows: 0 };
  }
  function snapshotBookPriority(book) {
    const b = (book || "").toLowerCase();
    if (b.includes("pinnacle")) return 100;
    if (b.includes("fanduel")) return 85;
    if (b.includes("draftkings")) return 80;
    if (b.includes("bet365") || b.includes("betmgm")) return 75;
    return 60;
  }
  function snapshotsToModelAnalyticsWagers(snapshots, opts = {}) {
    if (!snapshots) return { modelEv: [], modelLean: [] };
    const flatStake = Number(opts.flatUnitStake) || 10;
    const defaultLeague = opts.defaultLeague ?? "UNKNOWN";
    const canonical = /* @__PURE__ */ new Map();
    for (const raw of Object.values(snapshots)) {
      if (!raw || typeof raw.player !== "string") continue;
      const ev = String(raw.event_date || "").trim().slice(0, 10);
      const gid = String(raw.game_id || "").trim();
      const pNorm = normalizeAnalyticsPlayerKey(raw.player);
      const mkt = normalizeMarketLabel(raw.market || "Prop");
      const ln = String(raw.line ?? "").trim();
      const sel = normalizeSelectionLabel(raw.side || "Over");
      if (!ev || !pNorm || !mkt || !ln || !Number.isFinite(Number(raw.closing_odds))) continue;
      const key = `${ev}|${gid}|${pNorm}|${mkt.toUpperCase()}|${ln}|${sel.toUpperCase()}`;
      const rank = snapshotBookPriority(raw.sportsbook || "");
      const updatedAt = String(raw.updated_at || "");
      const existing = canonical.get(key);
      if (!existing || rank > existing.rank || rank === existing.rank && updatedAt.localeCompare(existing.updatedAt) >= 0) {
        canonical.set(key, { snap: raw, rank, updatedAt });
      }
    }
    const toWager = (s, betType) => {
      const sel = normalizeSelectionLabel(s.side || "Over");
      const mkt = normalizeMarketLabel(s.market || "Prop");
      const ev = String(s.event_date || "").trim().slice(0, 10);
      const gid = String(s.game_id || "").trim();
      const pNorm = normalizeAnalyticsPlayerKey(s.player);
      const tm = String(s.team || "").trim().toUpperCase();
      return normalizeWager(
        {
          wager_id: `SNAP|${ev}|${gid}|${tm}|${pNorm}|${mkt.toUpperCase()}|${s.line}|${sel.toUpperCase()}`,
          event_date: ev,
          sportsbook: s.sportsbook || "Pinnacle",
          league: defaultLeague,
          game_id: gid,
          player_team: s.player,
          team: tm,
          market: mkt,
          line: String(s.line ?? ""),
          selection: sel,
          odds: s.closing_odds,
          fair_odds: s.fair_odds,
          edge_pct: s.edge_pct,
          model_prob: s.model_prob,
          bet_type: betType,
          is_paper: true,
          stake: flatStake,
          paper_stake: flatStake,
          stake_source: "flat_1u_scan",
          grade: "OPEN",
          wager_action: "Unbet (Model Only)"
        },
        { ...opts, paperSizingMode: "recorded", dedupeShadows: false, defaultLeague }
      );
    };
    const modelEv = [];
    const byTwoWayProp = /* @__PURE__ */ new Map();
    for (const { snap } of canonical.values()) {
      const edge = snap.edge_pct !== null && snap.edge_pct !== void 0 ? Number(snap.edge_pct) : NaN;
      if (Number.isFinite(edge) && edge > 0) {
        modelEv.push(toWager(snap, "ModelEV"));
      }
      const ev = String(snap.event_date || "").trim().slice(0, 10);
      const gid = String(snap.game_id || "").trim();
      const tm = String(snap.team || "").trim().toUpperCase();
      const pNorm = normalizeAnalyticsPlayerKey(snap.player);
      const mkt = normalizeMarketLabel(snap.market || "Prop");
      const ln = String(snap.line ?? "").trim();
      const sel = normalizeSelectionLabel(snap.side || "Over");
      const pk = `${ev}|${gid}|${tm}|${pNorm}|${mkt.toUpperCase()}|${ln}`;
      const entry = byTwoWayProp.get(pk) ?? {};
      if (sel === "Under") entry.Under = snap;
      else entry.Over = snap;
      byTwoWayProp.set(pk, entry);
    }
    const modelLean = [];
    for (const sides of byTwoWayProp.values()) {
      if (sides.Over && sides.Under) {
        const io = americanToImpliedProb2(Number(sides.Over.closing_odds) || -110);
        const iu = americanToImpliedProb2(Number(sides.Under.closing_odds) || -110);
        const bookOverProb = io + iu > 0 ? io / (io + iu) : 0.5;
        const modOverProb = sides.Over.model_prob !== null && sides.Over.model_prob !== void 0 ? Number(sides.Over.model_prob) : 0.5;
        modelLean.push(toWager(modOverProb >= bookOverProb ? sides.Over : sides.Under, "ModelLean"));
      } else {
        const single = sides.Over ?? sides.Under;
        if (single) modelLean.push(toWager(single, "ModelLean"));
      }
    }
    return { modelEv, modelLean };
  }
  function mergeSnapshotsIntoModelPools(bridgeModelEv, bridgeModelLean, snapshots, opts = {}) {
    const local = snapshotsToModelAnalyticsWagers(snapshots, opts);
    if (local.modelEv.length === 0 && local.modelLean.length === 0) {
      return { modelEv: bridgeModelEv.slice(), modelLean: bridgeModelLean.slice() };
    }
    const evSigs = new Set(bridgeModelEv.map(propSignature));
    const leanSigs = new Set(bridgeModelLean.map(propSignature));
    const mergedEv = bridgeModelEv.concat(local.modelEv.filter((w) => !evSigs.has(propSignature(w))));
    const mergedLean = bridgeModelLean.concat(local.modelLean.filter((w) => !leanSigs.has(propSignature(w))));
    return { modelEv: mergedEv, modelLean: mergedLean };
  }

  // packages/betslip/src/analytics/metrics.ts
  function computeCohortAvgStake(wagers) {
    const settledStakes = wagers.filter((w) => isSettledGrade(w.grade) && !isDnpVoid(w) && w.stake > 0).map((w) => w.stake);
    if (settledStakes.length > 0) return mean(settledStakes);
    const allStakes = wagers.filter((w) => w.stake > 0).map((w) => w.stake);
    return mean(allStakes);
  }
  function computeBucketMetrics(wagers, portfolioAvgStake, outsizedMult = 1.5) {
    const voidRows = wagers.filter((w) => isDnpVoid(w));
    const settled = wagers.filter((w) => isSettledGrade(w.grade) && !isDnpVoid(w));
    const openRows = wagers.filter((w) => w.grade === "OPEN");
    const wins = settled.filter((w) => w.grade === "WIN");
    const losses = settled.filter((w) => w.grade === "LOSS");
    const pushes = settled.filter((w) => w.grade === "PUSH");
    const decided = settled.filter((w) => w.grade === "WIN" || w.grade === "LOSS");
    const settledStakes = settled.filter((w) => w.stake > 0).map((w) => w.stake);
    const allStakes = wagers.filter((w) => w.stake > 0).map((w) => w.stake);
    const activeStakes = settledStakes.length > 0 ? settledStakes : allStakes;
    const avgStake = mean(activeStakes);
    const medianStake = median(activeStakes);
    const minStake = activeStakes.length > 0 ? Math.min(...activeStakes) : 0;
    const maxStake = activeStakes.length > 0 ? Math.max(...activeStakes) : 0;
    const baseAvg = portfolioAvgStake && portfolioAvgStake > 0 ? portfolioAvgStake : avgStake;
    const relStakeVsAvg = baseAvg > 0 ? avgStake / baseAvg : 0;
    const maxRelStake = baseAvg > 0 ? maxStake / baseAvg : 0;
    const winStakes = wins.filter((w) => w.stake > 0).map((w) => w.stake);
    const lossStakes = losses.filter((w) => w.stake > 0).map((w) => w.stake);
    const avgWinStake = mean(winStakes);
    const avgLossStake = mean(lossStakes);
    const winRelStake = baseAvg > 0 && winStakes.length > 0 ? avgWinStake / baseAvg : 0;
    const lossRelStake = baseAvg > 0 && lossStakes.length > 0 ? avgLossStake / baseAvg : 0;
    const totalWagered = round2(settled.reduce((a, w) => a + w.stake, 0));
    const openWagered = round2(openRows.reduce((a, w) => a + w.stake, 0));
    const amountWon = round2(wins.reduce((a, w) => a + w.amount_won, 0));
    const amountLost = round2(losses.reduce((a, w) => a + w.amount_lost, 0));
    const netProfit = round2(amountWon - amountLost);
    const roiPct = totalWagered > 0 ? round2(netProfit / totalWagered * 100) : 0;
    const profitFactor = amountLost > 0 ? round2(amountWon / amountLost) : amountWon > 0 ? 99.99 : null;
    const winRatePct = decided.length > 0 ? round2(wins.length / decided.length * 100) : 0;
    const probSource = decided.length > 0 ? decided : wagers;
    const avgImpliedProb = probSource.length > 0 ? mean(probSource.map((w) => w.implied_prob)) : 0;
    const breakevenWinRatePct = probSource.length > 0 ? round2(avgImpliedProb * 100) : 0;
    const avgOdds = probSource.length > 0 ? probToAmericanInt(avgImpliedProb) : 0;
    const winVsBreakevenPct = decided.length > 0 ? round2(winRatePct - breakevenWinRatePct) : 0;
    const flat1uNetUnits = settled.reduce((a, w) => a + w.unit_return, 0);
    const flat1uRoiPct = settled.length > 0 ? round2(flat1uNetUnits / settled.length * 100) : 0;
    const sizingImpactPct = settled.length > 0 ? round2(roiPct - flat1uRoiPct) : 0;
    const netAvgBetUnits = baseAvg > 0 ? round2(netProfit / baseAvg) : 0;
    const edgeVals = (settled.length > 0 ? settled : wagers).map((w) => w.edge_pct).filter((v) => v !== null && Number.isFinite(v));
    const avgEdgePct = edgeVals.length > 0 ? round2(mean(edgeVals)) : null;
    const modelProbVals = (decided.length > 0 ? decided : wagers).map((w) => w.model_prob).filter((v) => v !== null && v !== void 0 && Number.isFinite(v));
    const avgModelProbPct = modelProbVals.length > 0 ? round2(mean(modelProbVals) * 100) : null;
    const calibrationGapPct = decided.length > 0 && avgModelProbPct !== null ? round2(winRatePct - avgModelProbPct) : null;
    const outsizedCount = settled.filter((w) => baseAvg > 0 && w.stake / baseAvg >= outsizedMult).length;
    return {
      total_wagers: wagers.length,
      settled_count: settled.length,
      open_count: openRows.length,
      void_count: voidRows.length,
      wins: wins.length,
      losses: losses.length,
      pushes: pushes.length,
      record: pushes.length > 0 ? `${wins.length}-${losses.length}-${pushes.length}` : `${wins.length}-${losses.length}`,
      win_rate_pct: winRatePct,
      avg_model_prob_pct: avgModelProbPct,
      calibration_gap_pct: calibrationGapPct,
      avg_odds: avgOdds,
      breakeven_win_rate_pct: breakevenWinRatePct,
      win_vs_breakeven_pct: winVsBreakevenPct,
      avg_edge_pct: avgEdgePct,
      total_wagered: totalWagered,
      open_wagered: openWagered,
      amount_won: amountWon,
      amount_lost: amountLost,
      net_profit: netProfit,
      net_avg_bet_units: netAvgBetUnits,
      roi_pct: roiPct,
      flat_1u_net_units: round2(flat1uNetUnits),
      flat_1u_roi_pct: flat1uRoiPct,
      sizing_impact_pct: sizingImpactPct,
      profit_factor: profitFactor,
      portfolio_avg_stake: round2(baseAvg),
      avg_stake: round2(avgStake),
      median_stake: round2(medianStake),
      min_stake: round2(minStake),
      max_stake: round2(maxStake),
      rel_stake_vs_avg: round2(relStakeVsAvg),
      max_rel_stake: round2(maxRelStake),
      avg_win_stake: round2(avgWinStake),
      avg_loss_stake: round2(avgLossStake),
      win_rel_stake: round2(winRelStake),
      loss_rel_stake: round2(lossRelStake),
      outsized_count: outsizedCount
    };
  }
  function simulateStakeCap(wagers, capMult, baseAvg) {
    const settled = wagers.filter((w) => isSettledGrade(w.grade) && !isDnpVoid(w) && w.stake > 0);
    if (settled.length === 0) {
      return {
        cap_multiple: capMult,
        cap_dollar_limit: 0,
        clipped_wager_count: 0,
        total_wagered: 0,
        amount_won: 0,
        amount_lost: 0,
        net_profit: 0,
        roi_pct: 0
      };
    }
    const capDollars = round2(baseAvg * capMult);
    let totWagered = 0;
    let won = 0;
    let lost = 0;
    let clipped = 0;
    for (const w of settled) {
      const sEff = Math.min(w.stake, capDollars);
      if (w.stake > capDollars + 1e-6) clipped++;
      totWagered += sEff;
      if (w.grade === "WIN") won += sEff * w.unit_return;
      else if (w.grade === "LOSS") lost += sEff;
    }
    totWagered = round2(totWagered);
    won = round2(won);
    lost = round2(lost);
    const net = round2(won - lost);
    return {
      cap_multiple: capMult,
      cap_dollar_limit: capDollars,
      clipped_wager_count: clipped,
      total_wagered: totWagered,
      amount_won: won,
      amount_lost: lost,
      net_profit: net,
      roi_pct: totWagered > 0 ? round2(net / totWagered * 100) : 0
    };
  }
  function computePortfolioDiagnostics(wagers, outsizedMult = 1.5) {
    const baseAvg = computeCohortAvgStake(wagers);
    const summary = computeBucketMetrics(wagers, baseAvg, outsizedMult);
    const settled = wagers.filter((w) => isSettledGrade(w.grade) && !isDnpVoid(w));
    const outsizedRows = wagers.filter((w) => baseAvg > 0 && w.stake / baseAvg >= outsizedMult);
    const normalRows = wagers.filter((w) => baseAvg <= 0 || w.stake / baseAvg < outsizedMult);
    const outsizedMetrics = computeBucketMetrics(outsizedRows, baseAvg, outsizedMult);
    const normalMetrics = computeBucketMetrics(normalRows, baseAvg, outsizedMult);
    const settledBySize = settled.slice().sort((a, b) => b.stake - a.stake || Math.abs(b.net_profit) - Math.abs(a.net_profit));
    const top3Ids = new Set(settled.length > 3 ? settledBySize.slice(0, 3).map((w) => w.wager_id) : []);
    const exTop3Metrics = computeBucketMetrics(
      settled.filter((w) => !top3Ids.has(w.wager_id)),
      baseAvg,
      outsizedMult
    );
    const counterfactuals = [
      {
        id: "actual",
        label: "Actual Sized Portfolio",
        note: "Recorded / Kelly stakes",
        total_wagered: summary.total_wagered,
        amount_won: summary.amount_won,
        amount_lost: summary.amount_lost,
        net_profit: summary.net_profit,
        roi_pct: summary.roi_pct
      },
      {
        id: "flat_1u",
        label: `Equal-Stake (1.0x = $${baseAvg.toFixed(2)})`,
        note: "Removes bet-size skew",
        total_wagered: round2(settled.length * baseAvg),
        amount_won: round2(settled.filter((w) => w.grade === "WIN").reduce((a, w) => a + baseAvg * w.unit_return, 0)),
        amount_lost: round2(settled.filter((w) => w.grade === "LOSS").length * baseAvg),
        net_profit: round2(summary.flat_1u_net_units * baseAvg),
        roi_pct: summary.flat_1u_roi_pct
      },
      {
        id: "cap_1_25x",
        label: "Capped at 1.25x Avg Stake",
        note: `Clips stakes > $${(baseAvg * 1.25).toFixed(2)}`,
        ...simulateStakeCap(settled, 1.25, baseAvg)
      },
      {
        id: "cap_1_50x",
        label: "Capped at 1.50x Avg Stake",
        note: `Clips stakes > $${(baseAvg * 1.5).toFixed(2)}`,
        ...simulateStakeCap(settled, 1.5, baseAvg)
      },
      {
        id: "ex_outsized",
        label: `Ex-Outsized (< ${outsizedMult.toFixed(2)}x Avg)`,
        note: `Excludes ${outsizedMetrics.settled_count} outsized bet(s)`,
        total_wagered: normalMetrics.total_wagered,
        amount_won: normalMetrics.amount_won,
        amount_lost: normalMetrics.amount_lost,
        net_profit: normalMetrics.net_profit,
        roi_pct: normalMetrics.roi_pct
      },
      {
        id: "ex_top_3",
        label: "Ex-Top 3 Largest Bets",
        note: "Tail concentration check",
        total_wagered: exTop3Metrics.total_wagered,
        amount_won: exTop3Metrics.amount_won,
        amount_lost: exTop3Metrics.amount_lost,
        net_profit: exTop3Metrics.net_profit,
        roi_pct: exTop3Metrics.roi_pct
      }
    ];
    const decorateSwing = (w) => {
      const relSz = baseAvg > 0 ? round2(w.stake / baseAvg) : 0;
      let roiImpact = 0;
      if (w.grade !== "OPEN" && summary.total_wagered - w.stake > 0) {
        const roiWithout = (summary.net_profit - w.net_profit) / (summary.total_wagered - w.stake) * 100;
        roiImpact = round2(summary.roi_pct - roiWithout);
      }
      return {
        ...w,
        rel_stake_vs_avg: relSz,
        portfolio_roi_impact_pct: roiImpact
      };
    };
    const largestPnlSwings = settled.slice().sort((a, b) => Math.abs(b.net_profit) - Math.abs(a.net_profit) || b.stake - a.stake).slice(0, 15).map(decorateSwing);
    const largestWagers = wagers.slice().sort((a, b) => b.stake - a.stake || Math.abs(b.net_profit) - Math.abs(a.net_profit)).slice(0, 15).map(decorateSwing);
    let headline = "No settled selections in active filter";
    let explanation = "Adjust filters above or settle games to inspect performance.";
    if (summary.settled_count > 0) {
      const sd = summary.sizing_impact_pct;
      if (Math.abs(sd) >= 1.5) {
        headline = sd > 0 ? `Positive Bet-Sizing Lift (+${sd.toFixed(2)}% ROI above 1u Flat)` : `Outsized Bet Swing Drag (${sd.toFixed(2)}% ROI vs 1u Flat)`;
      } else if (summary.win_rate_pct < 50 && summary.roi_pct > 0 || summary.win_rate_pct > 52 && summary.roi_pct < 0) {
        headline = "Win-Rate vs. Moneyline / Sizing Divergence";
      } else {
        headline = `${summary.record} (${summary.win_rate_pct.toFixed(1)}% vs ${summary.breakeven_win_rate_pct.toFixed(1)}% BE) • ${summary.flat_1u_roi_pct >= 0 ? "+" : ""}${summary.flat_1u_roi_pct.toFixed(2)}% 1u ROI`;
      }
      explanation = `Record ${summary.record} (${summary.win_rate_pct.toFixed(1)}% hit rate vs ${summary.breakeven_win_rate_pct.toFixed(1)}% implied breakeven). Equal 1u stakes return ${summary.flat_1u_roi_pct >= 0 ? "+" : ""}${summary.flat_1u_roi_pct.toFixed(2)}% ROI` + (Math.abs(sd) >= 0.05 ? `; sized stakes shifted ROI by ${sd >= 0 ? "+" : ""}${sd.toFixed(2)}% to ${summary.roi_pct >= 0 ? "+" : ""}${summary.roi_pct.toFixed(2)}%.` : ".");
    }
    return {
      summary,
      divergence_headline: headline,
      divergence_explanation: explanation,
      counterfactuals,
      outsized_metrics: outsizedMetrics,
      normal_metrics: normalMetrics,
      largest_pnl_swings: largestPnlSwings,
      largest_wagers: largestWagers
    };
  }

  // packages/betslip/src/analytics/momentum.ts
  function computeRollingTrends(wagers) {
    const settled = (wagers ?? []).filter((w) => isSettledGrade(w.grade) && !isDnpVoid(w));
    if (settled.length === 0) {
      return {
        windows: [],
        daily_slates: [],
        slate_streak_label: "No settled slates",
        is_heating_up: false,
        l3_vs_overall_roi_delta: 0
      };
    }
    const ordered = settled.slice().sort((a, b) => String(a.event_date || "").localeCompare(String(b.event_date || "")));
    const baseAvg = computeCohortAvgStake(ordered) || 10;
    const byDate = /* @__PURE__ */ new Map();
    for (const w of ordered) {
      const d = w.event_date || "Unknown";
      const list = byDate.get(d) ?? [];
      list.push(w);
      byDate.set(d, list);
    }
    const sortedDates = Array.from(byDate.keys()).sort();
    const dailySlates = sortedDates.map((d) => {
      const dm = computeBucketMetrics(byDate.get(d) ?? [], baseAvg);
      return {
        date: d,
        shortDate: d.slice(5),
        settled_count: dm.settled_count,
        wins: dm.wins,
        losses: dm.losses,
        record: `${dm.wins}-${dm.losses}`,
        win_rate_pct: dm.win_rate_pct,
        net_profit: dm.net_profit,
        roi_pct: dm.roi_pct,
        flat_1u_net: dm.flat_1u_net_units,
        flat_1u_roi_pct: dm.flat_1u_roi_pct
      };
    });
    let streakCount = 0;
    let streakDir = "";
    for (let i = dailySlates.length - 1; i >= 0; i--) {
      const ds = dailySlates[i];
      if (!ds) continue;
      const metric = Math.abs(ds.net_profit) > 1e-6 ? ds.net_profit : ds.flat_1u_net;
      if (Math.abs(metric) < 1e-9) continue;
      const dir = metric > 0 ? "W" : "L";
      if (!streakDir) {
        streakDir = dir;
        streakCount = 1;
      } else if (dir === streakDir) {
        streakCount++;
      } else {
        break;
      }
    }
    const slateStreakLabel = streakDir === "W" && streakCount >= 2 ? `🔥 ${streakCount} Straight Winning Slates` : streakDir === "W" ? "▲ Last Slate Won" : `${streakCount} Down Slate${streakCount !== 1 ? "s" : ""}`;
    const buildWindow = (id, label, subset, slateCnt) => {
      const m = computeBucketMetrics(subset, baseAvg);
      let winSlates = null;
      let actualSlates = null;
      if (slateCnt > 0) {
        const subDates = sortedDates.slice(-slateCnt);
        actualSlates = subDates.length;
        winSlates = subDates.filter((d) => {
          const dm = computeBucketMetrics(byDate.get(d) ?? [], baseAvg);
          return dm.flat_1u_net_units > 0 || dm.net_profit > 0;
        }).length;
      }
      return {
        id,
        label,
        slate_count: actualSlates,
        winning_slates: winSlates,
        settled_count: m.settled_count,
        wins: m.wins,
        losses: m.losses,
        record: `${m.wins}-${m.losses}`,
        win_rate_pct: m.win_rate_pct,
        breakeven_pct: m.breakeven_win_rate_pct,
        net_profit: m.net_profit,
        roi_pct: m.roi_pct,
        flat_1u_net: m.flat_1u_net_units,
        flat_1u_roi_pct: m.flat_1u_roi_pct
      };
    };
    const lastKSlates = (k) => {
      const keep = new Set(sortedDates.slice(-k));
      return ordered.filter((w) => keep.has(w.event_date || "Unknown"));
    };
    const l3 = buildWindow("l3", "Last 3 Slates", lastKSlates(3), 3);
    const l5 = buildWindow("l5", "Last 5 Slates", lastKSlates(5), 5);
    const l7 = buildWindow("l7", "Last 7 Slates", lastKSlates(7), 7);
    const l15 = buildWindow("l15", "Last 15 Graded", ordered.slice(-15), 0);
    const overall = buildWindow("all", "Season Overall", ordered, sortedDates.length);
    const l3Delta = round2(l3.flat_1u_roi_pct - overall.flat_1u_roi_pct);
    const isHeatingUp = l3.flat_1u_roi_pct > 0 && (l3Delta >= 3 || streakDir === "W" && streakCount >= 2);
    return {
      windows: [l3, l5, l7, l15, overall],
      daily_slates: dailySlates,
      slate_streak_label: slateStreakLabel,
      is_heating_up: isHeatingUp,
      l3_vs_overall_roi_delta: l3Delta
    };
  }
  function computeCohortMomentum(wagers, opts = {}) {
    const recentSlates = Number(opts.recentSlates) || 5;
    const teamIcon = opts.teamIcon ?? "🏟️";
    const teamHeadlineSuffix = opts.teamHeadlineSuffix ?? "Players";
    const teamSubtitle = opts.teamSubtitle ?? "Team player group beating market implied odds";
    const decided = (wagers ?? []).filter((w) => (w.grade === "WIN" || w.grade === "LOSS") && !isDnpVoid(w));
    if (decided.length === 0) {
      return { hot_signals: [], team_signals: [], player_signals: [], market_signals: [], cold_traps: [] };
    }
    const ordered = decided.slice().sort((a, b) => String(a.event_date || "").localeCompare(String(b.event_date || "")));
    const dates = Array.from(new Set(ordered.map((w) => w.event_date).filter(Boolean))).sort();
    const recentDateSet = new Set(dates.slice(-recentSlates));
    const isLarge = ordered.length >= 400;
    const minTeamN = isLarge ? 12 : 4;
    const minPlayerN = isLarge ? 5 : 3;
    const minPocketN = isLarge ? 14 : 5;
    const evalGroup = (items, category, icon, headline, subtitle, filterPatch, minN) => {
      if (items.length < minN) return null;
      const m = computeBucketMetrics(items);
      const last5 = items.slice(-5);
      const l5Wins = last5.filter((x) => x.grade === "WIN").length;
      const recentItems = items.filter((x) => recentDateSet.has(x.event_date));
      const recM = recentItems.length > 0 ? computeBucketMetrics(recentItems) : m;
      const beatMarket = round2(m.win_rate_pct - m.breakeven_win_rate_pct);
      const roi1u = m.flat_1u_roi_pct;
      const score = roi1u * 0.65 + beatMarket * 0.85 + (recentItems.length >= 3 ? recM.flat_1u_roi_pct * 0.35 : 0) + (l5Wins >= 4 ? 8 : 0);
      return {
        category,
        icon,
        headline,
        subtitle,
        record: `${m.wins}-${m.losses}`,
        settled_count: m.settled_count,
        win_rate_pct: m.win_rate_pct,
        breakeven_pct: m.breakeven_win_rate_pct,
        beat_market_pct: beatMarket,
        avg_odds: m.avg_odds,
        roi_pct: m.roi_pct,
        flat_1u_roi_pct: roi1u,
        net_profit: m.net_profit,
        flat_1u_net: m.flat_1u_net_units,
        last5_str: `${l5Wins} of ${last5.length}`,
        last5_wins: l5Wins,
        last5_count: last5.length,
        recent_record: recentItems.length > 0 ? `${recM.wins}-${recM.losses}` : "",
        recent_roi_pct: recentItems.length > 0 ? recM.flat_1u_roi_pct : 0,
        filter_patch: filterPatch,
        _score: round2(score)
      };
    };
    const byTeam = /* @__PURE__ */ new Map();
    for (const w of ordered) {
      if (!w.team) continue;
      const list = byTeam.get(w.team) ?? [];
      list.push(w);
      byTeam.set(w.team, list);
    }
    const teamSignals = [];
    const coldTraps = [];
    for (const [tm, rows] of byTeam.entries()) {
      const ev = evalGroup(
        rows,
        "TEAM",
        teamIcon,
        `${tm} ${teamHeadlineSuffix}`,
        teamSubtitle,
        { team: tm },
        minTeamN
      );
      if (!ev) continue;
      if (ev.flat_1u_roi_pct >= 5 && ev.beat_market_pct >= 2.5 || ev.last5_count >= 5 && ev.last5_wins >= 4 && ev.flat_1u_roi_pct > 0) {
        teamSignals.push(ev);
      } else if (ev.flat_1u_roi_pct <= -15 && rows.length >= minTeamN) {
        coldTraps.push(ev);
      }
    }
    teamSignals.sort((a, b) => b._score - a._score || b.settled_count - a.settled_count);
    const byPlayer = /* @__PURE__ */ new Map();
    for (const w of ordered) {
      if (!w.player_team || w.player_team === "Unknown") continue;
      const pk = `${w.player_norm}|${w.team}`;
      const entry = byPlayer.get(pk) ?? { name: w.player_team, team: w.team, rows: [] };
      entry.rows.push(w);
      byPlayer.set(pk, entry);
    }
    const playerSignals = [];
    for (const { name, team, rows } of byPlayer.values()) {
      const lbl = team ? `${name} (${team})` : name;
      const domSide = rows.filter((r) => r.selection === "Under").length >= rows.length * 0.7 ? "Mostly Unders" : rows.filter((r) => r.selection === "Over").length >= rows.length * 0.7 ? "Mostly Overs" : "Mixed O/U";
      const ev = evalGroup(
        rows,
        "PLAYER",
        "⭐",
        lbl,
        `${domSide} • Cashing above market expectation`,
        team ? { team } : {},
        minPlayerN
      );
      if (ev && ev.flat_1u_roi_pct >= 15 && ev.win_rate_pct >= 65) {
        playerSignals.push(ev);
      }
    }
    playerSignals.sort((a, b) => b.flat_1u_net - a.flat_1u_net || b.flat_1u_roi_pct - a.flat_1u_roi_pct);
    const byMktTotSel = /* @__PURE__ */ new Map();
    for (const w of ordered) {
      if (!w.market || !w.line || !w.selection) continue;
      const k = `${w.market}|${w.selection}|${w.line}`;
      const entry = byMktTotSel.get(k) ?? { mk: w.market, sel: w.selection, ln: w.line, rows: [] };
      entry.rows.push(w);
      byMktTotSel.set(k, entry);
    }
    const marketSignals = [];
    for (const { mk, sel, ln, rows } of byMktTotSel.values()) {
      const ev = evalGroup(
        rows,
        "MARKET • TOTAL",
        "🎯",
        `${mk} • ${sel} ${ln}`,
        `Posted total ${ln} (${sel}s)`,
        { market: mk, selection: sel, line: ln },
        minPocketN
      );
      if (!ev) continue;
      if (ev.flat_1u_roi_pct >= 2.5) {
        marketSignals.push(ev);
      } else if (ev.flat_1u_roi_pct <= -8.5) {
        coldTraps.push(ev);
      }
    }
    const byEdgeOdds = /* @__PURE__ */ new Map();
    for (const w of ordered) {
      const eb = classifyEdgeBucket(w.edge_pct);
      const ob = classifyOddsBucket(w.odds);
      if (eb === "Unmodeled") continue;
      const k = `${eb}|||${ob}`;
      const entry = byEdgeOdds.get(k) ?? { eb, ob, rows: [] };
      entry.rows.push(w);
      byEdgeOdds.set(k, entry);
    }
    for (const { eb, ob, rows } of byEdgeOdds.values()) {
      const ev = evalGroup(
        rows,
        "EDGE × ODDS",
        "📐",
        `${eb} @ ${ob}`,
        "Edge band + attached moneyline pocket",
        { edgeBucket: eb, oddsBucket: ob },
        minPocketN
      );
      if (!ev) continue;
      if (ev.flat_1u_roi_pct >= 4) {
        marketSignals.push(ev);
      } else if (ev.flat_1u_roi_pct <= -12) {
        coldTraps.push(ev);
      }
    }
    marketSignals.sort((a, b) => b._score - a._score || b.settled_count - a.settled_count);
    coldTraps.sort((a, b) => a.flat_1u_roi_pct - b.flat_1u_roi_pct);
    const hotSignals = [].concat(marketSignals.slice(0, 4)).concat(teamSignals.slice(0, 4)).concat(playerSignals.slice(0, 4)).sort((a, b) => b._score - a._score);
    return {
      hot_signals: hotSignals.slice(0, 9),
      team_signals: teamSignals.slice(0, 9),
      player_signals: playerSignals.slice(0, 9),
      market_signals: marketSignals.slice(0, 9),
      cold_traps: coldTraps.slice(0, 6)
    };
  }

  // packages/betslip/src/analytics/breakdowns.ts
  function getDimensionValue(w, dim, baseAvg) {
    switch (dim) {
      case "edge_bucket":
        return classifyEdgeBucket(w.edge_pct);
      case "odds_bucket":
        return classifyOddsBucket(w.odds);
      case "market":
        return w.market || "Prop";
      case "selection":
        return w.selection || "Other";
      case "line":
        return w.line || "—";
      case "selection_line":
        return `${w.selection || "Over"} ${w.line || ""}`.trim();
      case "market_selection":
        return `${w.market} • ${w.selection}`;
      case "market_line_selection":
        return `${w.market} • ${w.selection} ${w.line}`.trim();
      case "team":
        return w.team || "UNK";
      case "rel_size_bucket":
        return classifyRelSizeBucket(w.stake, baseAvg);
      case "bet_type":
        return w.bet_type;
      case "wager_action":
        return w.wager_action || "Unbet (Model Only)";
      case "sportsbook":
        return w.sportsbook || "Unspecified Book";
      case "event_date":
        return w.event_date || "Unknown";
      default: {
        const rec = w;
        return String(rec[dim] || "Other");
      }
    }
  }
  function sortDimensionKeys(dim, keysIterable) {
    const keys = Array.from(new Set(keysIterable));
    const mapOrder = {
      edge_bucket: EDGE_BUCKET_ORDER,
      odds_bucket: ODDS_BUCKET_ORDER,
      market: MARKET_ORDER,
      selection: SELECTION_ORDER,
      rel_size_bucket: REL_SIZE_BUCKET_ORDER,
      bet_type: BET_TYPE_ORDER,
      wager_action: WAGER_ACTION_ORDER
    };
    const ord = mapOrder[dim];
    if (ord) {
      return keys.sort((a, b) => {
        const ia = ord.indexOf(a);
        const ib = ord.indexOf(b);
        if (ia !== -1 && ib !== -1) return ia - ib;
        if (ia !== -1) return -1;
        if (ib !== -1) return 1;
        return a.localeCompare(b);
      });
    }
    if (dim === "line") {
      return keys.sort((a, b) => (parseFloat(a) || 999) - (parseFloat(b) || 999) || a.localeCompare(b));
    }
    if (dim === "selection_line") {
      return keys.sort((a, b) => {
        const pa = a.split(/\s+/);
        const pb = b.split(/\s+/);
        const la = parseFloat(pa[pa.length - 1] ?? "") || 999;
        const lb = parseFloat(pb[pb.length - 1] ?? "") || 999;
        if (la !== lb) return la - lb;
        return SELECTION_ORDER.indexOf(pa[0] ?? "") - SELECTION_ORDER.indexOf(pb[0] ?? "");
      });
    }
    if (dim === "market_selection" || dim === "market_line_selection") {
      return keys.sort((a, b) => {
        const [ma = "", restA = ""] = a.split("•").map((s) => s.trim());
        const [mb = "", restB = ""] = b.split("•").map((s) => s.trim());
        const dm = (MARKET_ORDER.indexOf(ma) === -1 ? 99 : MARKET_ORDER.indexOf(ma)) - (MARKET_ORDER.indexOf(mb) === -1 ? 99 : MARKET_ORDER.indexOf(mb));
        if (dm !== 0) return dm;
        return restA.localeCompare(restB, void 0, { numeric: true });
      });
    }
    return keys.sort((a, b) => a.localeCompare(b));
  }
  function buildBreakdown(wagers, dimension, portfolioAvgStake, outsizedMult = 1.5) {
    const baseAvg = portfolioAvgStake && portfolioAvgStake > 0 ? portfolioAvgStake : computeCohortAvgStake(wagers);
    const groups = /* @__PURE__ */ new Map();
    for (const w of wagers) {
      const k = getDimensionValue(w, dimension, baseAvg);
      const list = groups.get(k) ?? [];
      list.push(w);
      groups.set(k, list);
    }
    const keys = sortDimensionKeys(dimension, groups.keys());
    const rows = keys.map((k) => {
      const bucketWagers = groups.get(k) ?? [];
      return {
        key: k,
        wagers: bucketWagers,
        ...computeBucketMetrics(bucketWagers, baseAvg, outsizedMult)
      };
    });
    return {
      dimension,
      dimension_label: DIMENSIONS[dimension] || dimension,
      portfolio_avg_stake: round2(baseAvg),
      rows,
      totals: computeBucketMetrics(wagers, baseAvg, outsizedMult)
    };
  }
  function buildCrosstab(wagers, rowDim, colDim, portfolioAvgStake, outsizedMult = 1.5) {
    const avgByCohort = {
      Cash: computeCohortAvgStake(wagers.filter((w) => w.bet_type === "Cash")),
      Model: computeCohortAvgStake(wagers.filter((w) => w.bet_type === "Model")),
      ModelEV: computeCohortAvgStake(wagers.filter((w) => w.bet_type === "ModelEV")),
      ModelLean: computeCohortAvgStake(wagers.filter((w) => w.bet_type === "ModelLean")),
      Paper: computeCohortAvgStake(wagers.filter((w) => w.bet_type === "Paper"))
    };
    const overallAvg = portfolioAvgStake && portfolioAvgStake > 0 ? portfolioAvgStake : computeCohortAvgStake(wagers);
    const effectiveAvgFor = (w) => {
      if (rowDim === "bet_type" || colDim === "bet_type") {
        return avgByCohort[w.bet_type] || overallAvg;
      }
      return overallAvg;
    };
    const rowGroups = /* @__PURE__ */ new Map();
    const colGroups = /* @__PURE__ */ new Map();
    const cellGroups = /* @__PURE__ */ new Map();
    for (const w of wagers) {
      const wAvg = effectiveAvgFor(w);
      const rk = getDimensionValue(w, rowDim, wAvg);
      const ck = getDimensionValue(w, colDim, wAvg);
      const rList = rowGroups.get(rk) ?? [];
      rList.push(w);
      rowGroups.set(rk, rList);
      const cList = colGroups.get(ck) ?? [];
      cList.push(w);
      colGroups.set(ck, cList);
      const cellKey = `${rk}|||${ck}`;
      const cellList = cellGroups.get(cellKey) ?? [];
      cellList.push(w);
      cellGroups.set(cellKey, cellList);
    }
    const rowKeys = sortDimensionKeys(rowDim, rowGroups.keys());
    const colKeys = sortDimensionKeys(colDim, colGroups.keys());
    const rows = rowKeys.map((rk) => {
      const cells = {};
      for (const ck of colKeys) {
        const cw = cellGroups.get(`${rk}|||${ck}`) ?? [];
        const cellBaseAvg = avgByCohort[ck] || avgByCohort[rk] || overallAvg;
        cells[ck] = {
          wagers: cw,
          ...computeBucketMetrics(cw, cellBaseAvg, outsizedMult)
        };
      }
      const rWagers = rowGroups.get(rk) ?? [];
      const rowBaseAvg = avgByCohort[rk] || overallAvg;
      return {
        row_key: rk,
        cells,
        row_total: {
          wagers: rWagers,
          ...computeBucketMetrics(rWagers, rowBaseAvg, outsizedMult)
        }
      };
    });
    const colTotals = {};
    for (const ck of colKeys) {
      const cWagers = colGroups.get(ck) ?? [];
      const colBaseAvg = avgByCohort[ck] || overallAvg;
      colTotals[ck] = {
        wagers: cWagers,
        ...computeBucketMetrics(cWagers, colBaseAvg, outsizedMult)
      };
    }
    return {
      row_dim: rowDim,
      row_label: DIMENSIONS[rowDim] || rowDim,
      col_dim: colDim,
      col_label: DIMENSIONS[colDim] || colDim,
      portfolio_avg_stake: round2(overallAvg),
      row_keys: rowKeys,
      col_keys: colKeys,
      rows,
      col_totals: colTotals,
      grand_total: {
        wagers: wagers.slice(),
        ...computeBucketMetrics(wagers, overallAvg, outsizedMult)
      }
    };
  }
  function buildSourceCombination(pools, sourceMode) {
    const cash = pools.cash ? pools.cash.slice() : [];
    const modelEv = pools.modelEv ? pools.modelEv.slice() : [];
    const modelCard = pools.modelCard ? pools.modelCard.slice() : [];
    const modelLean = pools.modelLean ? pools.modelLean.slice() : [];
    const paper = pools.paper ? pools.paper.slice() : [];
    const cashSigSet = new Set(cash.map(propSignature));
    const modelEvSigSet = new Set(modelEv.map(propSignature));
    switch (String(sourceMode || "MODEL_EV").toUpperCase()) {
      case "CASH":
        return cash;
      case "MODEL_EV":
        return modelEv.map((m) => ({
          ...m,
          wager_action: cashSigSet.has(propSignature(m)) ? "Placed (Cash)" : "Unbet (Model Only)"
        }));
      case "MODEL_CARD":
      case "MODEL":
        return modelCard.map((m) => ({
          ...m,
          wager_action: cashSigSet.has(propSignature(m)) ? "Placed (Cash)" : "Unbet (Model Only)"
        }));
      case "MODEL_LEAN":
        return modelLean;
      case "CASH_AND_MODEL":
        return cash.filter(
          (c) => modelEvSigSet.has(propSignature(c)) || c.edge_pct !== null && c.edge_pct > 0
        );
      case "CASH_OFF_MODEL":
        return cash.filter(
          (c) => !modelEvSigSet.has(propSignature(c)) && (c.edge_pct === null || c.edge_pct <= 0)
        );
      case "MODEL_UNBET":
        return modelEv.filter((m) => !cashSigSet.has(propSignature(m)));
      case "COMPARE_CASH_MODEL":
        return cash.concat(modelCard).concat(modelEv);
      case "PAPER_SANDBOX":
      case "PAPER":
        return paper;
      default:
        return modelEv;
    }
  }
  function filterWagers(wagers, filters = {}) {
    const bt = String(filters.betType || "ALL").toUpperCase();
    const sb = String(filters.sportsbook || "ALL").toLowerCase();
    const mk = String(filters.market || "ALL").toLowerCase();
    const sel = String(filters.selection || "ALL").toLowerCase();
    const ln = String(filters.line || "ALL").trim();
    const eb = String(filters.edgeBucket || "ALL").trim();
    const ob = String(filters.oddsBucket || "ALL").trim();
    const tm = String(filters.team || "ALL").trim().toUpperCase();
    const status = String(filters.status || "ALL").trim().toUpperCase();
    const actionRaw = String(filters.wagerAction || "ALL").trim();
    const actionUpper = actionRaw.toUpperCase();
    const lastNSlates = Number(filters.lastNSlates) || 0;
    const dateFrom = String(filters.dateFrom || "").trim().slice(0, 10);
    const dateTo = String(filters.dateTo || "").trim().slice(0, 10);
    let allowedDates = null;
    if (lastNSlates > 0 && status !== "OPEN") {
      const settledDates = Array.from(
        new Set(
          wagers.filter((w) => isSettledGrade(w.grade) && !isDnpVoid(w) && Boolean(w.event_date)).map((w) => w.event_date)
        )
      ).sort();
      allowedDates = new Set(settledDates.slice(-lastNSlates));
    }
    return wagers.filter((w) => {
      if ((bt === "CASH" || bt === "LIVE") && w.bet_type !== "Cash") return false;
      if (bt === "PAPER" && w.bet_type !== "Paper") return false;
      if (bt === "MODEL" && w.bet_type !== "Model") return false;
      if (bt === "MODELEV" && w.bet_type !== "ModelEV") return false;
      if (bt === "MODELLEAN" && w.bet_type !== "ModelLean") return false;
      if (status === "SETTLED" && (!isSettledGrade(w.grade) || isDnpVoid(w))) return false;
      if (status === "OPEN" && w.grade !== "OPEN") return false;
      if (actionUpper && actionUpper !== "ALL") {
        const wAct = String(w.wager_action || "");
        if (actionUpper === "UNBET") {
          if (wAct !== "Unbet (Model Only)") return false;
        } else if (actionUpper === "CASH") {
          if (wAct !== "Placed (Cash)") return false;
        } else if (wAct.toUpperCase() !== actionUpper) {
          return false;
        }
      }
      if (sb && sb !== "all" && w.sportsbook.toLowerCase() !== sb) return false;
      if (mk && mk !== "all" && w.market.toLowerCase() !== mk) return false;
      if (sel && sel !== "all" && w.selection.toLowerCase() !== sel) return false;
      if (ln && ln.toUpperCase() !== "ALL" && w.line !== ln) return false;
      if (eb && eb.toUpperCase() !== "ALL" && classifyEdgeBucket(w.edge_pct) !== eb) return false;
      if (ob && ob.toUpperCase() !== "ALL" && classifyOddsBucket(w.odds) !== ob) return false;
      if (tm && tm !== "ALL" && w.team.toUpperCase() !== tm) return false;
      if (allowedDates && !allowedDates.has(w.event_date)) return false;
      if (dateFrom && w.event_date && w.event_date < dateFrom) return false;
      if (dateTo && w.event_date && w.event_date > dateTo) return false;
      return true;
    });
  }

  // packages/betslip/src/analytics/csv.ts
  function parseCsvText(csvText) {
    const lines = String(csvText || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) return [];
    const splitCsvRow = (line) => {
      const out = [];
      let cur = "";
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          if (inQuotes && line[i + 1] === '"') {
            cur += '"';
            i++;
          } else {
            inQuotes = !inQuotes;
          }
        } else if (ch === "," && !inQuotes) {
          out.push(cur);
          cur = "";
        } else if (ch !== void 0) {
          cur += ch;
        }
      }
      out.push(cur);
      return out;
    };
    const firstLine = lines[0];
    if (!firstLine) return [];
    const headers = splitCsvRow(firstLine).map((h3) => h3.trim());
    return lines.slice(1).map((line) => {
      const cols = splitCsvRow(line);
      const obj = {};
      headers.forEach((h3, idx) => {
        const val = cols[idx];
        obj[h3] = val !== void 0 ? val.trim() : "";
      });
      return obj;
    });
  }

  // packages/betslip/src/ledger-codecs.ts
  var GRADES = ["OPEN", "WIN", "LOSS", "PUSH"];
  var SNAPSHOT_COMPACT_THRESHOLD = 8e3;
  var SNAPSHOT_COMPACT_TARGET = 6500;
  var SNAPSHOT_QUOTA_FALLBACK_SYNCED_LIMIT = 400;
  function isRecord(v) {
    return typeof v === "object" && v !== null && !Array.isArray(v);
  }
  function optionalText(v) {
    return v === void 0 || v === null || v === "" ? void 0 : String(v);
  }
  function optionalNumber(v) {
    if (v === void 0 || v === null || v === "") return void 0;
    const n = Number(v);
    return Number.isFinite(n) ? n : void 0;
  }
  function wagerFromLegacyRecord(raw, defaultGrade = "OPEN") {
    if (!isRecord(raw)) return null;
    const isPaper = raw.kind === "paper" || raw.stake === "PAPER" || raw.betType === "PAPER" || raw.isPaper === true || raw.is_paper === true || raw.is_paper === 1;
    const gradeText = String(raw.grade || defaultGrade).toUpperCase();
    const grade = GRADES.find((g) => g === gradeText) ?? defaultGrade;
    const typedStake = typeof raw.stake === "number" ? raw.stake : void 0;
    const stake = isPaper ? (raw.kind === "paper" && typedStake !== void 0 ? typedStake : Number(raw.paperStake || raw.paper_stake || raw.portfolioAdviceStake || 25)) || 0 : Number(raw.stake) || 0;
    const netPnl = optionalNumber(raw.netPnl) ?? optionalNumber(raw.net_profit) ?? (isPaper ? optionalNumber(raw.paperPayout) : optionalNumber(raw.payout));
    const base = {
      id: String(raw.id || raw.wagerId || raw.wager_id || ""),
      ticketNo: optionalText(raw.ticketNo || raw.ticketNumber || raw.ticket_no),
      league: String(raw.league || ""),
      sportsbook: String(raw.sportsbook || FALLBACK_SPORTSBOOK),
      gameId: String(raw.gameId || raw.game_id || ""),
      date: String(raw.date || raw.gameDate || raw.event_date || ""),
      placedAtDate: optionalText(raw.placedAtDate || raw.date_placed),
      startTime: optionalText(raw.startTime),
      venue: optionalText(raw.venue),
      team: String(raw.team || ""),
      opponent: optionalText(raw.opponent),
      player: String(raw.player || raw.player_team || ""),
      market: String(raw.market || ""),
      line: String(raw.line ?? ""),
      pick: String(raw.pick || raw.side || ""),
      odds: Number(raw.odds !== void 0 ? raw.odds : raw.bookOdds) || 0,
      fairOdds: optionalNumber(raw.fairOdds) ?? optionalNumber(raw.fair_odds),
      edgePct: optionalNumber(raw.edgePct) ?? optionalNumber(raw.edge_pct),
      portfolioAdviceStake: optionalNumber(raw.portfolioAdviceStake),
      maxEdgeRank: optionalNumber(raw.maxEdgeRank) ?? optionalNumber(raw.max_edge_rank),
      maxEdgeEventTotal: optionalNumber(raw.maxEdgeEventTotal) ?? optionalNumber(raw.max_edge_event_total),
      grade,
      liveStatText: optionalText(raw.liveStatText),
      resultStat: optionalText(raw.resultStat || raw.result_stat),
      netPnl,
      needsVerification: typeof raw.needsVerification === "boolean" ? raw.needsVerification : typeof raw.needsBoxscoreVerify === "boolean" ? raw.needsBoxscoreVerify : void 0
    };
    const compact = Object.fromEntries(
      Object.entries(base).filter(([, v]) => v !== void 0)
    );
    return isPaper ? { ...compact, kind: "paper", stake } : { ...compact, kind: "cash", stake };
  }
  function wagerToBridgeRecord(w) {
    return {
      ...w,
      wagerId: w.id,
      is_paper: w.kind === "paper",
      ...w.kind === "paper" ? { paperStake: w.stake } : {},
      ...w.netPnl !== void 0 ? { payout: w.netPnl } : {}
    };
  }
  function wagerToLegacyStorageRecord(w) {
    const isPaper = w.kind === "paper";
    const stakeFixed = Number(w.stake || 0).toFixed(2);
    const record = {
      id: w.id,
      wagerId: w.id,
      ...w.ticketNo !== void 0 ? { ticketNo: w.ticketNo } : {},
      gameId: w.gameId,
      date: w.date,
      ...w.placedAtDate !== void 0 ? { placedAtDate: w.placedAtDate } : {},
      ...w.startTime !== void 0 ? { startTime: w.startTime } : {},
      ...w.venue !== void 0 ? { venue: w.venue } : {},
      ...w.opponent !== void 0 ? { opponent: w.opponent } : {},
      sportsbook: w.sportsbook,
      betType: isPaper ? "PAPER" : "LIVE",
      league: w.league,
      player: w.player,
      team: w.team,
      market: w.market,
      line: w.line,
      pick: w.pick,
      odds: w.odds,
      ...w.fairOdds !== void 0 ? { fairOdds: w.fairOdds } : {},
      ...w.edgePct !== void 0 ? { edgePct: w.edgePct } : {},
      ...w.portfolioAdviceStake !== void 0 ? { portfolioAdviceStake: Number(w.portfolioAdviceStake).toFixed(2) } : {},
      ...w.maxEdgeRank !== void 0 ? { maxEdgeRank: w.maxEdgeRank } : {},
      ...w.maxEdgeEventTotal !== void 0 ? { maxEdgeEventTotal: w.maxEdgeEventTotal } : {},
      stake: isPaper ? "PAPER" : stakeFixed,
      paperStake: stakeFixed,
      grade: w.grade,
      ...w.liveStatText !== void 0 ? { liveStatText: w.liveStatText } : {},
      ...w.resultStat !== void 0 ? { resultStat: w.resultStat } : {},
      ...w.needsVerification !== void 0 ? { needsBoxscoreVerify: w.needsVerification } : {}
    };
    if (w.grade !== "OPEN") {
      const realized = w.netPnl ?? computeNetPnl(w.stake, w.odds, w.grade);
      record.netPnl = realized;
      record.payout = (isPaper ? 0 : realized).toFixed(2);
      record.paperPayout = realized.toFixed(2);
    }
    return record;
  }
  function pruneSyncedSnapshotsForQuota(archive, keepSynced = SNAPSHOT_QUOTA_FALLBACK_SYNCED_LIMIT) {
    const syncedKeys = Object.keys(archive).filter((k) => Boolean(archive[k]?.synced)).sort(
      (a, b) => String(archive[a]?.updated_at || "").localeCompare(String(archive[b]?.updated_at || ""))
    );
    const dropCount = Math.max(0, syncedKeys.length - Math.max(0, keepSynced));
    if (dropCount === 0) return archive;
    const next = { ...archive };
    for (const k of syncedKeys.slice(0, dropCount)) {
      delete next[k];
    }
    return next;
  }
  function archiveMarketSnapshots(archive, props, sportsbook, now) {
    const next = { ...archive };
    const nowIso = now.toISOString();
    const todayYmd = getTodayBcYmd(now);
    const bookName = String(sportsbook || "Pinnacle").trim();
    for (const sp of props) {
      if (!sp || !sp.player || !Number.isFinite(Number(sp.bookOdds))) continue;
      const evDate = String(sp.gameDate || todayYmd).trim();
      const gid = String(sp.gameId || "").trim();
      const pNorm = stripDiacritics(sp.player).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
      const mktU = String(sp.market || "SOG").trim().toUpperCase();
      const lnS = String(sp.line || "").trim();
      const sdU = String(sp.side || "Over").trim().toUpperCase();
      const leagueU = String(sp.league || "NHL").trim().toUpperCase() || "NHL";
      const baseKey = `${evDate}|${gid}|${bookName.toLowerCase()}|${pNorm}|${mktU}|${lnS}|${sdU}`;
      const key = leagueU === "NHL" ? baseKey : `${leagueU.toLowerCase()}|${baseKey}`;
      const existing = next[key];
      const oddsNum = Number(sp.bookOdds);
      next[key] = {
        snapshot_key: key,
        ...leagueU !== "NHL" ? { league: leagueU } : {},
        event_date: evDate,
        game_id: gid,
        sportsbook: bookName,
        team: sp.team || "",
        opponent: sp.opponent || "",
        player: sp.player,
        market: sp.market || "SOG",
        line: lnS,
        side: sdU === "UNDER" ? "Under" : "Over",
        opening_odds: existing && Number.isFinite(Number(existing.opening_odds)) ? Number(existing.opening_odds) : oddsNum,
        closing_odds: oddsNum,
        model_prob: sp.pModel !== void 0 ? Number(Number(sp.pModel).toFixed(4)) : null,
        fair_odds: sp.fairOdds !== void 0 ? Number(sp.fairOdds) : null,
        edge_pct: sp.edgePctNum !== void 0 ? Number(sp.edgePctNum) : null,
        scan_count: existing ? (Number(existing.scan_count) || 1) + 1 : 1,
        first_seen_at: existing && existing.first_seen_at ? existing.first_seen_at : nowIso,
        updated_at: nowIso,
        synced: false
      };
    }
    const allKeys = Object.keys(next);
    if (allKeys.length > SNAPSHOT_COMPACT_THRESHOLD) {
      allKeys.filter((k) => next[k]?.synced).sort(
        (a, b) => String(next[a]?.updated_at || "").localeCompare(String(next[b]?.updated_at || ""))
      ).slice(0, allKeys.length - SNAPSHOT_COMPACT_TARGET).forEach((k) => {
        delete next[k];
      });
    }
    return next;
  }

  // packages/betslip/src/ledger-bridge-sync.ts
  var SNAPSHOT_SYNC_BATCH = 600;
  async function postToBridge(bridge, fetchImpl, endpoint, payload) {
    if (!bridge?.enabled || !bridge.baseUrl || !fetchImpl) return false;
    try {
      const resp = await fetchImpl(`${bridge.baseUrl.replace(/\/+$/, "")}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      return resp.ok;
    } catch {
      return false;
    }
  }
  function isSettledGradeValue(g) {
    return g === "WIN" || g === "LOSS" || g === "PUSH";
  }
  function matchesBridgeWager(local, bridgeW) {
    if (local.kind !== bridgeW.kind) return false;
    const bridgeIdSet = /* @__PURE__ */ new Set();
    if (bridgeW.id) bridgeIdSet.add(bridgeW.id);
    if (bridgeW.ticketNo) bridgeIdSet.add(String(bridgeW.ticketNo));
    if (local.id && bridgeIdSet.has(local.id)) return true;
    if (local.ticketNo && bridgeIdSet.has(String(local.ticketNo))) return true;
    const pLocal = normalizeAnalyticsPlayerKey(local.player);
    const pBridge = normalizeAnalyticsPlayerKey(bridgeW.player);
    if (!pLocal || pLocal !== pBridge) return false;
    if (normalizeMarketLabel(local.market).toUpperCase() !== normalizeMarketLabel(bridgeW.market).toUpperCase()) {
      return false;
    }
    if (String(local.line || "").trim() !== String(bridgeW.line || "").trim()) return false;
    if (normalizeSelectionLabel(local.pick) !== normalizeSelectionLabel(bridgeW.pick)) return false;
    if (local.date && bridgeW.date && local.date.slice(0, 10) !== bridgeW.date.slice(0, 10)) {
      return false;
    }
    return true;
  }
  function reconcileLedgerWithBridgePayload(state, payload) {
    const empty = {
      state,
      newlySettledCount: 0,
      updatedSettledCount: 0,
      modelKelly: [],
      modelEv: [],
      modelLean: [],
      scannedAudit: null
    };
    if (!isRecord(payload)) return empty;
    const rawSettled = Array.isArray(payload.settled_history) ? payload.settled_history : Array.isArray(payload.settled) ? payload.settled : [];
    const bridgeSettled = rawSettled.flatMap((r) => wagerFromLegacyRecord(r, "WIN") ?? []).filter((w) => isSettledGradeValue(w.grade));
    const modelKelly = Array.isArray(payload.model_kelly) ? payload.model_kelly.filter(isRecord) : [];
    const modelEv = Array.isArray(payload.model_ev) ? payload.model_ev.filter(isRecord) : [];
    const modelLean = Array.isArray(payload.model_lean) ? payload.model_lean.filter(isRecord) : [];
    const scannedAudit = isRecord(payload.scanned_audit) ? payload.scanned_audit : null;
    if (bridgeSettled.length === 0) {
      return { ...empty, modelKelly, modelEv, modelLean, scannedAudit };
    }
    const remainingOpen = [];
    const newlySettled = [];
    for (const openW of state.open) {
      const hit = bridgeSettled.find((bw) => matchesBridgeWager(openW, bw));
      if (!hit || !isSettledGradeValue(hit.grade)) {
        remainingOpen.push(openW);
        continue;
      }
      const effectiveStake = openW.stake > 0 ? openW.stake : hit.stake;
      const resultStat = hit.resultStat || openW.resultStat;
      const isDnp = Boolean(resultStat && resultStat.startsWith("DNP"));
      const netPnl = isDnp && hit.grade === "PUSH" ? 0 : openW.kind === "cash" && hit.netPnl !== void 0 && hit.netPnl !== 0 ? hit.netPnl : computeNetPnl(effectiveStake, openW.odds, hit.grade);
      const { liveStatText: _liveDropped, needsVerification: _nvDropped, ...cleanOpen } = openW;
      const settledWager = {
        ...cleanOpen,
        stake: effectiveStake,
        grade: hit.grade,
        netPnl,
        gameId: openW.gameId || hit.gameId,
        ...openW.fairOdds !== void 0 || hit.fairOdds !== void 0 ? { fairOdds: openW.fairOdds ?? hit.fairOdds } : {},
        ...openW.edgePct !== void 0 || hit.edgePct !== void 0 ? { edgePct: openW.edgePct ?? hit.edgePct } : {},
        ...openW.maxEdgeRank !== void 0 || hit.maxEdgeRank !== void 0 ? { maxEdgeRank: openW.maxEdgeRank ?? hit.maxEdgeRank } : {},
        ...openW.maxEdgeEventTotal !== void 0 || hit.maxEdgeEventTotal !== void 0 ? { maxEdgeEventTotal: openW.maxEdgeEventTotal ?? hit.maxEdgeEventTotal } : {},
        ...resultStat ? { resultStat } : {}
      };
      newlySettled.push(settledWager);
    }
    let updatedSettledCount = 0;
    const refreshedSettled = state.settled.map((s) => {
      const hit = bridgeSettled.find((bw) => matchesBridgeWager(s, bw));
      if (!hit || !isSettledGradeValue(hit.grade)) return s;
      const fillResultStat = !s.resultStat && Boolean(hit.resultStat);
      const fillVerify = s.needsVerification === true;
      const fillFair = s.fairOdds === void 0 && hit.fairOdds !== void 0;
      const fillEdge = s.edgePct === void 0 && hit.edgePct !== void 0;
      const fillMaxEdge = s.maxEdgeRank === void 0 && hit.maxEdgeRank !== void 0;
      if (!fillResultStat && !fillVerify && !fillFair && !fillEdge && !fillMaxEdge) return s;
      updatedSettledCount++;
      const nextGrade = fillVerify ? hit.grade : s.grade;
      const nextResultStat = hit.resultStat || s.resultStat;
      const isDnp = Boolean(nextResultStat && nextResultStat.startsWith("DNP"));
      const nextNetPnl = fillVerify ? isDnp && nextGrade === "PUSH" ? 0 : computeNetPnl(s.stake, s.odds, nextGrade) : s.netPnl;
      const { needsVerification: _cleared, ...rest } = s;
      return {
        ...rest,
        grade: nextGrade,
        ...nextNetPnl !== void 0 ? { netPnl: nextNetPnl } : {},
        ...nextResultStat ? { resultStat: nextResultStat } : {},
        ...s.fairOdds !== void 0 || hit.fairOdds !== void 0 ? { fairOdds: s.fairOdds ?? hit.fairOdds } : {},
        ...s.edgePct !== void 0 || hit.edgePct !== void 0 ? { edgePct: s.edgePct ?? hit.edgePct } : {},
        ...s.maxEdgeRank !== void 0 || hit.maxEdgeRank !== void 0 ? { maxEdgeRank: s.maxEdgeRank ?? hit.maxEdgeRank } : {},
        ...s.maxEdgeEventTotal !== void 0 || hit.maxEdgeEventTotal !== void 0 ? { maxEdgeEventTotal: s.maxEdgeEventTotal ?? hit.maxEdgeEventTotal } : {}
      };
    });
    const nextState = newlySettled.length > 0 || updatedSettledCount > 0 ? {
      ...state,
      open: remainingOpen,
      settled: [...newlySettled, ...refreshedSettled]
    } : state;
    return {
      state: nextState,
      newlySettledCount: newlySettled.length,
      updatedSettledCount,
      modelKelly,
      modelEv,
      modelLean,
      scannedAudit
    };
  }
  function findUnsyncedLocalWagersForBridge(state, payload) {
    if (!isRecord(payload) || !Array.isArray(payload.open_wagers)) {
      return { missingOpen: [], missingSettled: [] };
    }
    const bridgeOpen = payload.open_wagers.flatMap((r) => wagerFromLegacyRecord(r, "OPEN") ?? []);
    const rawSettled = Array.isArray(payload.settled_history) ? payload.settled_history : Array.isArray(payload.settled) ? payload.settled : [];
    const bridgeSettled = rawSettled.flatMap((r) => wagerFromLegacyRecord(r, "WIN") ?? []).filter((w) => isSettledGradeValue(w.grade));
    const missingOpen = [];
    for (const openW of state.open) {
      if (bridgeSettled.some((bw) => matchesBridgeWager(openW, bw))) continue;
      const hitOpen = bridgeOpen.find((bw) => matchesBridgeWager(openW, bw));
      if (!hitOpen) {
        missingOpen.push(openW);
        continue;
      }
      const stakeDiffers = openW.kind === "cash" && Math.abs(openW.stake - hitOpen.stake) >= 0.01;
      const oddsDiffer = openW.odds !== hitOpen.odds;
      const missingBadge = openW.maxEdgeRank !== void 0 && hitOpen.maxEdgeRank === void 0;
      if (stakeDiffers || oddsDiffer || missingBadge) {
        missingOpen.push(openW);
      }
    }
    const missingSettled = [];
    for (const settledW of state.settled.slice(0, 50)) {
      if (!isSettledGradeValue(settledW.grade)) continue;
      if (!bridgeSettled.some((bw) => matchesBridgeWager(settledW, bw))) {
        missingSettled.push(settledW);
      }
    }
    return { missingOpen, missingSettled };
  }
  async function syncUnsyncedSnapshotBatch(archive, bridge, fetchImpl) {
    const batch = Object.values(archive).filter((s) => Boolean(s) && !s.synced).slice(0, SNAPSHOT_SYNC_BATCH);
    if (batch.length === 0) return [];
    const ok = await postToBridge(bridge, fetchImpl, "/api/market/snapshot", { snapshots: batch });
    return ok ? batch.map((item) => item.snapshot_key) : [];
  }
  async function fetchBridgeWagersPayload(bridgeUrlOrOpts, bridge, fetchImpl) {
    const opts = typeof bridgeUrlOrOpts === "string" ? { bridgeUrl: bridgeUrlOrOpts } : bridgeUrlOrOpts ?? {};
    const rawUrl = opts.bridgeUrl ?? (bridge?.enabled && bridge.baseUrl ? bridge.baseUrl : "");
    const baseUrl = rawUrl.trim().replace(/\/+$/, "");
    if (!baseUrl || !fetchImpl) return { ok: false };
    if (opts.triggerSync) {
      try {
        await fetchImpl(`${baseUrl}/api/analytics/sync`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "{}"
        });
      } catch {
      }
    }
    try {
      const resp = await fetchImpl(`${baseUrl}/api/wagers`, { cache: "no-store" });
      if (!resp.ok) return { ok: false };
      const payload = await resp.json();
      return { ok: true, payload };
    } catch {
      return { ok: false };
    }
  }

  // packages/betslip/src/storage-adapters.ts
  function createChromeStorageAdapter(area = chrome.storage.local) {
    return {
      get: async (key) => (await area.get(key))[key],
      set: async (entries) => {
        await area.set(entries);
      }
    };
  }
  function createLocalStorageAdapter(storage, prefix = "") {
    return {
      get: async (key) => {
        const raw = storage.getItem(prefix + key);
        if (raw === null) return void 0;
        try {
          return JSON.parse(raw);
        } catch {
          return void 0;
        }
      },
      set: async (entries) => {
        for (const [k, v] of Object.entries(entries)) {
          storage.setItem(prefix + k, JSON.stringify(v));
        }
      }
    };
  }
  function createMemoryStorageAdapter(initial = {}) {
    const data = new Map(Object.entries(structuredClone(initial)));
    return {
      get: async (key) => structuredClone(data.get(key)),
      set: async (entries) => {
        for (const [k, v] of Object.entries(entries)) {
          data.set(k, structuredClone(v));
        }
      }
    };
  }

  // packages/betslip/src/ledger-store.ts
  var EMPTY_LEDGER = { open: [], settled: [], snapshots: {} };
  function settleWager(w, grade) {
    return { ...w, grade, netPnl: computeNetPnl(w.stake, w.odds, grade) };
  }
  function addOpenWagers(state, wagers) {
    return { ...state, open: [...wagers, ...state.open] };
  }
  function settleOpenWager(state, id, grade) {
    const w = state.open.find((x) => x.id === id);
    if (!w) return state;
    return { ...state, open: state.open.filter((x) => x !== w), settled: [settleWager(w, grade), ...state.settled] };
  }
  function regradeSettledWager(state, id, grade) {
    return { ...state, settled: state.settled.map((s) => s.id === id ? settleWager(s, grade) : s) };
  }
  function reopenSettledWager(state, id) {
    const s = state.settled.find((x) => x.id === id);
    if (!s) return state;
    const { netPnl: _dropped, ...rest } = s;
    const reopened = { ...rest, grade: "OPEN" };
    return { ...state, settled: state.settled.filter((x) => x !== s), open: [reopened, ...state.open] };
  }
  function deleteOpenWager(state, id) {
    return { ...state, open: state.open.filter((w) => w.id !== id) };
  }
  function deleteSettledWager(state, id) {
    return { ...state, settled: state.settled.filter((w) => w.id !== id) };
  }
  function updateOpenWager(state, id, patch) {
    return {
      ...state,
      open: state.open.map((w) => {
        if (w.id !== id) return w;
        const odds = patch.odds !== void 0 && Number.isFinite(patch.odds) && patch.odds !== 0 ? patch.odds : w.odds;
        const stake = patch.stake !== void 0 && Number.isFinite(patch.stake) && patch.stake > 0 ? patch.stake : w.stake;
        return { ...w, odds, stake };
      })
    };
  }
  var lower = (v) => String(v || "").toLowerCase();
  var upper = (v) => String(v || "").toUpperCase();
  function mergeScrapedOpenWagers(state, rows) {
    let alreadyTrackedCount = 0;
    const added = [];
    const enriched = [];
    const open = state.open.slice();
    for (const row of rows) {
      if (row.ticketNo && state.settled.some((s) => s.ticketNo && String(s.ticketNo) === String(row.ticketNo))) {
        alreadyTrackedCount++;
        continue;
      }
      const existingIdx = open.findIndex((w) => {
        if (w.kind === "paper") return false;
        if (row.ticketNo && w.ticketNo) {
          return String(w.ticketNo) === String(row.ticketNo) && lower(w.sportsbook) === lower(row.sportsbook);
        }
        if (row.ticketNo && w.id === `TKT-${row.ticketNo}`) return true;
        return !row.ticketNo && !w.ticketNo && lower(w.sportsbook) === lower(row.sportsbook) && lower(w.player) === lower(row.player) && upper(w.market) === upper(row.market) && String(w.line || "") === String(row.line || "") && upper(w.pick) === upper(row.pick) && Number(w.odds) === Number(row.odds) && Number(w.stake) === Number(row.stake);
      });
      const existing = existingIdx === -1 ? void 0 : open[existingIdx];
      if (existing && existing.kind === "cash") {
        const matchedByTicketNo = Boolean(row.ticketNo && existing.ticketNo);
        const fixMarket = matchedByTicketNo && Boolean(row.market) && existing.market !== row.market;
        const fixPick = matchedByTicketNo && Boolean(row.pick) && existing.pick !== row.pick;
        const fixLine = matchedByTicketNo && existing.line !== row.line;
        const addGameId = !existing.gameId && Boolean(row.gameId);
        const addFair = (!existing.fairOdds || fixMarket) && row.fairOdds !== void 0;
        const addEdge = (!existing.edgePct || fixMarket) && row.edgePct !== void 0;
        const addMaxRank = existing.maxEdgeRank === void 0 && row.maxEdgeRank !== void 0;
        const addMaxTotal = existing.maxEdgeEventTotal === void 0 && row.maxEdgeEventTotal !== void 0;
        if (fixMarket || fixPick || fixLine || addGameId || addFair || addEdge || addMaxRank || addMaxTotal) {
          const nextRow = {
            ...existing,
            ...fixMarket ? { market: row.market } : {},
            ...fixPick ? { pick: row.pick } : {},
            ...fixLine ? { line: row.line } : {},
            ...addGameId ? { gameId: row.gameId } : {},
            ...addFair ? { fairOdds: row.fairOdds } : {},
            ...addEdge ? { edgePct: row.edgePct } : {},
            ...addMaxRank ? { maxEdgeRank: row.maxEdgeRank } : {},
            ...addMaxTotal ? { maxEdgeEventTotal: row.maxEdgeEventTotal } : {}
          };
          open[existingIdx] = nextRow;
          enriched.push(nextRow);
        }
        alreadyTrackedCount++;
      } else {
        added.push(row);
      }
    }
    return { state: { ...state, open: [...added, ...open] }, added, enriched, alreadyTrackedCount };
  }
  function applyGradeOutcomes(state, outcomes) {
    const byId = new Map(outcomes.map((o) => [o.wager.id, o]));
    const open = [];
    const newlySettled = [];
    for (const w of state.open) {
      const o = byId.get(w.id);
      if (!o) open.push(w);
      else if (o.status === "settled") newlySettled.push(o.wager);
      else open.push(o.wager);
    }
    return { ...state, open, settled: [...newlySettled, ...state.settled] };
  }
  function mergeSettledImport(state, rows) {
    const open = state.open.slice();
    const settled = state.settled.slice();
    const added = [];
    const updated = [];
    let updatedCount = 0;
    const samePick = (a, b) => lower(a.player) === lower(b.player) && upper(a.market) === upper(b.market) && String(a.line || "") === String(b.line || "") && upper(a.pick) === upper(b.pick);
    for (const incoming of rows) {
      let row = incoming;
      const ticketIdx = row.ticketNo ? open.findIndex((w) => w.kind === row.kind && w.ticketNo === row.ticketNo) : -1;
      const openIdx = ticketIdx !== -1 ? ticketIdx : open.findIndex((w) => w.kind === row.kind && samePick(w, row));
      const openW = openIdx === -1 ? void 0 : open.splice(openIdx, 1)[0];
      if (openW) {
        const mergedMaxRank = row.maxEdgeRank ?? openW.maxEdgeRank;
        const mergedMaxTotal = row.maxEdgeEventTotal ?? openW.maxEdgeEventTotal;
        row = {
          ...row,
          fairOdds: row.fairOdds || openW.fairOdds,
          edgePct: row.edgePct || openW.edgePct,
          gameId: openW.gameId || row.gameId,
          ...mergedMaxRank !== void 0 ? { maxEdgeRank: mergedMaxRank } : {},
          ...mergedMaxTotal !== void 0 ? { maxEdgeEventTotal: mergedMaxTotal } : {}
        };
      }
      const existingIdx = settled.findIndex(
        (s) => row.ticketNo && s.ticketNo ? row.ticketNo === s.ticketNo : samePick(s, row) && Number(s.odds) === Number(row.odds) && Number(s.stake) === Number(row.stake)
      );
      const existing = existingIdx === -1 ? void 0 : settled[existingIdx];
      if (existing) {
        const mergedExisting = { ...existing, ...row };
        settled[existingIdx] = mergedExisting;
        updated.push(mergedExisting);
        updatedCount++;
      } else {
        added.push(row);
      }
    }
    return { state: { ...state, open, settled: [...added, ...settled] }, added, updated, updatedCount };
  }
  var LEDGER_STORAGE_KEYS = {
    open: "vlBetslipOpenWagers",
    settled: "vlBetslipSettledWagers",
    snapshots: "vlBetslipMarketSnapshots"
  };
  var LEGACY_DUAL_WRITE_KEYS = {
    schemaVersion: "vlSchemaVersion",
    open: "loggedWagersQueue",
    settled: "settledWagersHistory"
  };
  var WagerLedger = class {
    #state = EMPTY_LEDGER;
    #dualWriteActive = false;
    #listeners = /* @__PURE__ */ new Set();
    #options;
    constructor(options) {
      this.#options = options;
      this.#dualWriteActive = options.dualWriteLegacyKeys === true;
    }
    get state() {
      return this.#state;
    }
    get dualWriteEnabled() {
      return this.#dualWriteActive;
    }
    subscribe(listener) {
      this.#listeners.add(listener);
      return () => this.#listeners.delete(listener);
    }
    async load() {
      const { storage, dualWriteLegacyKeys } = this.#options;
      const [open, settled, snapshots, schemaVer] = await Promise.all([
        storage.get(LEDGER_STORAGE_KEYS.open),
        storage.get(LEDGER_STORAGE_KEYS.settled),
        storage.get(LEDGER_STORAGE_KEYS.snapshots),
        storage.get(LEGACY_DUAL_WRITE_KEYS.schemaVersion)
      ]);
      this.#dualWriteActive = dualWriteLegacyKeys !== void 0 ? dualWriteLegacyKeys : schemaVer === 2;
      const decodeList = (v, grade) => Array.isArray(v) ? v.flatMap((r) => wagerFromLegacyRecord(r, grade) ?? []) : [];
      this.#state = {
        open: decodeList(open, "OPEN"),
        settled: decodeList(settled, "WIN"),
        snapshots: isRecord(snapshots) ? snapshots : {}
      };
      this.#emit();
      return this.#state;
    }
    addOpen(wagers) {
      return this.#commit(addOpenWagers(this.#state, wagers), wagers);
    }
    settleOpen(id, grade) {
      const next = settleOpenWager(this.#state, id, grade);
      return this.#commit(next, next.settled.filter((s) => s.id === id).slice(0, 1));
    }
    regradeSettled(id, grade) {
      const next = regradeSettledWager(this.#state, id, grade);
      return this.#commit(next, next.settled.filter((s) => s.id === id));
    }
    reopenSettled(id) {
      const next = reopenSettledWager(this.#state, id);
      return this.#commit(next, next.open.filter((w) => w.id === id).slice(0, 1));
    }
    updateOpen(id, patch) {
      const next = updateOpenWager(this.#state, id, patch);
      return this.#commit(next, next.open.filter((w) => w.id === id));
    }
    deleteOpen(id) {
      return this.#commit(deleteOpenWager(this.#state, id), []);
    }
    deleteSettled(id) {
      return this.#commit(deleteSettledWager(this.#state, id), []);
    }
    async mergeScrapedOpen(rows) {
      const { state, added, enriched, alreadyTrackedCount } = mergeScrapedOpenWagers(this.#state, rows);
      await this.#commit(state, [...added, ...enriched]);
      return { added, enriched, alreadyTrackedCount };
    }
    async applyGradeOutcomes(outcomes) {
      const hasChanges = outcomes.some((o) => o.status === "settled" || o.status === "live");
      if (!hasChanges) return;
      const settled = outcomes.filter((o) => o.status === "settled").map((o) => o.wager);
      await this.#commit(applyGradeOutcomes(this.#state, outcomes), settled);
    }
    async importSettled(rows) {
      const { state, added, updated, updatedCount } = mergeSettledImport(this.#state, rows);
      await this.#commit(state, []);
      const toSync = [...added, ...updated];
      if (toSync.length > 0) {
        void postToBridge(this.#options.bridge, this.#options.fetch, "/api/wagers/import", {
          wagers: toSync.map(wagerToBridgeRecord)
        });
      }
      return { added, updated, updatedCount };
    }
    /** Archives scanned lines locally, then flushes every unsynced snapshot (incl. offline backlog). */
    async archiveSnapshots(props, sportsbook) {
      const now = (this.#options.now ?? (() => /* @__PURE__ */ new Date()))();
      if (props.length > 0) {
        const snapshots = archiveMarketSnapshots(this.#state.snapshots, props, sportsbook, now);
        await this.#commit({ ...this.#state, snapshots }, []);
      }
      const syncedKeys = await syncUnsyncedSnapshotBatch(
        this.#state.snapshots,
        this.#options.bridge,
        this.#options.fetch
      );
      if (syncedKeys.length === 0) return;
      const synced = { ...this.#state.snapshots };
      for (const key of syncedKeys) {
        const current = synced[key];
        if (current) synced[key] = { ...current, synced: true };
      }
      await this.#commit({ ...this.#state, snapshots: synced }, []);
    }
    /**
     * Pulls settled grades & `resultStat` updates from the local bridge (`GET /api/wagers`, plus optional
     * `POST /api/analytics/sync`) so overnight auto-graded slates refresh local storage & Analytics immediately.
     */
    async reconcileFromBridge(bridgeUrlOrOpts) {
      const fetched = await fetchBridgeWagersPayload(bridgeUrlOrOpts, this.#options.bridge, this.#options.fetch);
      if (!fetched.ok) {
        return {
          synced: false,
          state: this.#state,
          newlySettledCount: 0,
          updatedSettledCount: 0,
          modelKelly: [],
          modelEv: [],
          modelLean: [],
          scannedAudit: null
        };
      }
      const reconciled = reconcileLedgerWithBridgePayload(this.#state, fetched.payload);
      if (reconciled.newlySettledCount > 0 || reconciled.updatedSettledCount > 0) {
        await this.#commit(reconciled.state, []);
      }
      const overrideUrl = typeof bridgeUrlOrOpts === "string" ? bridgeUrlOrOpts.trim() : bridgeUrlOrOpts?.bridgeUrl?.trim();
      const targetBridge = overrideUrl ? { enabled: true, baseUrl: overrideUrl } : this.#options.bridge;
      const unsynced = findUnsyncedLocalWagersForBridge(this.#state, fetched.payload);
      for (const openW of unsynced.missingOpen) {
        await postToBridge(targetBridge, this.#options.fetch, "/api/wagers/log", wagerToBridgeRecord(openW));
      }
      if (unsynced.missingSettled.length > 0) {
        await postToBridge(targetBridge, this.#options.fetch, "/api/wagers/import", {
          wagers: unsynced.missingSettled.map(wagerToBridgeRecord)
        });
      }
      if (Object.values(this.#state.snapshots).some((s) => Boolean(s) && !s.synced)) {
        const syncedKeys = await syncUnsyncedSnapshotBatch(
          this.#state.snapshots,
          targetBridge,
          this.#options.fetch
        );
        if (syncedKeys.length > 0) {
          const nextSnapshots = { ...this.#state.snapshots };
          for (const key of syncedKeys) {
            const cur = nextSnapshots[key];
            if (cur) nextSnapshots[key] = { ...cur, synced: true };
          }
          await this.#commit({ ...this.#state, snapshots: nextSnapshots }, []);
        }
      }
      return { synced: true, ...reconciled };
    }
    /** Alias for `reconcileFromBridge` for callers preferring pull terminology. */
    pullBridgeUpdates(bridgeUrlOrOpts) {
      return this.reconcileFromBridge(bridgeUrlOrOpts);
    }
    async #commit(next, logToBridge) {
      this.#state = next;
      const buildEntries = (st) => {
        const entries = {
          [LEDGER_STORAGE_KEYS.open]: st.open,
          [LEDGER_STORAGE_KEYS.settled]: st.settled,
          [LEDGER_STORAGE_KEYS.snapshots]: st.snapshots
        };
        if (this.#dualWriteActive) {
          entries[LEGACY_DUAL_WRITE_KEYS.open] = st.open.map(wagerToLegacyStorageRecord);
          entries[LEGACY_DUAL_WRITE_KEYS.settled] = st.settled.map(wagerToLegacyStorageRecord);
        }
        return entries;
      };
      try {
        await this.#options.storage.set(buildEntries(next));
      } catch {
        const prunedSnapshots = pruneSyncedSnapshotsForQuota(next.snapshots);
        const compactedState = { ...next, snapshots: prunedSnapshots };
        this.#state = compactedState;
        try {
          await this.#options.storage.set(buildEntries(compactedState));
        } catch {
        }
      }
      this.#emit();
      for (const w of logToBridge) {
        void postToBridge(this.#options.bridge, this.#options.fetch, "/api/wagers/log", wagerToBridgeRecord(w));
      }
    }
    #emit() {
      for (const l of this.#listeners) l(this.#state);
    }
  };

  // packages/betslip/src/tier-config.ts
  var BRIDGE_URL_OVERRIDE_STORAGE_KEY = "vlBridgeUrlOverride";
  var DISABLED_BRIDGE = { enabled: false, baseUrl: "" };
  var DEFAULT_DEV_TIER_CONFIG = {
    schemaVersion: 1,
    tier: "dev",
    app: "unknown",
    label: "[DEV]",
    monogram: "VD",
    bridgeUrl: null,
    publishVaultAllowed: false,
    baseVersion: "2.1.0",
    version: "2.1.0",
    versionName: "2.1.0-dev",
    gitSha: "0000000000000000000000000000000000000000",
    gitShaShort: "0000000"
  };
  function isRecord2(v) {
    return typeof v === "object" && v !== null && !Array.isArray(v);
  }
  function isTierName(v) {
    return v === "dev" || v === "staging" || v === "prod";
  }
  function normalizeBaseUrl(raw) {
    if (typeof raw !== "string") return null;
    const trimmed = raw.trim().replace(/\/+$/, "");
    return /^https?:\/\//i.test(trimmed) ? trimmed : null;
  }
  function parseTierRuntimeConfig(raw) {
    if (!isRecord2(raw)) return DEFAULT_DEV_TIER_CONFIG;
    const tier = isTierName(raw.tier) ? raw.tier : "dev";
    const gitSha = typeof raw.gitSha === "string" && raw.gitSha.trim().length > 0 ? raw.gitSha.trim() : DEFAULT_DEV_TIER_CONFIG.gitSha;
    const gitShaShort = typeof raw.gitShaShort === "string" && raw.gitShaShort.trim().length > 0 ? raw.gitShaShort.trim() : gitSha.slice(0, 7);
    return {
      schemaVersion: typeof raw.schemaVersion === "number" ? raw.schemaVersion : 1,
      tier,
      app: typeof raw.app === "string" && raw.app.trim() ? raw.app.trim() : DEFAULT_DEV_TIER_CONFIG.app,
      label: typeof raw.label === "string" ? raw.label : tier === "dev" ? "[DEV]" : "",
      monogram: typeof raw.monogram === "string" && raw.monogram.trim() ? raw.monogram.trim() : tier === "dev" ? "VD" : "VL",
      bridgeUrl: normalizeBaseUrl(raw.bridgeUrl),
      publishVaultAllowed: raw.publishVaultAllowed === true,
      baseVersion: typeof raw.baseVersion === "string" && raw.baseVersion.trim() ? raw.baseVersion.trim() : DEFAULT_DEV_TIER_CONFIG.baseVersion,
      version: typeof raw.version === "string" && raw.version.trim() ? raw.version.trim() : DEFAULT_DEV_TIER_CONFIG.version,
      versionName: typeof raw.versionName === "string" && raw.versionName.trim() ? raw.versionName.trim() : tier === "dev" ? "2.1.0-dev" : tier === "staging" ? "2.1.0-stg" : "2.1.0",
      gitSha,
      gitShaShort
    };
  }
  function resolveDefaultFetch() {
    if (typeof globalThis.fetch === "function") {
      return globalThis.fetch.bind(globalThis);
    }
    return void 0;
  }
  function candidateTierUrls(explicitUrl) {
    if (explicitUrl && explicitUrl.trim()) return [explicitUrl.trim()];
    const urls = ["./tier.json"];
    try {
      const chromeRuntime = globalThis.chrome?.runtime;
      if (typeof chromeRuntime?.getURL === "function") {
        const rootUrl = chromeRuntime.getURL("tier.json");
        if (rootUrl && !urls.includes(rootUrl)) urls.push(rootUrl);
      }
    } catch {
    }
    return urls;
  }
  async function loadTierRuntimeConfig(fetchOrOpts) {
    const opts = typeof fetchOrOpts === "function" ? { fetch: fetchOrOpts } : typeof fetchOrOpts === "string" ? { url: fetchOrOpts } : fetchOrOpts ?? {};
    const fetchImpl = opts.fetch ?? resolveDefaultFetch();
    if (!fetchImpl) return DEFAULT_DEV_TIER_CONFIG;
    for (const url of candidateTierUrls(opts.url)) {
      try {
        const resp = await fetchImpl(url, { cache: "no-store" });
        if (!resp.ok) continue;
        const json = await resp.json();
        return parseTierRuntimeConfig(json);
      } catch {
      }
    }
    return DEFAULT_DEV_TIER_CONFIG;
  }
  async function readBridgeUrlOverride(storage) {
    if (!storage) return null;
    try {
      const raw = await storage.get(BRIDGE_URL_OVERRIDE_STORAGE_KEY);
      return normalizeBaseUrl(raw);
    } catch {
      return null;
    }
  }
  function bridgeConfigFromTier(tierCfg, overrideUrl) {
    const overrideClean = normalizeBaseUrl(overrideUrl);
    if (overrideClean) {
      return { enabled: true, baseUrl: overrideClean };
    }
    const tierClean = normalizeBaseUrl(tierCfg?.bridgeUrl);
    if (tierClean) {
      return { enabled: true, baseUrl: tierClean };
    }
    return DISABLED_BRIDGE;
  }
  async function resolveTierAndBridge(opts = {}) {
    const [tier, overrideUrl] = await Promise.all([
      loadTierRuntimeConfig(opts),
      readBridgeUrlOverride(opts.storage)
    ]);
    return {
      tier,
      bridge: bridgeConfigFromTier(tier, overrideUrl)
    };
  }

  // packages/betslip/src/ai-sweat/providers.ts
  var SWEAT_PROVIDERS = {
    native_share: {
      id: "native_share",
      label: "📱 Share to App… (Android / iOS)",
      shortLabel: "Share Sheet",
      supportsUrlPrefill: false
    },
    gemini: {
      id: "gemini",
      label: "✦ Gemini (Google)",
      shortLabel: "Gemini",
      baseUrl: "https://gemini.google.com/app",
      supportsUrlPrefill: false
    },
    claude: {
      id: "claude",
      label: "✳ Claude (Anthropic)",
      shortLabel: "Claude",
      baseUrl: "https://claude.ai/new",
      supportsUrlPrefill: true,
      buildUrl: (prompt) => `https://claude.ai/new?q=${encodeURIComponent(prompt)}`
    },
    chatgpt: {
      id: "chatgpt",
      label: "◎ ChatGPT (OpenAI)",
      shortLabel: "ChatGPT",
      baseUrl: "https://chatgpt.com/?hints=search",
      supportsUrlPrefill: true,
      buildUrl: (prompt) => `https://chatgpt.com/?hints=search&q=${encodeURIComponent(prompt)}`
    },
    perplexity: {
      id: "perplexity",
      label: "◈ Perplexity",
      shortLabel: "Perplexity",
      baseUrl: "https://www.perplexity.ai/",
      supportsUrlPrefill: true,
      buildUrl: (prompt) => `https://www.perplexity.ai/search?q=${encodeURIComponent(prompt)}`
    },
    copy_only: {
      id: "copy_only",
      label: "📋 Copy Prompt Only",
      shortLabel: "Clipboard",
      supportsUrlPrefill: false
    }
  };
  function isSweatProviderId(value) {
    return typeof value === "string" && Object.prototype.hasOwnProperty.call(SWEAT_PROVIDERS, value);
  }

  // packages/betslip/src/ui/tracker-kpis.ts
  var TRACKER_UI_STORAGE_KEYS = {
    bankroll: "vlBetslipStartBankroll",
    unitStake: "vlBetslipUnitStake",
    betType: "vlBetslipBetTypeFilter",
    sweatProvider: "vlBetslipSweatProvider",
    hideStakes: "vlBetslipHideStakes",
    settledOpen: "vlBetslipSettledExpanded",
    liveSweatKey: "vlBetslipLiveSweatKey",
    liveSweatBaseUrl: "vlBetslipLiveSweatBaseUrl",
    dailySweatRetained: "vlBetslipDailySweatRetained"
  };

  // packages/betslip/src/live-sweat/evaluator.ts
  var GAME_CLOCK_PACE_SEGMENTS = 6;
  var PACE_SAFETY_MARGIN = 1 / GAME_CLOCK_PACE_SEGMENTS;

  // packages/betslip/src/live-sweat/view.ts
  var DEFAULT_SMART_SORT_INTERVAL_MS = 10 * 6e4;

  // packages/betslip/src/storage-migration.ts
  var CURRENT_SCHEMA_VERSION = 2;
  var MIGRATION_STORAGE_KEYS = {
    schemaVersion: "vlSchemaVersion",
    migrationReport: "vlMigrationReport",
    migrationBannerDismissed: "vlMigrationBannerDismissed"
  };
  var LEGACY_V1_STORAGE_KEYS = {
    openWagers: "loggedWagersQueue",
    settledWagers: "settledWagersHistory",
    marketSnapshots: "marketLinesArchive",
    trackerTypeFilter: "trackerTypeFilter",
    aiSweatProvider: "aiSweatProvider",
    aiSweatHideStakes: "aiSweatHideStakes",
    settledHistoryExpanded: "settledHistoryExpanded",
    userBankroll: "userBankroll",
    userDefaultStake: "userDefaultStake"
  };
  function isRecord3(v) {
    return typeof v === "object" && v !== null && !Array.isArray(v);
  }
  function wagerIdentityKeys(w) {
    const keys = [];
    if (w.id) keys.push(`id:${w.kind}:${w.id}`);
    if (w.ticketNo) keys.push(`tkt:${w.kind}:${String(w.ticketNo)}`);
    const sig = [
      w.kind,
      String(w.date || "").slice(0, 10),
      String(w.player || "").trim().toLowerCase(),
      String(w.market || "").trim().toUpperCase(),
      String(w.line || "").trim(),
      String(w.pick || "").trim().toUpperCase(),
      String(w.odds),
      String(w.stake)
    ].join("|");
    keys.push(`sig:${sig}`);
    return keys;
  }
  function settledPropKey(w) {
    return [
      w.kind,
      String(w.date || "").slice(0, 10),
      String(w.player || "").trim().toLowerCase(),
      String(w.market || "").trim().toUpperCase(),
      String(w.line || "").trim(),
      String(w.pick || "").trim().toUpperCase()
    ].join("|");
  }
  function normalizeLegacyBetTypeFilter(raw) {
    if (typeof raw !== "string") return null;
    const up = raw.trim().toUpperCase();
    if (up === "ALL" || up === "CASH" || up === "PAPER") return up;
    if (up === "LIVE") return "CASH";
    return null;
  }
  function sanitizeLegacySnapshots(raw) {
    if (!isRecord3(raw)) return {};
    const out = {};
    for (const [k, val] of Object.entries(raw)) {
      if (isRecord3(val) && typeof val.player === "string" && Number.isFinite(Number(val.closing_odds))) {
        out[k] = val;
      }
    }
    return out;
  }
  async function migrateLegacyStorageIfNeeded(storage, opts = {}) {
    const existingSchema = await storage.get(MIGRATION_STORAGE_KEYS.schemaVersion);
    if (typeof existingSchema === "number" && existingSchema >= CURRENT_SCHEMA_VERSION) {
      const prevReport = await storage.get(MIGRATION_STORAGE_KEYS.migrationReport);
      return {
        migrated: false,
        schemaVersion: existingSchema,
        report: isRecord3(prevReport) ? prevReport : null
      };
    }
    const fromVersion = typeof existingSchema === "number" ? existingSchema : 1;
    const nowIso = (opts.now ?? (() => /* @__PURE__ */ new Date()))().toISOString();
    const [
      rawLegacyOpen,
      rawLegacySettled,
      rawLegacySnapshots,
      rawLegacyTypeFilter,
      rawLegacySweatProvider,
      rawLegacyHideStakes,
      rawLegacySettledExpanded,
      rawLegacyBankroll,
      rawLegacyDefaultStake,
      rawV2Open,
      rawV2Settled,
      rawV2Snapshots,
      rawV2BetType,
      rawV2SweatProvider,
      rawV2HideStakes,
      rawV2SettledExpanded,
      rawV2Bankroll,
      rawV2UnitStake
    ] = await Promise.all([
      storage.get(LEGACY_V1_STORAGE_KEYS.openWagers),
      storage.get(LEGACY_V1_STORAGE_KEYS.settledWagers),
      storage.get(LEGACY_V1_STORAGE_KEYS.marketSnapshots),
      storage.get(LEGACY_V1_STORAGE_KEYS.trackerTypeFilter),
      storage.get(LEGACY_V1_STORAGE_KEYS.aiSweatProvider),
      storage.get(LEGACY_V1_STORAGE_KEYS.aiSweatHideStakes),
      storage.get(LEGACY_V1_STORAGE_KEYS.settledHistoryExpanded),
      storage.get(LEGACY_V1_STORAGE_KEYS.userBankroll),
      storage.get(LEGACY_V1_STORAGE_KEYS.userDefaultStake),
      storage.get(LEDGER_STORAGE_KEYS.open),
      storage.get(LEDGER_STORAGE_KEYS.settled),
      storage.get(LEDGER_STORAGE_KEYS.snapshots),
      storage.get(TRACKER_UI_STORAGE_KEYS.betType),
      storage.get(TRACKER_UI_STORAGE_KEYS.sweatProvider),
      storage.get(TRACKER_UI_STORAGE_KEYS.hideStakes),
      storage.get(TRACKER_UI_STORAGE_KEYS.settledOpen),
      storage.get(TRACKER_UI_STORAGE_KEYS.bankroll),
      storage.get(TRACKER_UI_STORAGE_KEYS.unitStake)
    ]);
    const hadLegacyData = rawLegacyOpen !== void 0 || rawLegacySettled !== void 0 || rawLegacySnapshots !== void 0 || rawLegacyTypeFilter !== void 0 || rawLegacySweatProvider !== void 0 || rawLegacyHideStakes !== void 0 || rawLegacySettledExpanded !== void 0 || rawLegacyBankroll !== void 0 || rawLegacyDefaultStake !== void 0;
    const decodeOpen = (list) => Array.isArray(list) ? list.flatMap((r) => wagerFromLegacyRecord(r, "OPEN") ?? []) : [];
    const decodeSettled = (list) => Array.isArray(list) ? list.flatMap((r) => wagerFromLegacyRecord(r, "WIN") ?? []) : [];
    const v2Open = decodeOpen(rawV2Open);
    const v2Settled = decodeSettled(rawV2Settled);
    const legacyOpen = decodeOpen(rawLegacyOpen);
    const legacySettled = decodeSettled(rawLegacySettled);
    const seenSettledIds = /* @__PURE__ */ new Set();
    const settledPropKeys = /* @__PURE__ */ new Set();
    const mergedSettled = [];
    for (const w of v2Settled) {
      for (const k of wagerIdentityKeys(w)) seenSettledIds.add(k);
      settledPropKeys.add(settledPropKey(w));
      mergedSettled.push(w);
    }
    let migratedSettledCount = 0;
    for (const w of legacySettled) {
      const keys = wagerIdentityKeys(w);
      if (keys.some((k) => seenSettledIds.has(k))) continue;
      for (const k of keys) seenSettledIds.add(k);
      settledPropKeys.add(settledPropKey(w));
      mergedSettled.push(w);
      migratedSettledCount++;
    }
    const seenOpenIds = /* @__PURE__ */ new Set();
    const mergedOpen = [];
    for (const w of v2Open) {
      for (const k of wagerIdentityKeys(w)) seenOpenIds.add(k);
      mergedOpen.push(w);
    }
    let migratedOpenCount = 0;
    for (const w of legacyOpen) {
      const keys = wagerIdentityKeys(w);
      if (keys.some((k) => seenOpenIds.has(k) || seenSettledIds.has(k))) continue;
      if (settledPropKeys.has(settledPropKey(w))) continue;
      for (const k of keys) seenOpenIds.add(k);
      mergedOpen.push(w);
      migratedOpenCount++;
    }
    const legacySnapshots = sanitizeLegacySnapshots(rawLegacySnapshots);
    const v2Snapshots = sanitizeLegacySnapshots(rawV2Snapshots);
    let migratedSnapshotCount = 0;
    for (const k of Object.keys(legacySnapshots)) {
      if (!(k in v2Snapshots)) migratedSnapshotCount++;
    }
    const mergedSnapshots = {
      ...legacySnapshots,
      ...v2Snapshots
    };
    const writes = {};
    if (rawV2Open !== void 0 || migratedOpenCount > 0 || Array.isArray(rawLegacyOpen)) {
      writes[LEDGER_STORAGE_KEYS.open] = mergedOpen;
    }
    if (rawV2Settled !== void 0 || migratedSettledCount > 0 || Array.isArray(rawLegacySettled)) {
      writes[LEDGER_STORAGE_KEYS.settled] = mergedSettled;
    }
    if (rawV2Snapshots !== void 0 || migratedSnapshotCount > 0 || isRecord3(rawLegacySnapshots)) {
      writes[LEDGER_STORAGE_KEYS.snapshots] = mergedSnapshots;
    }
    const migratedSettings = [];
    if (rawV2BetType === void 0) {
      const mappedFilter = normalizeLegacyBetTypeFilter(rawLegacyTypeFilter);
      if (mappedFilter !== null) {
        writes[TRACKER_UI_STORAGE_KEYS.betType] = mappedFilter;
        migratedSettings.push(LEGACY_V1_STORAGE_KEYS.trackerTypeFilter);
      }
    }
    if (rawV2SweatProvider === void 0 && isSweatProviderId(rawLegacySweatProvider)) {
      writes[TRACKER_UI_STORAGE_KEYS.sweatProvider] = rawLegacySweatProvider;
      migratedSettings.push(LEGACY_V1_STORAGE_KEYS.aiSweatProvider);
    }
    if (rawV2HideStakes === void 0 && typeof rawLegacyHideStakes === "boolean") {
      writes[TRACKER_UI_STORAGE_KEYS.hideStakes] = rawLegacyHideStakes;
      migratedSettings.push(LEGACY_V1_STORAGE_KEYS.aiSweatHideStakes);
    }
    if (rawV2SettledExpanded === void 0 && typeof rawLegacySettledExpanded === "boolean") {
      writes[TRACKER_UI_STORAGE_KEYS.settledOpen] = rawLegacySettledExpanded;
      migratedSettings.push(LEGACY_V1_STORAGE_KEYS.settledHistoryExpanded);
    }
    if (rawV2Bankroll === void 0 && rawLegacyBankroll !== void 0) {
      const bk = Number(rawLegacyBankroll);
      if (Number.isFinite(bk) && bk > 0) {
        writes[TRACKER_UI_STORAGE_KEYS.bankroll] = bk;
        migratedSettings.push(LEGACY_V1_STORAGE_KEYS.userBankroll);
      }
    }
    if (rawV2UnitStake === void 0 && rawLegacyDefaultStake !== void 0) {
      const st = Number(rawLegacyDefaultStake);
      if (Number.isFinite(st) && st > 0) {
        writes[TRACKER_UI_STORAGE_KEYS.unitStake] = st;
        migratedSettings.push(LEGACY_V1_STORAGE_KEYS.userDefaultStake);
      }
    }
    const report = {
      fromVersion,
      toVersion: CURRENT_SCHEMA_VERSION,
      migratedAt: nowIso,
      hadLegacyData,
      migratedOpenCount,
      migratedSettledCount,
      migratedSnapshotCount,
      migratedSettings,
      totalOpenAfter: mergedOpen.length,
      totalSettledAfter: mergedSettled.length
    };
    writes[MIGRATION_STORAGE_KEYS.schemaVersion] = CURRENT_SCHEMA_VERSION;
    writes[MIGRATION_STORAGE_KEYS.migrationReport] = report;
    try {
      await storage.set(writes);
    } catch {
      if (LEDGER_STORAGE_KEYS.snapshots in writes) {
        writes[LEDGER_STORAGE_KEYS.snapshots] = pruneSyncedSnapshotsForQuota(mergedSnapshots);
      }
      await storage.set(writes);
    }
    return {
      migrated: true,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      report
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

  // apps/nhl-extension/src/brand.config.ts
  var NHL_EDGE_BRAND = defineBrand({
    id: "nhl-edge",
    productName: "VectorLine NHL Edge",
    sportLabel: "NHL",
    monogram: "VL",
    palette: {
      primary: "#2E8B57",
      accent: "#D97706",
      background: "#1A1C1E",
      surface: "#232527",
      text: "#F8F9FA",
      positive: "#2E8B57",
      negative: "#D64545"
    },
    store: {
      shortName: "NHL Edge",
      description: "NHL player-prop scanner and portfolio sizing terminal: compares live sportsbook lines with VectorLine fair probabilities."
    }
  });
  function resolveNhlBrandForTier(tierCfg) {
    if (!tierCfg) return NHL_EDGE_BRAND;
    const label = typeof tierCfg.label === "string" ? tierCfg.label.trim() : "";
    const monogram = typeof tierCfg.monogram === "string" && [...tierCfg.monogram.trim()].length >= 1 && [...tierCfg.monogram.trim()].length <= 3 ? tierCfg.monogram.trim() : NHL_EDGE_BRAND.monogram;
    const isDev = tierCfg.tier === "dev";
    const productName = label ? `${label} ${NHL_EDGE_BRAND.productName}` : NHL_EDGE_BRAND.productName;
    const shortName = isDev ? "NHL Edge DEV" : NHL_EDGE_BRAND.store.shortName;
    if (!isDev && monogram === NHL_EDGE_BRAND.monogram && productName === NHL_EDGE_BRAND.productName) {
      return NHL_EDGE_BRAND;
    }
    return defineBrand({
      ...NHL_EDGE_BRAND,
      productName,
      monogram,
      palette: {
        ...NHL_EDGE_BRAND.palette,
        ...isDev ? { primary: "#D97706", accent: "#F59E0B" } : {}
      },
      store: {
        ...NHL_EDGE_BRAND.store,
        shortName
      }
    });
  }

  // apps/nhl-extension/src/dom.ts
  function h2(doc, tag, props, ...children) {
    const node = doc.createElement(tag);
    if (props) {
      if (props.className) node.className = props.className;
      if (props.id) node.id = props.id;
      if (props.title) node.title = props.title;
      if (props.hidden !== void 0) node.hidden = props.hidden;
      if (props.style) {
        for (const [k, v] of Object.entries(props.style)) {
          if (typeof v === "string") node.style.setProperty(k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`), v);
        }
      }
      if (props.attrs) {
        for (const [k, v] of Object.entries(props.attrs)) node.setAttribute(k, v);
      }
    }
    appendChildren(doc, node, children);
    return node;
  }
  function appendChildren(doc, parent, children) {
    for (const child of children) {
      if (child === null || child === void 0 || child === false) continue;
      if (typeof child === "string" || typeof child === "number") {
        parent.appendChild(doc.createTextNode(String(child)));
      } else {
        parent.appendChild(child);
      }
    }
  }
  function replaceContent(doc, parent, ...children) {
    const frag = doc.createDocumentFragment();
    appendChildren(doc, frag, children);
    parent.replaceChildren(frag);
  }
  var SVG_NS = "http://www.w3.org/2000/svg";
  function svgEl(doc, tag, attrs, ...children) {
    const node = doc.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        node.setAttribute(k, String(v));
      }
    }
    appendChildren(doc, node, children);
    return node;
  }

  // apps/nhl-extension/src/analytics/desk-format.ts
  var NHL_FIRING_OPTIONS = {
    teamIcon: "🏒",
    teamHeadlineSuffix: "Skaters",
    teamSubtitle: "Team skater group beating market implied odds"
  };
  function createMoneyFormatter(getIsUnitMode, getActivePortfolioAvgStake) {
    return (val, signed = false, baseAvgOverride = null) => {
      const raw = Number(val) || 0;
      if (getIsUnitMode()) {
        const activeAvg = getActivePortfolioAvgStake();
        const denom = baseAvgOverride && baseAvgOverride > 0 ? baseAvgOverride : activeAvg > 0 ? activeAvg : 10;
        const u = raw / denom;
        const absU = Math.abs(u).toFixed(2);
        if (!signed) return `${absU}u`;
        const sign2 = u > 4e-3 ? "+" : u < -4e-3 ? "-" : "";
        return `${sign2}${absU}u`;
      }
      const absStr = Math.abs(raw).toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      });
      if (!signed) return `$${absStr}`;
      const sign = raw > 0 ? "+" : raw < 0 ? "-" : "";
      return `${sign}$${absStr}`;
    };
  }
  function fmtPct(val, signed = false) {
    if (val === null || val === void 0 || !Number.isFinite(Number(val))) return "—";
    const v = Number(val);
    if (!signed) return `${v.toFixed(2)}%`;
    return `${v > 0 ? "+" : ""}${v.toFixed(2)}%`;
  }
  function fmtOdds(odds) {
    const n = Math.round(Number(odds) || 0);
    if (!n) return "—";
    return n > 0 ? `+${n}` : `${n}`;
  }
  function valClass(v) {
    const n = Number(v) || 0;
    if (n > 5e-3) return "val-pos";
    if (n < -5e-3) return "val-neg";
    return "";
  }
  function cellHeatClass(c, mode) {
    if (!c || c.settled_count === 0) return "empty-cell";
    if (mode === "calibration") {
      if (c.win_vs_breakeven_pct >= 5) return "pos-strong";
      if (c.win_vs_breakeven_pct > 0) return "pos-mild";
      if (c.win_vs_breakeven_pct <= -6) return "neg-strong";
      return "neg-mild";
    }
    const metric = c.flat_1u_roi_pct;
    if (metric >= 12) return "pos-strong";
    if (metric > 0) return "pos-mild";
    if (metric <= -12) return "neg-strong";
    if (metric < 0) return "neg-mild";
    return "";
  }
  function populateSelect(doc, selectEl, defaultLabel, items) {
    if (!selectEl) return;
    const prev = selectEl.value || "ALL";
    replaceContent(
      doc,
      selectEl,
      h2(doc, "option", { attrs: { value: "ALL" } }, defaultLabel),
      ...items.map((item) => h2(doc, "option", { attrs: { value: item } }, item))
    );
    if (items.includes(prev)) selectEl.value = prev;
  }
  function syncPillGroup(doc, groupSelector, dataAttr, activeValue) {
    doc.querySelectorAll(`${groupSelector} [${dataAttr}]`).forEach((b) => {
      b.setAttribute("aria-pressed", b.getAttribute(dataAttr) === activeValue ? "true" : "false");
    });
  }
  function wirePillGroup(doc, groupSelector, dataAttr, fallbackValue, onSelect, initialActiveValue) {
    doc.querySelectorAll(`${groupSelector} [${dataAttr}]`).forEach((btn) => {
      if (initialActiveValue !== void 0) {
        btn.setAttribute("aria-pressed", btn.getAttribute(dataAttr) === initialActiveValue ? "true" : "false");
      }
      btn.addEventListener("click", () => {
        const val = btn.getAttribute(dataAttr) || fallbackValue;
        syncPillGroup(doc, groupSelector, dataAttr, val);
        onSelect(val);
      });
    });
  }
  function renderTrendsStrip(doc, trends, stripId, badgeId, useDollarNet, fmtMoney) {
    const strip = doc.getElementById(stripId);
    const badge = doc.getElementById(badgeId);
    if (badge) {
      badge.textContent = trends.slate_streak_label || "";
      badge.classList.toggle("is-hot", Boolean(trends.is_heating_up));
      if (trends.slate_streak_label) {
        badge.setAttribute("data-desk-tip", "Consecutive winning or losing slates.");
      } else {
        badge.removeAttribute("data-desk-tip");
      }
    }
    if (!strip) return;
    if (trends.windows.length === 0) {
      replaceContent(doc, strip, h2(doc, "div", { className: "panel-note" }, "No settled slates in current filter."));
      return;
    }
    const chips = trends.windows.map((w) => {
      const primaryRoi = useDollarNet ? w.roi_pct : w.flat_1u_roi_pct;
      const primaryNet = useDollarNet ? fmtMoney(w.net_profit, true) : `${w.flat_1u_net >= 0 ? "+" : ""}${w.flat_1u_net.toFixed(2)}u`;
      const isL3Hot = w.id === "l3" && trends.is_heating_up;
      const slateTag = w.slate_count ? `${w.winning_slates}/${w.slate_count} slates won` : `${w.settled_count} graded`;
      return h2(
        doc,
        "div",
        { className: `trend-chip ${isL3Hot ? "is-highlight" : ""}` },
        h2(doc, "div", { className: "trend-chip-top" }, h2(doc, "span", null, w.label), h2(doc, "span", null, slateTag)),
        h2(
          doc,
          "div",
          { className: `trend-chip-main ${valClass(primaryRoi)}` },
          fmtPct(primaryRoi, true),
          h2(
            doc,
            "span",
            { style: { fontSize: "0.8rem", fontWeight: "600", color: "var(--text-primary)", marginInlineStart: "0.3rem" } },
            `(${primaryNet})`
          )
        ),
        h2(
          doc,
          "div",
          { className: "trend-chip-sub" },
          "Record ",
          h2(doc, "strong", null, w.record),
          ` (${w.win_rate_pct.toFixed(1)}% vs ${w.breakeven_pct.toFixed(1)}% BE)`
        )
      );
    });
    replaceContent(doc, strip, ...chips);
  }
  function renderSignalCardsList(doc, signals, mountId, sourceForJump, onJumpToCrossTab, isCold = false) {
    const mount = doc.getElementById(mountId);
    if (!mount) return;
    if (signals.length === 0) {
      replaceContent(
        doc,
        mount,
        h2(doc, "div", { className: "panel-note", style: { padding: "0.5rem 0" } }, "No qualifying pockets in current sample yet.")
      );
      return;
    }
    const cards = signals.map((sig) => {
      const beatSign = sig.beat_market_pct >= 0 ? "+" : "";
      const jumpBtn = h2(
        doc,
        "button",
        { className: "signal-inspect-btn", attrs: { type: "button" } },
        "Inspect in Cross-Tab →"
      );
      jumpBtn.addEventListener("click", () => onJumpToCrossTab(sourceForJump, sig.filter_patch));
      return h2(
        doc,
        "article",
        { className: `signal-card ${isCold ? "is-cold" : ""}` },
        h2(
          doc,
          "div",
          { className: "signal-card-top" },
          h2(doc, "span", { className: "signal-cat-tag" }, `${sig.icon || "🔥"} ${sig.category}`),
          h2(
            doc,
            "span",
            {
              className: "signal-l5-pill",
              attrs: {
                "data-desk-tip": "Last 5 graded picks in pocket.",
                "data-desk-tip-align": "end"
              }
            },
            `Last 5: ${sig.last5_str}`
          )
        ),
        h2(doc, "div", { className: "signal-headline" }, sig.headline),
        h2(
          doc,
          "div",
          { className: "signal-metrics-row" },
          h2(
            doc,
            "span",
            null,
            h2(doc, "strong", null, sig.record),
            ` (${sig.win_rate_pct.toFixed(1)}% • ${beatSign}${sig.beat_market_pct.toFixed(1)}% vs BE)`
          ),
          h2(doc, "strong", { className: valClass(sig.flat_1u_roi_pct) }, `${fmtPct(sig.flat_1u_roi_pct, true)} 1u ROI`)
        ),
        jumpBtn
      );
    });
    replaceContent(doc, mount, ...cards);
  }
  function render1DBreakdownTable(doc, wagers, dim, mountId) {
    const mount = doc.getElementById(mountId);
    if (!mount) return;
    const bd = buildBreakdown(wagers, dim, null, 1.5);
    if (bd.rows.length === 0) {
      replaceContent(
        doc,
        mount,
        h2(doc, "div", { style: { padding: "1rem", color: "var(--text-muted)" } }, "No selections match this filter.")
      );
      return;
    }
    const buildRow = (r, isTotal) => {
      const label = isTotal ? "ALL TOTAL" : formatAnalyticsKeyLabel(dim, r.key);
      const list = isTotal ? wagers : r.wagers;
      const countSource = r.settled_count > 0 ? list.filter((w) => w.grade === "WIN" || w.grade === "LOSS") : list;
      const oversCnt = countSource.filter((w) => w.selection === "Over").length;
      const undersCnt = countSource.filter((w) => w.selection === "Under").length;
      return h2(
        doc,
        "tr",
        null,
        h2(doc, "th", { attrs: { scope: "row" } }, label),
        h2(
          doc,
          "td",
          { className: "num-cell" },
          `${r.settled_count} `,
          h2(doc, "span", { style: { color: "var(--text-muted)" } }, `(${r.open_count})`)
        ),
        h2(doc, "td", { className: "center-cell" }, `${oversCnt} O / ${undersCnt} U`),
        h2(doc, "td", { className: "center-cell" }, h2(doc, "strong", null, r.record)),
        h2(
          doc,
          "td",
          { className: "num-cell" },
          `${r.win_rate_pct.toFixed(1)}% `,
          h2(doc, "span", { style: { color: "var(--text-muted)" } }, `(${r.breakeven_win_rate_pct.toFixed(1)}%)`)
        ),
        h2(doc, "td", { className: "num-cell" }, fmtOdds(r.avg_odds)),
        h2(doc, "td", { className: "num-cell" }, fmtPct(r.avg_edge_pct)),
        h2(
          doc,
          "td",
          { className: `num-cell ${valClass(r.flat_1u_net_units)}`, style: { fontWeight: "700" } },
          `${r.flat_1u_net_units >= 0 ? "+" : ""}${r.flat_1u_net_units.toFixed(2)}u`
        ),
        h2(
          doc,
          "td",
          { className: `num-cell ${valClass(r.flat_1u_roi_pct)}`, style: { fontWeight: "700" } },
          fmtPct(r.flat_1u_roi_pct, true)
        )
      );
    };
    const dimLabel = formatAnalyticsDimensionLabel(dim, bd.dimension_label);
    const table = h2(
      doc,
      "table",
      { className: "data-table", attrs: { "aria-label": `${dimLabel} breakdown` } },
      h2(
        doc,
        "thead",
        null,
        h2(
          doc,
          "tr",
          null,
          h2(doc, "th", { attrs: { scope: "col" } }, dimLabel),
          h2(doc, "th", { attrs: { scope: "col" } }, "Graded (Open)"),
          h2(doc, "th", { attrs: { scope: "col" }, style: { textAlign: "center" } }, "OVER / UNDER"),
          h2(doc, "th", { attrs: { scope: "col" }, style: { textAlign: "center" } }, "W-L"),
          h2(doc, "th", { attrs: { scope: "col" } }, "Hit % (BE %)"),
          h2(doc, "th", { attrs: { scope: "col" } }, "Avg Odds"),
          h2(doc, "th", { attrs: { scope: "col" } }, "Avg Edge %"),
          h2(doc, "th", { attrs: { scope: "col" } }, "1u Net"),
          h2(doc, "th", { attrs: { scope: "col" } }, "1u Flat ROI")
        )
      ),
      h2(doc, "tbody", null, ...bd.rows.map((r) => buildRow(r, false))),
      h2(doc, "tfoot", null, buildRow(bd.totals, true))
    );
    replaceContent(doc, mount, table);
  }

  // apps/nhl-extension/src/analytics/desk-vault.ts
  var VAULT_PASS_STORAGE_KEY = "vl_analytics_vault_pass";
  function base64ToBytes(b64) {
    const bin = atob(b64);
    const buf = new ArrayBuffer(bin.length);
    const out = new Uint8Array(buf);
    for (let i = 0; i < bin.length; i++) {
      out[i] = bin.charCodeAt(i);
    }
    return out;
  }
  async function decryptEncryptedVaultEnvelope(envelope, passphrase, subtle = globalThis.crypto.subtle) {
    const enc = new TextEncoder();
    const keyMaterial = await subtle.importKey(
      "raw",
      enc.encode(String(passphrase || "")),
      "PBKDF2",
      false,
      ["deriveKey"]
    );
    const aesKey = await subtle.deriveKey(
      {
        name: "PBKDF2",
        salt: base64ToBytes(envelope.salt),
        iterations: Number(envelope.iter) || 6e5,
        hash: "SHA-256"
      },
      keyMaterial,
      { name: "AES-GCM", length: 256 },
      false,
      ["decrypt"]
    );
    const plainBuf = await subtle.decrypt(
      { name: "AES-GCM", iv: base64ToBytes(envelope.iv) },
      aesKey,
      base64ToBytes(envelope.ct)
    );
    let jsonText;
    if (envelope.comp === "gzip" && typeof DecompressionStream === "function") {
      const ds = new DecompressionStream("gzip");
      const writer = ds.writable.getWriter();
      await writer.write(new Uint8Array(plainBuf));
      await writer.close();
      jsonText = await new Response(ds.readable).text();
    } else {
      jsonText = new TextDecoder().decode(plainBuf);
    }
    return JSON.parse(jsonText);
  }
  function extractSnapshotRows(payload) {
    if (Array.isArray(payload)) {
      return {
        ledgerRows: payload,
        modelKelly: [],
        modelEv: [],
        modelLean: [],
        hasModelKelly: false,
        hasModelEv: false,
        hasModelLean: false
      };
    }
    if (payload && typeof payload === "object") {
      const obj = payload;
      const hasModelKelly = Array.isArray(obj.model_kelly);
      const hasModelEv = Array.isArray(obj.model_ev);
      const hasModelLean = Array.isArray(obj.model_lean);
      return {
        ledgerRows: [
          ...Array.isArray(obj.wagers) ? obj.wagers : [],
          ...Array.isArray(obj.settled_history) ? obj.settled_history : [],
          ...Array.isArray(obj.open_wagers) ? obj.open_wagers : []
        ],
        modelKelly: hasModelKelly ? obj.model_kelly : [],
        modelEv: hasModelEv ? obj.model_ev : [],
        modelLean: hasModelLean ? obj.model_lean : [],
        hasModelKelly,
        hasModelEv,
        hasModelLean
      };
    }
    return {
      ledgerRows: [],
      modelKelly: [],
      modelEv: [],
      modelLean: [],
      hasModelKelly: false,
      hasModelEv: false,
      hasModelLean: false
    };
  }
  function parseUploadedAnalyticsText(fileName, text) {
    if (fileName.toLowerCase().endsWith(".json")) {
      return extractSnapshotRows(JSON.parse(text));
    }
    return {
      ledgerRows: parseCsvText(text),
      modelKelly: [],
      modelEv: [],
      modelLean: [],
      hasModelKelly: false,
      hasModelEv: false,
      hasModelLean: false
    };
  }
  function setVaultLockedUI(doc, locked, metaText = "", showLockButton = false) {
    const lockScreen = doc.getElementById("vault-lock-screen");
    const mainShell = doc.getElementById("analytics-main-shell");
    const lockBtn = doc.getElementById("btn-lock-vault");
    const metaEl = doc.getElementById("vault-updated-meta");
    if (lockScreen) lockScreen.hidden = !locked;
    if (mainShell) mainShell.hidden = locked;
    if (lockBtn) lockBtn.hidden = locked || !showLockButton;
    if (metaEl && metaText) metaEl.textContent = metaText;
  }
  async function mountEncryptedVaultUnlockFlow(options) {
    const { doc, envelope, updatedTag, onUnlocked, onLock } = options;
    const win = doc.defaultView;
    const form = doc.getElementById("vault-unlock-form");
    const passInput = doc.getElementById("vault-passphrase-input");
    const rememberBox = doc.getElementById("vault-remember-device");
    const errEl = doc.getElementById("vault-error-msg");
    const submitBtn = doc.getElementById("btn-vault-unlock");
    const lockBtn = doc.getElementById("btn-lock-vault");
    lockBtn?.addEventListener("click", () => {
      try {
        win?.localStorage?.removeItem(VAULT_PASS_STORAGE_KEY);
        win?.sessionStorage?.removeItem(VAULT_PASS_STORAGE_KEY);
      } catch {
      }
      onLock();
      if (passInput) passInput.value = "";
      if (errEl) errEl.hidden = true;
      setVaultLockedUI(doc, true, `AES-256-GCM Encrypted • ${updatedTag}`, false);
      passInput?.focus();
    });
    form?.addEventListener("submit", (ev) => {
      ev.preventDefault();
      void (async () => {
        const pass = passInput?.value ?? "";
        if (errEl) errEl.hidden = true;
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = "⏳ Decrypting Vault…";
        }
        try {
          const unlocked = await decryptEncryptedVaultEnvelope(envelope, pass);
          try {
            if (rememberBox?.checked) {
              win?.localStorage?.setItem(VAULT_PASS_STORAGE_KEY, pass);
            } else {
              win?.sessionStorage?.setItem(VAULT_PASS_STORAGE_KEY, pass);
            }
          } catch {
          }
          await onUnlocked(unlocked);
        } catch {
          if (errEl) {
            errEl.textContent = "Incorrect passphrase or corrupted ciphertext. Please try again.";
            errEl.hidden = false;
          }
        } finally {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = "🔓 Unlock Analytics Dashboard";
          }
        }
      })();
    });
    let savedPass = "";
    try {
      savedPass = win?.sessionStorage?.getItem(VAULT_PASS_STORAGE_KEY) || win?.localStorage?.getItem(VAULT_PASS_STORAGE_KEY) || "";
    } catch {
      savedPass = "";
    }
    if (savedPass) {
      try {
        const unlocked = await decryptEncryptedVaultEnvelope(envelope, savedPass);
        return await onUnlocked(unlocked);
      } catch {
        try {
          win?.localStorage?.removeItem(VAULT_PASS_STORAGE_KEY);
          win?.sessionStorage?.removeItem(VAULT_PASS_STORAGE_KEY);
        } catch {
        }
      }
    }
    setVaultLockedUI(doc, true, `AES-256-GCM Encrypted • ${updatedTag}`, false);
    passInput?.focus();
    return null;
  }
  function wireDeskImportExportControls(opts) {
    const { doc, getActiveTab, getPools, onImportedBundle } = opts;
    const fileInput = doc.getElementById("input-import-file");
    fileInput?.addEventListener("change", () => {
      void (async () => {
        const file = fileInput.files?.[0];
        if (!file) return;
        const text = await file.text();
        const bundle = parseUploadedAnalyticsText(file.name, text);
        onImportedBundle(file.name, bundle);
      })();
    });
    doc.getElementById("btn-export-analytics-json")?.addEventListener("click", () => {
      const pools = getPools();
      const payload = {
        exported_at: (/* @__PURE__ */ new Date()).toISOString(),
        active_tab: getActiveTab(),
        model_ev_trends: computeRollingTrends(pools.modelEv),
        cash_trends: computeRollingTrends(pools.cash),
        whats_firing: computeCohortMomentum(pools.modelEv, NHL_FIRING_OPTIONS)
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = doc.createElement("a");
      a.href = url;
      a.download = "vectorline_analytics.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1e3);
    });
  }

  // apps/nhl-extension/src/analytics/views/crosstab-view.ts
  function openDrilldownModal(doc, title, cell) {
    const dlg = doc.getElementById("cell-drilldown-dialog");
    const tEl = doc.getElementById("drilldown-title");
    const subEl = doc.getElementById("drilldown-subtitle");
    const bodyEl = doc.getElementById("drilldown-body");
    if (!dlg || !bodyEl) return;
    if (tEl) tEl.textContent = title;
    if (subEl) {
      subEl.textContent = `Graded: ${cell.settled_count} (${cell.open_count} Open) • Record: ${cell.record} (${cell.win_rate_pct.toFixed(1)}%) • 1u Flat ROI: ${fmtPct(cell.flat_1u_roi_pct, true)} • Dollar ROI: ${fmtPct(cell.roi_pct, true)}`;
    }
    const sortedWagers = cell.wagers.slice().sort((a, b) => String(b.event_date || "").localeCompare(String(a.event_date || "")) || b.stake - a.stake);
    const table = h2(
      doc,
      "div",
      { className: "table-scroll-wrap" },
      h2(
        doc,
        "table",
        { className: "data-table", attrs: { "aria-label": title } },
        h2(
          doc,
          "thead",
          null,
          h2(
            doc,
            "tr",
            null,
            h2(doc, "th", { attrs: { scope: "col" } }, "Date & Player"),
            h2(doc, "th", { attrs: { scope: "col" }, style: { textAlign: "center" } }, "Source"),
            h2(doc, "th", { attrs: { scope: "col" }, style: { textAlign: "left" } }, "Market • Pick • Line"),
            h2(doc, "th", { attrs: { scope: "col" } }, "Odds"),
            h2(doc, "th", { attrs: { scope: "col" } }, "Edge %"),
            h2(doc, "th", { attrs: { scope: "col" }, style: { textAlign: "center" } }, "Grade"),
            h2(doc, "th", { attrs: { scope: "col" } }, "1u Return")
          )
        ),
        h2(
          doc,
          "tbody",
          null,
          ...sortedWagers.map((w) => {
            const propParts = formatPropParts(w.market, w.selection, w.line);
            return h2(
              doc,
              "tr",
              null,
              h2(doc, "th", { attrs: { scope: "row" } }, `${w.event_date} • ${w.player_team}${w.team ? ` (${w.team})` : ""}`),
              h2(doc, "td", { className: "center-cell" }, w.bet_type),
              h2(
                doc,
                "td",
                null,
                `${propParts.market} `,
                propParts.pick ? h2(doc, "strong", null, propParts.pick) : null,
                propParts.line ? ` ${propParts.line}` : ""
              ),
              h2(doc, "td", { className: "num-cell" }, fmtOdds(w.odds)),
              h2(doc, "td", { className: "num-cell" }, fmtPct(w.edge_pct)),
              h2(
                doc,
                "td",
                { className: "center-cell" },
                h2(doc, "strong", null, w.grade),
                w.result_stat ? h2(doc, "span", { style: { color: "var(--text-muted)" } }, ` (${w.result_stat})`) : null
              ),
              h2(
                doc,
                "td",
                { className: `num-cell ${valClass(w.unit_return)}`, style: { fontWeight: "700" } },
                w.grade === "OPEN" ? "OPEN" : `${w.unit_return >= 0 ? "+" : ""}${w.unit_return.toFixed(2)}u`
              )
            );
          })
        )
      )
    );
    replaceContent(doc, bodyEl, table);
    if (typeof dlg.showModal === "function") {
      if (!dlg.open) dlg.showModal();
    } else {
      dlg.setAttribute("open", "");
    }
  }
  function wireDrilldownDialogClose(doc) {
    const dlg = doc.getElementById("cell-drilldown-dialog");
    const closeDialog = () => {
      if (!dlg) return;
      if (typeof dlg.close === "function") dlg.close();
      else dlg.removeAttribute("open");
    };
    doc.getElementById("btn-close-drilldown")?.addEventListener("click", closeDialog);
    dlg?.addEventListener("click", (ev) => {
      if (ev.target === dlg) closeDialog();
    });
  }
  function renderCrosstabCell(doc, c, cellMode, title, activePortfolioAvgStake, fmtMoney, extraStyle) {
    const className = `ct-cell ${cellHeatClass(c, cellMode)}`;
    const cellBase = c?.portfolio_avg_stake || activePortfolioAvgStake;
    const buildChildren = () => {
      if (!c || c.settled_count === 0 && c.open_count === 0) {
        return [h2(doc, "span", null, "—")];
      }
      if (c.settled_count === 0 && c.open_count > 0) {
        return [
          h2(
            doc,
            "div",
            { className: "ct-top-line" },
            h2(doc, "span", { style: { color: "var(--accent-blue)" } }, `${c.open_count} open`),
            h2(doc, "span", { style: { fontSize: "0.72rem", color: "var(--text-secondary)" } }, `ML ${fmtOdds(c.avg_odds)}`)
          ),
          h2(
            doc,
            "div",
            { className: "ct-bot-line" },
            h2(doc, "span", null, "0 graded"),
            h2(doc, "span", null, c.avg_edge_pct !== null ? `Edge ${fmtPct(c.avg_edge_pct, true)}` : "")
          )
        ];
      }
      const openSuffix = c.open_count > 0 ? ` (+${c.open_count} open)` : "";
      const szBadge = h2(
        doc,
        "span",
        {
          className: `size-badge ${c.rel_stake_vs_avg >= 1.5 ? "is-outsized" : ""}`,
          attrs: {
            "data-desk-tip": c.rel_stake_vs_avg >= 1.5 ? "Outsized stake (1.5x+ average bet)." : "Stake multiple vs. average bet.",
            "data-desk-tip-align": "end"
          }
        },
        `${c.rel_stake_vs_avg.toFixed(2)}x`
      );
      if (cellMode === "calibration") {
        const modStr = c.avg_model_prob_pct !== null ? `Mod ${c.avg_model_prob_pct.toFixed(0)}%` : `BE ${c.breakeven_win_rate_pct.toFixed(0)}%`;
        return [
          h2(
            doc,
            "div",
            { className: "ct-top-line" },
            h2(doc, "span", { className: valClass(c.win_vs_breakeven_pct) }, `Hit ${c.win_rate_pct.toFixed(1)}%`),
            h2(doc, "span", { style: { fontSize: "0.72rem", color: "var(--text-secondary)" } }, modStr)
          ),
          h2(
            doc,
            "div",
            { className: "ct-mid-line" },
            "vs BE: ",
            h2(doc, "strong", { className: valClass(c.win_vs_breakeven_pct) }, fmtPct(c.win_vs_breakeven_pct, true)),
            " • 1u: ",
            h2(doc, "strong", { className: valClass(c.flat_1u_roi_pct) }, fmtPct(c.flat_1u_roi_pct, true))
          ),
          h2(
            doc,
            "div",
            { className: "ct-bot-line" },
            h2(doc, "span", null, `${c.record} (n=${c.settled_count}${openSuffix})`),
            h2(doc, "span", null, `ML ${fmtOdds(c.avg_odds)}`)
          )
        ];
      }
      if (cellMode === "rel_size") {
        return [
          h2(doc, "div", { className: "ct-top-line" }, h2(doc, "span", null, `Avg ${fmtMoney(c.avg_stake, false, cellBase)}`), szBadge),
          h2(doc, "div", { className: "ct-mid-line" }, `W ${c.win_rel_stake.toFixed(2)}x • L ${c.loss_rel_stake.toFixed(2)}x`),
          h2(
            doc,
            "div",
            { className: "ct-bot-line" },
            h2(doc, "span", null, `${c.record}${openSuffix}`),
            h2(doc, "span", { className: valClass(c.roi_pct) }, fmtPct(c.roi_pct, true))
          )
        ];
      }
      if (cellMode === "full") {
        return [
          h2(
            doc,
            "div",
            { className: "ct-top-line" },
            h2(doc, "span", { className: valClass(c.roi_pct) }, fmtPct(c.roi_pct, true)),
            h2(doc, "span", { style: { fontSize: "0.74rem" }, className: valClass(c.net_profit) }, fmtMoney(c.net_profit, true, cellBase))
          ),
          h2(
            doc,
            "div",
            { className: "ct-mid-line" },
            `${c.record}${openSuffix} (${c.win_rate_pct.toFixed(0)}%) • +${fmtMoney(c.amount_won, false, cellBase)} / -${fmtMoney(c.amount_lost, false, cellBase)}`
          ),
          h2(doc, "div", { className: "ct-bot-line" }, h2(doc, "span", null, `1u: ${fmtPct(c.flat_1u_roi_pct, true)}`), szBadge)
        ];
      }
      const hasSizingDiff = Math.abs(c.roi_pct - c.flat_1u_roi_pct) >= 0.25;
      return [
        h2(
          doc,
          "div",
          { className: "ct-top-line" },
          h2(
            doc,
            "span",
            { className: valClass(c.flat_1u_roi_pct) },
            `${fmtPct(c.flat_1u_roi_pct, true)} `,
            h2(doc, "small", { style: { fontWeight: "500", color: "var(--text-muted)" } }, "1u")
          ),
          hasSizingDiff ? h2(doc, "span", { style: { fontSize: "0.73rem" }, className: valClass(c.roi_pct) }, `$ ${fmtPct(c.roi_pct, true)}`) : h2(doc, "span", { style: { fontSize: "0.72rem", color: "var(--text-secondary)" } }, `ML ${fmtOdds(c.avg_odds)}`)
        ),
        h2(
          doc,
          "div",
          { className: "ct-mid-line" },
          h2(doc, "strong", null, c.record),
          ` (${c.win_rate_pct.toFixed(1)}% vs ${c.breakeven_win_rate_pct.toFixed(0)}% BE)`
        ),
        h2(
          doc,
          "div",
          { className: "ct-bot-line" },
          h2(doc, "span", null, `Net ${c.flat_1u_net_units >= 0 ? "+" : ""}${c.flat_1u_net_units.toFixed(2)}u`),
          h2(doc, "span", null, `n=${c.settled_count}${openSuffix}`)
        )
      ];
    };
    const td = h2(doc, "td", { className, ...extraStyle ? { style: extraStyle } : {} }, ...buildChildren());
    if (c && c.wagers.length > 0) {
      td.addEventListener("click", () => openDrilldownModal(doc, title, c));
    }
    return td;
  }
  function renderCrossTabView(input) {
    const { doc, pools, activeCtSource, activeCtSide, activeCtLine, fmtMoney, setActivePortfolioAvgStake } = input;
    const sourcePool = buildSourceCombination(pools, activeCtSource);
    const market = doc.getElementById("ct-filter-market")?.value || "ALL";
    const edgeBucket = doc.getElementById("ct-filter-edge")?.value || "ALL";
    const oddsBucket = doc.getElementById("ct-filter-odds")?.value || "ALL";
    const team = doc.getElementById("ct-filter-team")?.value || "ALL";
    const status = doc.getElementById("ct-filter-status")?.value || "ALL";
    const lastNSlates = Number(doc.getElementById("ct-filter-window")?.value) || 0;
    const filtered = filterWagers(sourcePool, {
      market,
      selection: activeCtSide,
      line: activeCtLine,
      edgeBucket,
      oddsBucket,
      team,
      status,
      lastNSlates
    });
    const rowSel = doc.getElementById("ct-row-dim");
    const colSel = doc.getElementById("ct-col-dim");
    const cellMode = doc.getElementById("ct-cell-mode")?.value || "roi_vs_flat";
    const rowDim = rowSel?.value || "edge_bucket";
    let colDim = colSel?.value || "odds_bucket";
    if (activeCtSource === "COMPARE_CASH_MODEL" && rowDim !== "bet_type" && colDim !== "bet_type") {
      colDim = "bet_type";
      if (colSel) colSel.value = "bet_type";
    }
    const presetWrap = doc.getElementById("preset-crosstab-pills");
    if (presetWrap) {
      replaceContent(
        doc,
        presetWrap,
        ...PRESET_CROSSTABS.map((p) => {
          const isActive = p.rowDim === rowDim && p.colDim === colDim;
          const btn = h2(
            doc,
            "button",
            { className: `preset-pill ${isActive ? "active" : ""}`, attrs: { type: "button" } },
            formatAnalyticsPresetLabel(p.id, p.label)
          );
          btn.addEventListener("click", () => {
            if (rowSel) rowSel.value = p.rowDim;
            if (colSel) colSel.value = p.colDim;
            renderCrossTabView(input);
          });
          return btn;
        })
      );
    }
    const summaryBar = doc.getElementById("ct-slice-summary");
    const sm = computeBucketMetrics(filtered);
    const portfolioAvgStake = sm.portfolio_avg_stake || 10;
    setActivePortfolioAvgStake(portfolioAvgStake);
    const ctCountSource = sm.settled_count > 0 ? filtered.filter((w) => w.grade === "WIN" || w.grade === "LOSS") : filtered;
    const oversN = ctCountSource.filter((w) => w.selection === "Over").length;
    const undersN = ctCountSource.filter((w) => w.selection === "Under").length;
    const activeTags = [
      activeCtSource.replace(/_/g, " "),
      market !== "ALL" ? market : null,
      activeCtSide !== "ALL" ? `${activeCtSide.toUpperCase()} Only` : "OVER + UNDER",
      activeCtLine !== "ALL" ? `Line ${activeCtLine}` : null,
      edgeBucket !== "ALL" ? `Edge ${edgeBucket}` : null,
      oddsBucket !== "ALL" ? `Odds ${oddsBucket}` : null,
      team !== "ALL" ? `Team ${team}` : null,
      status !== "ALL" ? `Status ${status}` : null,
      lastNSlates > 0 ? `Last ${lastNSlates} Slates` : null
    ].filter((t) => Boolean(t));
    if (summaryBar) {
      replaceContent(
        doc,
        summaryBar,
        h2(
          doc,
          "div",
          null,
          h2(doc, "strong", null, "Active Slice: "),
          activeTags.join(" • "),
          h2(
            doc,
            "span",
            { style: { color: "var(--text-secondary)", marginInlineStart: "0.5rem" } },
            `(${oversN} Overs • ${undersN} Unders)`
          )
        ),
        h2(
          doc,
          "div",
          null,
          "Record: ",
          h2(doc, "strong", null, sm.record),
          ` (${sm.win_rate_pct.toFixed(1)}%${sm.open_count > 0 ? ` • ${sm.open_count} Open` : ""}) • 1u ROI: `,
          h2(doc, "strong", { className: valClass(sm.flat_1u_roi_pct) }, fmtPct(sm.flat_1u_roi_pct, true)),
          " • Dollar ROI: ",
          h2(doc, "strong", { className: valClass(sm.roi_pct) }, fmtPct(sm.roi_pct, true))
        )
      );
    }
    const mount = doc.getElementById("crosstab-mount");
    if (!mount) return;
    const ct = buildCrosstab(filtered, rowDim, colDim, null, 1.5);
    if (ct.row_keys.length === 0 || ct.col_keys.length === 0) {
      replaceContent(
        doc,
        mount,
        h2(doc, "div", { style: { padding: "1.4rem", color: "var(--text-muted)" } }, "No selections match this filter combination.")
      );
      return;
    }
    const rowLabel = formatAnalyticsDimensionLabel(rowDim, ct.row_label);
    const colLabel = formatAnalyticsDimensionLabel(colDim, ct.col_label);
    const table = h2(
      doc,
      "table",
      { className: "data-table", attrs: { "aria-label": `${rowLabel} by ${colLabel} cross-tab` } },
      h2(
        doc,
        "thead",
        null,
        h2(
          doc,
          "tr",
          null,
          h2(doc, "th", { attrs: { scope: "col" } }, `${rowLabel} \\ ${colLabel}`),
          ...ct.col_keys.map(
            (ck) => h2(doc, "th", { attrs: { scope: "col" }, style: { textAlign: "center" } }, formatAnalyticsKeyLabel(colDim, ck))
          ),
          h2(
            doc,
            "th",
            { attrs: { scope: "col" }, style: { textAlign: "center", borderInlineStart: "2px solid var(--border-strong)" } },
            "Row Total"
          )
        )
      ),
      h2(
        doc,
        "tbody",
        null,
        ...ct.rows.map((r) => {
          const dispRowKey = formatAnalyticsKeyLabel(rowDim, r.row_key);
          return h2(
            doc,
            "tr",
            null,
            h2(doc, "th", { attrs: { scope: "row" } }, dispRowKey),
            ...ct.col_keys.map((ck) => {
              const dispColKey = formatAnalyticsKeyLabel(colDim, ck);
              return renderCrosstabCell(
                doc,
                r.cells[ck],
                cellMode,
                `${dispRowKey} × ${dispColKey}`,
                portfolioAvgStake,
                fmtMoney
              );
            }),
            renderCrosstabCell(doc, r.row_total, cellMode, `Row Total: ${dispRowKey}`, portfolioAvgStake, fmtMoney, {
              borderInlineStart: "2px solid var(--border-strong)"
            })
          );
        })
      ),
      h2(
        doc,
        "tfoot",
        null,
        h2(
          doc,
          "tr",
          null,
          h2(doc, "th", { attrs: { scope: "row" } }, "Col Total"),
          ...ct.col_keys.map(
            (ck) => renderCrosstabCell(
              doc,
              ct.col_totals[ck],
              cellMode,
              `Column Total: ${formatAnalyticsKeyLabel(colDim, ck)}`,
              portfolioAvgStake,
              fmtMoney
            )
          ),
          renderCrosstabCell(doc, ct.grand_total, cellMode, "Grand Total", portfolioAvgStake, fmtMoney, {
            borderInlineStart: "2px solid var(--border-strong)"
          })
        )
      )
    );
    replaceContent(doc, mount, table);
  }

  // apps/nhl-extension/src/analytics/charts.ts
  function renderDailySlateBarsChart(doc, mount, dailySlates, useDollars, fmt) {
    if (!mount) return;
    if (dailySlates.length === 0) {
      replaceContent(
        doc,
        mount,
        h2(doc, "div", { style: { padding: "2.2rem", textAlign: "center", color: "var(--text-muted)" } }, "No settled slates to plot.")
      );
      return;
    }
    const W = 540;
    const H = 215;
    const padL = 44;
    const padR = 16;
    const padT = 16;
    const padB = 30;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const vals = dailySlates.map((d) => useDollars ? d.net_profit : d.flat_1u_net);
    const maxAbs = Math.max(2, ...vals.map((v) => Math.abs(v))) * 1.12;
    const zeroY = padT + plotH / 2;
    const slotW = plotW / dailySlates.length;
    const barW = Math.max(6, Math.min(28, slotW * 0.68));
    const barGroups = dailySlates.map((d, i) => {
      const v = useDollars ? d.net_profit : d.flat_1u_net;
      const barH = Math.max(2, Math.abs(v) / maxAbs * (plotH / 2));
      const x = padL + i * slotW + (slotW - barW) / 2;
      const y = v >= 0 ? zeroY - barH : zeroY;
      const col = v >= 0 ? "#38b06f" : "#e05252";
      const showLbl = dailySlates.length <= 10 || i % 2 === 0 || i === dailySlates.length - 1;
      const unitLbl = useDollars ? fmt.fmtMoney(v, true) : `${v >= 0 ? "+" : ""}${v.toFixed(2)}u`;
      const roiVal = useDollars ? d.roi_pct : d.flat_1u_roi_pct;
      return svgEl(
        doc,
        "g",
        null,
        svgEl(
          doc,
          "title",
          null,
          `${d.date} • Record ${d.record} (${d.win_rate_pct.toFixed(1)}%) • Net: ${unitLbl} (${fmt.fmtPct(roiVal, true)} ROI)`
        ),
        svgEl(doc, "rect", {
          x: x.toFixed(1),
          y: y.toFixed(1),
          width: barW.toFixed(1),
          height: barH.toFixed(1),
          rx: 2,
          fill: col
        }),
        showLbl ? svgEl(
          doc,
          "text",
          {
            x: (x + barW / 2).toFixed(1),
            y: H - 8,
            "text-anchor": "middle",
            fill: "#7f8892",
            "font-size": "9.5"
          },
          d.shortDate
        ) : null
      );
    });
    const svg = svgEl(
      doc,
      "svg",
      { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Daily slate net units bar chart" },
      svgEl(doc, "line", { x1: padL, y1: (padT + 8).toFixed(1), x2: W - padR, y2: (padT + 8).toFixed(1), stroke: "#262b31", "stroke-dasharray": "3,3" }),
      svgEl(doc, "line", { x1: padL, y1: (H - padB - 8).toFixed(1), x2: W - padR, y2: (H - padB - 8).toFixed(1), stroke: "#262b31", "stroke-dasharray": "3,3" }),
      svgEl(doc, "line", { x1: padL, y1: zeroY.toFixed(1), x2: W - padR, y2: zeroY.toFixed(1), stroke: "#5c646d", "stroke-width": 1 }),
      svgEl(doc, "text", { x: padL - 6, y: padT + 11, "text-anchor": "end", fill: "#7f8892", "font-size": "9.5" }, `+${maxAbs.toFixed(0)}u`),
      svgEl(doc, "text", { x: padL - 6, y: zeroY + 3, "text-anchor": "end", fill: "#7f8892", "font-size": "9.5" }, "0"),
      svgEl(doc, "text", { x: padL - 6, y: H - padB - 5, "text-anchor": "end", fill: "#7f8892", "font-size": "9.5" }, `-${maxAbs.toFixed(0)}u`),
      ...barGroups
    );
    replaceContent(doc, mount, svg);
  }
  function renderEquityTrajectoryChart(doc, mount, wagers, activePortfolioAvgStake, showSizedOverlay) {
    if (!mount) return;
    const settled = wagers.filter((w) => (w.grade === "WIN" || w.grade === "LOSS" || w.grade === "PUSH") && !String(w.result_stat || "").startsWith("DNP")).slice().sort((a, b) => String(a.event_date || "").localeCompare(String(b.event_date || "")));
    if (settled.length === 0) {
      replaceContent(
        doc,
        mount,
        h2(doc, "div", { style: { padding: "2.2rem", textAlign: "center", color: "var(--text-muted)" } }, "No settled selections to plot.")
      );
      return;
    }
    const baseAvg = activePortfolioAvgStake > 0 ? activePortfolioAvgStake : 10;
    const byDate = /* @__PURE__ */ new Map();
    for (const w of settled) {
      const d = w.event_date || "Unknown";
      let entry = byDate.get(d);
      if (!entry) {
        entry = { actualU: 0, flatU: 0 };
        byDate.set(d, entry);
      }
      entry.actualU += w.net_profit / baseAvg;
      entry.flatU += w.unit_return;
    }
    const pts = [
      { label: "Start", cumActual: 0, cumFlat: 0 }
    ];
    let cAct = 0;
    let cFlat = 0;
    for (const d of Array.from(byDate.keys()).sort()) {
      const item = byDate.get(d);
      cAct += item.actualU;
      cFlat += item.flatU;
      pts.push({ label: d.slice(5), fullDate: d, cumActual: cAct, cumFlat: cFlat });
    }
    const W = 540;
    const H = 215;
    const padL = 44;
    const padR = 16;
    const padT = 16;
    const padB = 30;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const allVals = pts.flatMap((p) => showSizedOverlay ? [p.cumActual, p.cumFlat, 0] : [p.cumFlat, 0]);
    const minY = Math.min(...allVals) - 0.8;
    const maxY = Math.max(...allVals) + 0.8;
    const spanY = Math.max(1, maxY - minY);
    const xAt = (i) => padL + (pts.length <= 1 ? plotW / 2 : i / (pts.length - 1) * plotW);
    const yAt = (v) => padT + (maxY - v) / spanY * plotH;
    const zeroY = yAt(0);
    const flatPoly = pts.map((p, i) => `${xAt(i).toFixed(1)},${yAt(p.cumFlat).toFixed(1)}`).join(" ");
    const actualPoly = pts.map((p, i) => `${xAt(i).toFixed(1)},${yAt(p.cumActual).toFixed(1)}`).join(" ");
    const xLabels = pts.map((p, i) => {
      if (pts.length > 8 && i % 2 === 1 && i !== pts.length - 1) return null;
      return svgEl(
        doc,
        "text",
        { x: xAt(i).toFixed(1), y: H - 8, "text-anchor": "middle", fill: "#7f8892", "font-size": "9.5" },
        p.label
      );
    });
    const dots = pts.map(
      (p, i) => svgEl(
        doc,
        "circle",
        {
          cx: xAt(i).toFixed(1),
          cy: yAt(showSizedOverlay ? p.cumActual : p.cumFlat).toFixed(1),
          r: "3.4",
          fill: "#38b06f"
        },
        svgEl(
          doc,
          "title",
          null,
          `${p.fullDate || p.label} • 1u Cumulative: ${p.cumFlat >= 0 ? "+" : ""}${p.cumFlat.toFixed(2)}u${showSizedOverlay ? ` | Sized: ${p.cumActual >= 0 ? "+" : ""}${p.cumActual.toFixed(2)}u` : ""}`
        )
      )
    );
    const polylines = showSizedOverlay ? [
      svgEl(doc, "polyline", { fill: "none", stroke: "#4dabf7", "stroke-width": 2, "stroke-dasharray": "4,3", points: flatPoly }),
      svgEl(doc, "polyline", { fill: "none", stroke: "#38b06f", "stroke-width": 2.5, points: actualPoly })
    ] : [svgEl(doc, "polyline", { fill: "none", stroke: "#38b06f", "stroke-width": 2.5, points: flatPoly })];
    const svg = svgEl(
      doc,
      "svg",
      { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Cumulative trajectory chart" },
      svgEl(doc, "line", { x1: padL, y1: zeroY.toFixed(1), x2: W - padR, y2: zeroY.toFixed(1), stroke: "#5c646d", "stroke-width": 1 }),
      svgEl(doc, "text", { x: padL - 6, y: (yAt(maxY - spanY * 0.1) + 3).toFixed(1), "text-anchor": "end", fill: "#7f8892", "font-size": "9.5" }, `+${(maxY - spanY * 0.1).toFixed(1)}u`),
      svgEl(doc, "text", { x: padL - 6, y: (zeroY + 3).toFixed(1), "text-anchor": "end", fill: "#7f8892", "font-size": "9.5" }, "0u"),
      svgEl(doc, "text", { x: padL - 6, y: (yAt(minY + spanY * 0.1) + 3).toFixed(1), "text-anchor": "end", fill: "#7f8892", "font-size": "9.5" }, `${(minY + spanY * 0.1).toFixed(1)}u`),
      ...polylines,
      ...dots,
      ...xLabels
    );
    replaceContent(doc, mount, svg);
  }
  function renderCashScatterChart(doc, mount, wagers, activePortfolioAvgStake, fmt) {
    if (!mount) return;
    const settled = wagers.filter((w) => w.grade === "WIN" || w.grade === "LOSS");
    if (settled.length === 0) {
      replaceContent(
        doc,
        mount,
        h2(doc, "div", { style: { padding: "2.2rem", textAlign: "center", color: "var(--text-muted)" } }, "No decided Cash wagers to plot.")
      );
      return;
    }
    const baseAvg = activePortfolioAvgStake > 0 ? activePortfolioAvgStake : 10;
    const W = 540;
    const H = 215;
    const padL = 44;
    const padR = 18;
    const padT = 16;
    const padB = 30;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const pts = settled.map((w) => ({
      w,
      relX: baseAvg > 0 ? w.stake / baseAvg : 1,
      retU: baseAvg > 0 ? w.net_profit / baseAvg : w.unit_return
    }));
    const maxX = Math.max(2.1, ...pts.map((p) => p.relX)) + 0.1;
    const minX = Math.max(0.2, Math.min(0.4, ...pts.map((p) => p.relX)) - 0.1);
    const maxY = Math.max(1.8, ...pts.map((p) => p.retU)) + 0.25;
    const minY = Math.min(-2.1, ...pts.map((p) => p.retU)) - 0.25;
    const xAt = (rx) => padL + (rx - minX) / (maxX - minX) * plotW;
    const yAt = (ry) => padT + (maxY - ry) / (maxY - minY) * plotH;
    const zeroY = yAt(0);
    const avgX = xAt(1);
    const outX = xAt(1.5);
    const circles = pts.map((p) => {
      const col = p.w.grade === "WIN" ? "#38b06f" : "#e05252";
      return svgEl(
        doc,
        "circle",
        {
          cx: xAt(p.relX).toFixed(1),
          cy: yAt(p.retU).toFixed(1),
          r: p.relX >= 1.5 ? "5" : "3.8",
          fill: col,
          "fill-opacity": "0.84",
          stroke: "#131518",
          "stroke-width": 1
        },
        svgEl(
          doc,
          "title",
          null,
          `${p.w.event_date} • ${p.w.player_team} (${formatPropExpression(p.w.market, p.w.selection, p.w.line)} @ ${fmt.fmtOdds(p.w.odds)}) • Stake: ${p.relX.toFixed(2)}x (${fmt.fmtMoney(p.w.stake)}) • P&L: ${fmt.fmtMoney(p.w.net_profit, true)}`
        )
      );
    });
    const svg = svgEl(
      doc,
      "svg",
      { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Cash Stake Multiple vs Net Return scatter" },
      svgEl(doc, "line", { x1: padL, y1: zeroY.toFixed(1), x2: W - padR, y2: zeroY.toFixed(1), stroke: "#5c646d", "stroke-width": 1 }),
      svgEl(doc, "line", { x1: avgX.toFixed(1), y1: padT, x2: avgX.toFixed(1), y2: H - padB, stroke: "#495057", "stroke-dasharray": "3,3" }),
      svgEl(doc, "line", { x1: outX.toFixed(1), y1: padT, x2: outX.toFixed(1), y2: H - padB, stroke: "#f59f00", "stroke-dasharray": "4,3" }),
      svgEl(doc, "text", { x: avgX.toFixed(1), y: H - 8, "text-anchor": "middle", fill: "#7f8892", "font-size": "9.5" }, "1.0x Avg"),
      svgEl(doc, "text", { x: outX.toFixed(1), y: padT + 9, "text-anchor": "middle", fill: "#ffd43b", "font-size": "9", "font-weight": 700 }, "1.50x Outsized"),
      ...circles
    );
    replaceContent(doc, mount, svg);
  }

  // apps/nhl-extension/src/analytics/views/ledger-views.ts
  function renderCashView(input) {
    const { doc, pools, isUnitMode, fmtMoney, setActivePortfolioAvgStake } = input;
    const sportsbook = doc.getElementById("cash-filter-book")?.value || "ALL";
    const market = doc.getElementById("cash-filter-market")?.value || "ALL";
    const selection = doc.getElementById("cash-filter-side")?.value || "ALL";
    const line = doc.getElementById("cash-filter-line")?.value || "ALL";
    const filtered = filterWagers(pools.cash, { sportsbook, market, selection, line });
    const diag = computePortfolioDiagnostics(filtered, 1.5);
    const s = diag.summary;
    const portfolioAvgStake = s.portfolio_avg_stake || 10;
    setActivePortfolioAvgStake(portfolioAvgStake);
    const trends = computeRollingTrends(filtered);
    renderTrendsStrip(doc, trends, "cash-trends-strip", "cash-streak-badge", true, fmtMoney);
    const overCash = computeBucketMetrics(filtered.filter((w) => w.selection === "Over"), portfolioAvgStake);
    const underCash = computeBucketMetrics(filtered.filter((w) => w.selection === "Under"), portfolioAvgStake);
    const kpiGrid = doc.getElementById("cash-kpi-grid");
    if (kpiGrid) {
      replaceContent(
        doc,
        kpiGrid,
        h2(
          doc,
          "div",
          { className: "kpi-card" },
          h2(doc, "div", { className: "kpi-label" }, `Cash Record (${s.settled_count} Settled • ${s.open_count} Open)`),
          h2(
            doc,
            "div",
            { className: "kpi-main" },
            s.record,
            " ",
            h2(doc, "span", { style: { fontSize: "0.9rem", color: "var(--text-secondary)" } }, `(${s.win_rate_pct.toFixed(1)}%)`)
          ),
          h2(
            doc,
            "div",
            { className: "kpi-sub" },
            "Overs: ",
            h2(doc, "strong", null, overCash.record),
            " • Unders: ",
            h2(doc, "strong", null, underCash.record)
          )
        ),
        h2(
          doc,
          "div",
          { className: "kpi-card" },
          h2(doc, "div", { className: "kpi-label" }, "Wagered • Won (+) / Lost (−)"),
          h2(doc, "div", { className: "kpi-main" }, fmtMoney(s.total_wagered)),
          h2(
            doc,
            "div",
            { className: "kpi-sub" },
            h2(doc, "span", { className: "val-pos" }, `+${fmtMoney(s.amount_won)}`),
            " / ",
            h2(doc, "span", { className: "val-neg" }, `-${fmtMoney(s.amount_lost)}`)
          )
        ),
        h2(
          doc,
          "div",
          { className: "kpi-card" },
          h2(doc, "div", { className: "kpi-label" }, "Actual Dollar ROI vs. 1u Flat"),
          h2(doc, "div", { className: `kpi-main ${valClass(s.roi_pct)}` }, fmtPct(s.roi_pct, true)),
          h2(
            doc,
            "div",
            { className: "kpi-sub" },
            "Net ",
            h2(doc, "strong", { className: valClass(s.net_profit) }, fmtMoney(s.net_profit, true)),
            " • 1u Flat: ",
            h2(doc, "strong", { className: valClass(s.flat_1u_roi_pct) }, fmtPct(s.flat_1u_roi_pct, true)),
            ` (Δ ${fmtPct(s.sizing_impact_pct, true)})`
          )
        ),
        h2(
          doc,
          "div",
          { className: "kpi-card" },
          h2(doc, "div", { className: "kpi-label" }, "Relative Bet Size"),
          h2(
            doc,
            "div",
            { className: "kpi-main" },
            `${fmtMoney(s.avg_stake)} `,
            h2(doc, "span", { style: { fontSize: "0.86rem", color: "var(--text-secondary)" } }, "avg")
          ),
          h2(
            doc,
            "div",
            { className: "kpi-sub" },
            "Max ",
            h2(doc, "strong", null, `${s.max_rel_stake.toFixed(2)}x`),
            " • Win ",
            h2(doc, "strong", null, `${s.win_rel_stake.toFixed(2)}x`),
            " vs Loss ",
            h2(doc, "strong", null, `${s.loss_rel_stake.toFixed(2)}x`)
          )
        )
      );
    }
    renderEquityTrajectoryChart(doc, doc.getElementById("chart-cash-equity"), filtered, portfolioAvgStake, true);
    renderCashScatterChart(doc, doc.getElementById("chart-cash-scatter"), filtered, portfolioAvgStake, { fmtMoney, fmtOdds });
    const cfGrid = doc.getElementById("cash-counterfactuals-grid");
    if (cfGrid) {
      replaceContent(
        doc,
        cfGrid,
        ...diag.counterfactuals.map((cf) => {
          const cleanLabel = isUnitMode ? cf.label.replace(/\s*\([^)]*\$[^)]*\)/g, "") : cf.label;
          return h2(
            doc,
            "div",
            { className: "cf-card" },
            h2(doc, "div", { className: "cf-title" }, cleanLabel),
            h2(doc, "div", { className: "cf-note" }, cf.note || ""),
            h2(
              doc,
              "div",
              { className: `cf-roi ${valClass(cf.roi_pct)}` },
              `${fmtPct(cf.roi_pct, true)} `,
              h2(doc, "span", { style: { fontSize: "0.8rem" } }, `(${fmtMoney(cf.net_profit, true)})`)
            ),
            h2(
              doc,
              "div",
              { className: "cf-cashflow" },
              `Wagered ${fmtMoney(cf.total_wagered)} • +${fmtMoney(cf.amount_won)} / -${fmtMoney(cf.amount_lost)}`
            )
          );
        })
      );
    }
    const swingsMount = doc.getElementById("cash-swings-mount");
    if (swingsMount) {
      const rows = diag.largest_pnl_swings || [];
      if (rows.length === 0) {
        replaceContent(
          doc,
          swingsMount,
          h2(doc, "div", { style: { padding: "1rem", color: "var(--text-muted)" } }, "No settled Cash wagers.")
        );
      } else {
        const table = h2(
          doc,
          "table",
          { className: "data-table", attrs: { "aria-label": "Largest Cash wager swings" } },
          h2(
            doc,
            "thead",
            null,
            h2(
              doc,
              "tr",
              null,
              h2(doc, "th", { attrs: { scope: "col" } }, "Date & Player"),
              h2(doc, "th", { attrs: { scope: "col" }, style: { textAlign: "left" } }, "Book"),
              h2(doc, "th", { attrs: { scope: "col" }, style: { textAlign: "left" } }, "Market • Pick • Line"),
              h2(doc, "th", { attrs: { scope: "col" } }, "Odds"),
              h2(doc, "th", { attrs: { scope: "col" } }, "Stake (Rel)"),
              h2(doc, "th", { attrs: { scope: "col" }, style: { textAlign: "center" } }, "Grade"),
              h2(doc, "th", { attrs: { scope: "col" } }, "Net P&L"),
              h2(doc, "th", { attrs: { scope: "col" } }, "ROI Impact")
            )
          ),
          h2(
            doc,
            "tbody",
            null,
            ...rows.map((w) => {
              const propParts = formatPropParts(w.market, w.selection, w.line);
              return h2(
                doc,
                "tr",
                null,
                h2(doc, "th", { attrs: { scope: "row" } }, `${w.event_date} • ${w.player_team}${w.team ? ` (${w.team})` : ""}`),
                h2(doc, "td", null, w.sportsbook),
                h2(
                  doc,
                  "td",
                  null,
                  `${propParts.market} `,
                  propParts.pick ? h2(doc, "strong", null, propParts.pick) : null,
                  propParts.line ? ` ${propParts.line}` : ""
                ),
                h2(doc, "td", { className: "num-cell" }, fmtOdds(w.odds)),
                h2(
                  doc,
                  "td",
                  { className: "num-cell" },
                  `${fmtMoney(w.stake)} `,
                  h2(
                    doc,
                    "span",
                    {
                      className: `size-badge ${w.rel_stake_vs_avg >= 1.5 ? "is-outsized" : ""}`,
                      attrs: {
                        "data-desk-tip": w.rel_stake_vs_avg >= 1.5 ? "Outsized stake (1.5x+ average bet)." : "Stake multiple vs. average bet.",
                        "data-desk-tip-align": "end"
                      }
                    },
                    `${w.rel_stake_vs_avg.toFixed(2)}x`
                  )
                ),
                h2(doc, "td", { className: "center-cell" }, h2(doc, "strong", null, w.grade)),
                h2(
                  doc,
                  "td",
                  { className: `num-cell ${valClass(w.net_profit)}`, style: { fontWeight: "700" } },
                  fmtMoney(w.net_profit, true)
                ),
                h2(
                  doc,
                  "td",
                  { className: `num-cell ${valClass(w.portfolio_roi_impact_pct)}` },
                  fmtPct(w.portfolio_roi_impact_pct, true)
                )
              );
            })
          )
        );
        replaceContent(doc, swingsMount, table);
      }
    }
  }
  function renderPaperLabView(doc, pools) {
    const el = doc.getElementById("paper-sandbox-summary");
    if (!el) return;
    const m = computeBucketMetrics(pools.paper);
    replaceContent(
      doc,
      el,
      h2(
        doc,
        "div",
        { className: "trend-chip", style: { maxInlineSize: "440px" } },
        h2(doc, "div", { className: "trend-chip-top" }, h2(doc, "span", null, "Stored Paper Records"), h2(doc, "span", null, "Synced Ledger")),
        h2(doc, "div", { className: "trend-chip-main" }, `${m.settled_count} Settled • ${m.open_count} Open`),
        h2(
          doc,
          "div",
          { className: "trend-chip-sub" },
          `Record ${m.record} (${m.win_rate_pct.toFixed(1)}%) • Separate from Cash & Pure Model analytics.`
        )
      )
    );
  }

  // apps/nhl-extension/src/analytics/views/model-view.ts
  function renderPureModelView(input) {
    const { doc, pools, activeModelScope, fmtMoney, setActivePortfolioAvgStake, onJumpToCrossTab } = input;
    const basePool = buildSourceCombination(pools, activeModelScope);
    const captionEl = doc.getElementById("model-scope-caption");
    if (captionEl) {
      if (activeModelScope === "MODEL_EV") {
        captionEl.textContent = "Showing every scanned sportsbook prop where Model Edge > 0% (at most 1 side per prop — never 50/50 double-sided).";
      } else if (activeModelScope === "MODEL_LEAN") {
        captionEl.textContent = "Showing 1 pure model directional pick on 100% of scanned props (favored side vs. zero-vig sportsbook odds).";
      } else {
        captionEl.textContent = "Showing concentrated Simultaneous Kelly game-card recommendations (1 best prop per player, max 6 per game).";
      }
    }
    const market = doc.getElementById("model-filter-market")?.value || "ALL";
    const selection = doc.getElementById("model-filter-side")?.value || "ALL";
    const line = doc.getElementById("model-filter-line")?.value || "ALL";
    const wagerAction = doc.getElementById("model-filter-action")?.value || "ALL";
    const status = doc.getElementById("model-filter-status")?.value || "ALL";
    const filtered = filterWagers(basePool, { market, selection, line, wagerAction, status });
    const diag = computePortfolioDiagnostics(filtered, 1.5);
    const s = diag.summary;
    const portfolioAvgStake = s.portfolio_avg_stake || 10;
    setActivePortfolioAvgStake(portfolioAvgStake);
    const trends = computeRollingTrends(filtered);
    renderTrendsStrip(doc, trends, "model-trends-strip", "model-streak-badge", false, fmtMoney);
    const overM = computeBucketMetrics(filtered.filter((w) => w.selection === "Over"));
    const underM = computeBucketMetrics(filtered.filter((w) => w.selection === "Under"));
    const kpiGrid = doc.getElementById("model-kpi-grid");
    if (kpiGrid) {
      const cashBackedCount = filtered.filter((w) => w.wager_action === "Placed (Cash)").length;
      const unbetCount = filtered.filter((w) => w.wager_action !== "Placed (Cash)").length;
      replaceContent(
        doc,
        kpiGrid,
        h2(
          doc,
          "div",
          { className: "kpi-card" },
          h2(doc, "div", { className: "kpi-label" }, `Graded Selections (${s.open_count} Open)`),
          h2(
            doc,
            "div",
            { className: "kpi-main" },
            s.record,
            " ",
            h2(doc, "span", { style: { fontSize: "0.9rem", color: "var(--text-secondary)" } }, `(${s.win_rate_pct.toFixed(1)}%)`)
          ),
          h2(
            doc,
            "div",
            { className: "kpi-sub" },
            "Avg ML: ",
            h2(doc, "strong", null, fmtOdds(s.avg_odds)),
            ` (${s.breakeven_win_rate_pct.toFixed(1)}% BE • ${s.win_vs_breakeven_pct >= 0 ? "+" : ""}${s.win_vs_breakeven_pct.toFixed(1)}% vs BE)`
          )
        ),
        h2(
          doc,
          "div",
          { className: "kpi-card" },
          h2(doc, "div", { className: "kpi-label" }, "Equal-Stake (1u Flat) ROI"),
          h2(doc, "div", { className: `kpi-main ${valClass(s.flat_1u_roi_pct)}` }, fmtPct(s.flat_1u_roi_pct, true)),
          h2(
            doc,
            "div",
            { className: "kpi-sub" },
            "Net Units: ",
            h2(
              doc,
              "strong",
              { className: valClass(s.flat_1u_net_units) },
              `${s.flat_1u_net_units >= 0 ? "+" : ""}${s.flat_1u_net_units.toFixed(2)}u`
            ),
            " • Avg Edge: ",
            h2(doc, "strong", null, fmtPct(s.avg_edge_pct))
          )
        ),
        h2(
          doc,
          "div",
          { className: "kpi-card" },
          h2(doc, "div", { className: "kpi-label" }, "Overs vs. Unders Split"),
          h2(
            doc,
            "div",
            { className: "kpi-main", style: { fontSize: "1.04rem" } },
            `O: ${overM.record} `,
            h2(doc, "strong", { className: valClass(overM.flat_1u_roi_pct) }, `(${fmtPct(overM.flat_1u_roi_pct, true)})`)
          ),
          h2(
            doc,
            "div",
            { className: "kpi-sub" },
            "U: ",
            h2(doc, "strong", null, underM.record),
            " ",
            h2(doc, "strong", { className: valClass(underM.flat_1u_roi_pct) }, `(${fmtPct(underM.flat_1u_roi_pct, true)})`)
          )
        ),
        activeModelScope === "MODEL_CARD" ? h2(
          doc,
          "div",
          { className: "kpi-card" },
          h2(doc, "div", { className: "kpi-label" }, "Kelly Sized Portfolio ROI"),
          h2(doc, "div", { className: `kpi-main ${valClass(s.roi_pct)}` }, fmtPct(s.roi_pct, true)),
          h2(
            doc,
            "div",
            { className: "kpi-sub" },
            "Sizing Δ vs 1u: ",
            h2(doc, "strong", { className: valClass(s.sizing_impact_pct) }, fmtPct(s.sizing_impact_pct, true)),
            ` • Avg Stake ${fmtMoney(s.avg_stake)}`
          )
        ) : h2(
          doc,
          "div",
          { className: "kpi-card" },
          h2(doc, "div", { className: "kpi-label" }, "Cash-Backed Execution"),
          h2(
            doc,
            "div",
            { className: "kpi-main" },
            String(cashBackedCount),
            " ",
            h2(doc, "span", { style: { fontSize: "0.86rem", color: "var(--text-secondary)" } }, "Backed w/ Cash")
          ),
          h2(
            doc,
            "div",
            { className: "kpi-sub" },
            h2(doc, "strong", null, unbetCount.toLocaleString()),
            " Unbet Model Selections"
          )
        )
      );
    }
    const openPanel = doc.getElementById("model-open-slate-panel");
    const openNote = doc.getElementById("model-open-slate-note");
    const openMount = doc.getElementById("model-open-slate-mount");
    if (openPanel && openMount) {
      const openRows = filtered.filter((w) => w.grade === "OPEN").slice().sort(
        (a, b) => String(b.event_date || "").localeCompare(String(a.event_date || "")) || (Number(b.edge_pct) || 0) - (Number(a.edge_pct) || 0)
      );
      openPanel.hidden = openRows.length === 0;
      if (openRows.length > 0) {
        const unbetOpenCnt = openRows.filter((w) => w.wager_action !== "Placed (Cash)").length;
        if (openNote) {
          openNote.textContent = `Showing ${Math.min(openRows.length, 150)} of ${openRows.length} scraped unplayed selections (${unbetOpenCnt} Unbet • ${openRows.length - unbetOpenCnt} Placed Cash).`;
        }
        const openTable = h2(
          doc,
          "table",
          { className: "data-table", attrs: { "aria-label": "Scraped unplayed selections" } },
          h2(
            doc,
            "thead",
            null,
            h2(
              doc,
              "tr",
              null,
              h2(doc, "th", { attrs: { scope: "col" } }, "Date & Player"),
              h2(doc, "th", { attrs: { scope: "col" }, style: { textAlign: "left" } }, "Book"),
              h2(doc, "th", { attrs: { scope: "col" }, style: { textAlign: "left" } }, "Market • Pick • Line"),
              h2(doc, "th", { attrs: { scope: "col" } }, "Odds"),
              h2(doc, "th", { attrs: { scope: "col" } }, "Fair Odds"),
              h2(doc, "th", { attrs: { scope: "col" } }, "Edge %"),
              h2(doc, "th", { attrs: { scope: "col" }, style: { textAlign: "center" } }, "Execution")
            )
          ),
          h2(
            doc,
            "tbody",
            null,
            ...openRows.slice(0, 150).map((w) => {
              const propParts = formatPropParts(w.market, w.selection, w.line);
              return h2(
                doc,
                "tr",
                null,
                h2(
                  doc,
                  "th",
                  { attrs: { scope: "row" } },
                  `${w.event_date} • ${w.player_team}${w.team ? ` (${w.team})` : ""}`
                ),
                h2(doc, "td", null, w.sportsbook),
                h2(
                  doc,
                  "td",
                  null,
                  `${propParts.market} `,
                  propParts.pick ? h2(doc, "strong", null, propParts.pick) : null,
                  propParts.line ? ` ${propParts.line}` : ""
                ),
                h2(doc, "td", { className: "num-cell" }, fmtOdds(w.odds)),
                h2(doc, "td", { className: "num-cell" }, w.fair_odds !== null ? fmtOdds(w.fair_odds) : "—"),
                h2(
                  doc,
                  "td",
                  { className: `num-cell ${valClass(w.edge_pct ?? 0)}`, style: { fontWeight: "700" } },
                  fmtPct(w.edge_pct, true)
                ),
                h2(doc, "td", { className: "center-cell" }, w.wager_action)
              );
            })
          )
        );
        replaceContent(doc, openMount, openTable);
      } else {
        replaceContent(doc, openMount);
      }
    }
    renderDailySlateBarsChart(doc, doc.getElementById("chart-model-daily"), trends.daily_slates, false, {
      fmtMoney,
      fmtPct
    });
    renderEquityTrajectoryChart(
      doc,
      doc.getElementById("chart-model-equity"),
      filtered,
      portfolioAvgStake,
      activeModelScope === "MODEL_CARD"
    );
    const momentum = computeCohortMomentum(filtered, NHL_FIRING_OPTIONS);
    renderSignalCardsList(doc, momentum.hot_signals.slice(0, 4), "model-firing-preview", activeModelScope, onJumpToCrossTab, false);
    const bdDim = doc.getElementById("model-breakdown-dim")?.value || "edge_bucket";
    render1DBreakdownTable(doc, filtered, bdDim, "model-breakdown-mount");
  }

  // apps/nhl-extension/src/analytics/views/momentum-view.ts
  function renderCohortMomentumView(input) {
    const { doc, pools, activeFiringSource, fmtMoney, onJumpToCrossTab } = input;
    const wagers = buildSourceCombination(pools, activeFiringSource);
    const useDollar = activeFiringSource === "CASH" || activeFiringSource === "CASH_AND_MODEL";
    const trends = computeRollingTrends(wagers);
    renderTrendsStrip(doc, trends, "firing-trends-strip", "firing-streak-badge", useDollar, fmtMoney);
    const feed = computeCohortMomentum(wagers, NHL_FIRING_OPTIONS);
    renderSignalCardsList(doc, feed.hot_signals.slice(0, 6), "firing-headlines-grid", activeFiringSource, onJumpToCrossTab, false);
    renderSignalCardsList(doc, feed.team_signals.slice(0, 6), "firing-teams-grid", activeFiringSource, onJumpToCrossTab, false);
    renderSignalCardsList(doc, feed.player_signals.slice(0, 6), "firing-players-grid", activeFiringSource, onJumpToCrossTab, false);
    renderSignalCardsList(doc, feed.market_signals.slice(0, 6), "firing-markets-grid", activeFiringSource, onJumpToCrossTab, false);
    renderSignalCardsList(doc, feed.cold_traps.slice(0, 5), "firing-cold-grid", activeFiringSource, onJumpToCrossTab, true);
  }

  // apps/nhl-extension/src/analytics/desk.ts
  var DESK_TABS = ["model", "firing", "crosstab", "cash", "paper"];
  async function mountAnalyticsDesk(doc, options) {
    const win = doc.defaultView;
    const { ledger } = options;
    const getBankroll = options.getBankroll ?? (() => 500);
    let rawModelKellyRows = options.modelKellyRows ?? [];
    let rawModelEvRows = options.modelEvRows ?? [];
    let rawModelLeanRows = options.modelLeanRows ?? [];
    let importedLedgerRows = options.initialLedgerRows ?? null;
    let cachedPools = null;
    let sourceLabel = options.initialSourceLabel ?? "Loading…";
    let activeTab = "model";
    let activeModelScope = "MODEL_EV";
    let activeFiringSource = "MODEL_EV";
    let activeCtSource = "MODEL_EV";
    let activeCtSide = "ALL";
    let activeCtLine = "ALL";
    let isUnitMode = Boolean(options.initialUnitsOnly);
    let activePortfolioAvgStake = 10;
    let destroyed = false;
    if (options.tier) {
      const brand = resolveNhlBrandForTier(options.tier);
      const monoEl = doc.getElementById("desk-brand-monogram");
      if (monoEl) monoEl.textContent = brand.monogram;
      const verEl = doc.getElementById("desk-version-pill");
      if (verEl) verEl.textContent = options.tier.versionName ? `v${options.tier.versionName}` : "BETA";
    }
    const fmtMoney = createMoneyFormatter(
      () => isUnitMode,
      () => activePortfolioAvgStake
    );
    const setActivePortfolioAvgStake = (avg) => {
      activePortfolioAvgStake = avg || 10;
    };
    const getPools = () => {
      if (cachedPools) return cachedPools;
      const bankroll = Math.max(10, getBankroll() || 500);
      const ledgerInputs = importedLedgerRows ?? [...ledger.state.settled, ...ledger.state.open];
      const normUser = normalizeBatch(ledgerInputs, {
        paperSizingMode: "kelly_if_missing",
        bankroll,
        dedupeShadows: true,
        defaultLeague: "NHL"
      }).wagers;
      const cash = normUser.filter((w) => w.bet_type === "Cash");
      const paper = normUser.filter((w) => w.bet_type === "Paper");
      const normModel = (rows) => normalizeBatch(rows, {
        paperSizingMode: "recorded",
        bankroll,
        dedupeShadows: false,
        defaultLeague: "NHL"
      }).wagers;
      const modelCard = normModel(rawModelKellyRows);
      const mergedModels = mergeSnapshotsIntoModelPools(
        normModel(rawModelEvRows),
        normModel(rawModelLeanRows),
        ledger.state.snapshots,
        { bankroll, defaultLeague: "NHL" }
      );
      cachedPools = {
        cash,
        paper,
        modelCard,
        modelEv: mergedModels.modelEv,
        modelLean: mergedModels.modelLean
      };
      return cachedPools;
    };
    const populateDynamicSelects = () => {
      const pools = getPools();
      const allItems = [...pools.cash, ...pools.modelEv, ...pools.modelLean];
      populateSelect(
        doc,
        doc.getElementById("cash-filter-book"),
        "All Books",
        Array.from(new Set(pools.cash.map((w) => w.sportsbook).filter(Boolean))).sort()
      );
      populateSelect(
        doc,
        doc.getElementById("ct-filter-team"),
        "All Teams",
        Array.from(new Set(allItems.map((w) => w.team).filter(Boolean))).sort()
      );
      const edgeSel = doc.getElementById("ct-filter-edge");
      if (edgeSel && edgeSel.options.length <= 1) {
        populateSelect(
          doc,
          edgeSel,
          "All Edge Bands",
          EDGE_BUCKET_ORDER.filter((b) => b !== "Unmodeled")
        );
      }
      const oddsSel = doc.getElementById("ct-filter-odds");
      if (oddsSel && oddsSel.options.length <= 1) {
        populateSelect(doc, oddsSel, "All Moneylines", ODDS_BUCKET_ORDER);
      }
    };
    const setSelectVal = (id, val) => {
      const el = doc.getElementById(id);
      if (el) el.value = val;
    };
    const jumpToCrossTabWithPatch = (sourceMode, patch) => {
      activeCtSource = sourceMode || "MODEL_EV";
      activeCtSide = patch.selection || "ALL";
      activeCtLine = patch.line || "ALL";
      syncPillGroup(doc, "#ct-source-pills", "data-ct-source", activeCtSource);
      syncPillGroup(doc, "#ct-side-pills", "data-ct-side", activeCtSide);
      syncPillGroup(doc, "#ct-line-pills", "data-ct-line", activeCtLine);
      setSelectVal("ct-filter-market", patch.market || "ALL");
      setSelectVal("ct-filter-edge", patch.edgeBucket || "ALL");
      setSelectVal("ct-filter-odds", patch.oddsBucket || "ALL");
      setSelectVal("ct-filter-team", patch.team || "ALL");
      setSelectVal("ct-filter-window", "0");
      selectTab("crosstab");
    };
    const renderModel = () => renderPureModelView({
      doc,
      pools: getPools(),
      activeModelScope,
      fmtMoney,
      setActivePortfolioAvgStake,
      onJumpToCrossTab: jumpToCrossTabWithPatch
    });
    const renderMomentum = () => renderCohortMomentumView({
      doc,
      pools: getPools(),
      activeFiringSource,
      fmtMoney,
      onJumpToCrossTab: jumpToCrossTabWithPatch
    });
    const renderCrossTab = () => renderCrossTabView({
      doc,
      pools: getPools(),
      activeCtSource,
      activeCtSide,
      activeCtLine,
      fmtMoney,
      setActivePortfolioAvgStake
    });
    const renderCash = () => renderCashView({
      doc,
      pools: getPools(),
      isUnitMode,
      fmtMoney,
      setActivePortfolioAvgStake
    });
    const renderPaper = () => renderPaperLabView(doc, getPools());
    const renderActiveView = () => {
      if (destroyed) return;
      const pill = doc.getElementById("data-source-pill");
      if (pill) pill.textContent = sourceLabel;
      if (activeTab === "model") renderModel();
      else if (activeTab === "firing") renderMomentum();
      else if (activeTab === "crosstab") renderCrossTab();
      else if (activeTab === "cash") renderCash();
      else if (activeTab === "paper") renderPaper();
    };
    const selectTab = (tabId, moveFocus = false) => {
      activeTab = tabId;
      doc.querySelectorAll(".ws-tab").forEach((btn) => {
        const selected = btn.getAttribute("data-tab") === tabId;
        btn.setAttribute("aria-selected", selected ? "true" : "false");
        btn.setAttribute("tabindex", selected ? "0" : "-1");
        if (selected && moveFocus) btn.focus();
      });
      for (const id of DESK_TABS) {
        const sec = doc.getElementById(`view-${id}`);
        if (sec) sec.hidden = id !== tabId;
      }
      renderActiveView();
    };
    const syncUnitBtnUI = () => {
      const uBtn = doc.getElementById("btn-unit-mode-toggle");
      if (!uBtn) return;
      uBtn.setAttribute("aria-pressed", isUnitMode ? "true" : "false");
      uBtn.textContent = isUnitMode ? "💵 Show $" : "💲 Show Units";
    };
    const refresh = async (opts) => {
      if (destroyed) return;
      const pill = doc.getElementById("data-source-pill");
      if (pill) pill.textContent = "Syncing…";
      await ledger.load();
      const summary = await ledger.reconcileFromBridge({
        triggerSync: Boolean(opts?.triggerBridgeSync)
      });
      if (summary.synced) {
        rawModelKellyRows = summary.modelKelly;
        rawModelEvRows = summary.modelEv;
        rawModelLeanRows = summary.modelLean;
      }
      cachedPools = null;
      const p = getPools();
      if (options.initialSourceLabel && !summary.synced) {
        sourceLabel = options.initialSourceLabel;
      } else if (importedLedgerRows) {
      } else if (summary.synced) {
        sourceLabel = `Bridge Live (${p.modelEv.length.toLocaleString()} +EV • ${p.cash.length} Cash)`;
      } else if (p.modelEv.length > 0) {
        sourceLabel = `Extension Live (${p.modelEv.length.toLocaleString()} +EV • ${p.cash.length} Cash)`;
      } else {
        sourceLabel = `Extension Live (${p.cash.length} Cash • ${p.paper.length} Paper)`;
      }
      populateDynamicSelects();
      renderActiveView();
    };
    const search = options.initialSearch ?? win?.location?.search ?? "";
    const params = new URLSearchParams(search);
    const typeParam = (params.get("type") || "").toUpperCase();
    if (typeParam === "CASH" || typeParam === "ALL") activeTab = "cash";
    else if (typeParam === "PAPER") activeTab = "paper";
    else if (typeParam === "FIRING" || typeParam === "TRENDING") activeTab = "firing";
    else if (typeParam === "CROSSTAB") activeTab = "crosstab";
    else if (typeParam === "MODEL") {
      activeTab = "model";
      activeModelScope = "MODEL_CARD";
    } else if (typeParam === "MODELEV") {
      activeTab = "model";
      activeModelScope = "MODEL_EV";
    } else if (typeParam === "MODEL_UNBET") {
      activeTab = "model";
      activeModelScope = "MODEL_EV";
      setSelectVal("model-filter-action", "UNBET");
    }
    if (params.get("units") === "1") isUnitMode = true;
    syncUnitBtnUI();
    selectTab(activeTab);
    doc.querySelectorAll(".ws-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tab = btn.getAttribute("data-tab") || "model";
        selectTab(tab, false);
      });
      btn.addEventListener("keydown", (ev) => {
        const cur = btn.getAttribute("data-tab") || "model";
        const idx = DESK_TABS.indexOf(cur);
        let nextIdx = -1;
        if (ev.key === "ArrowRight") nextIdx = (idx + 1) % DESK_TABS.length;
        else if (ev.key === "ArrowLeft") nextIdx = (idx - 1 + DESK_TABS.length) % DESK_TABS.length;
        else if (ev.key === "Home") nextIdx = 0;
        else if (ev.key === "End") nextIdx = DESK_TABS.length - 1;
        const nextId = nextIdx >= 0 ? DESK_TABS[nextIdx] : void 0;
        if (nextId) {
          ev.preventDefault();
          selectTab(nextId, true);
        }
      });
    });
    wirePillGroup(doc, "#model-scope-pills", "data-model-scope", "MODEL_EV", (val) => {
      activeModelScope = val;
      renderModel();
    }, activeModelScope);
    wirePillGroup(doc, "#firing-source-pills", "data-firing-source", "MODEL_EV", (val) => {
      activeFiringSource = val;
      renderMomentum();
    });
    wirePillGroup(doc, "#ct-source-pills", "data-ct-source", "MODEL_EV", (val) => {
      activeCtSource = val;
      renderCrossTab();
    });
    wirePillGroup(doc, "#ct-side-pills", "data-ct-side", "ALL", (val) => {
      activeCtSide = val;
      renderCrossTab();
    });
    wirePillGroup(doc, "#ct-line-pills", "data-ct-line", "ALL", (val) => {
      activeCtLine = val;
      renderCrossTab();
    });
    doc.getElementById("btn-ct-reset")?.addEventListener("click", () => {
      activeCtSide = "ALL";
      activeCtLine = "ALL";
      syncPillGroup(doc, "#ct-side-pills", "data-ct-side", "ALL");
      syncPillGroup(doc, "#ct-line-pills", "data-ct-line", "ALL");
      for (const id of ["ct-filter-market", "ct-filter-edge", "ct-filter-odds", "ct-filter-team", "ct-filter-status"]) {
        setSelectVal(id, "ALL");
      }
      setSelectVal("ct-filter-window", "0");
      renderCrossTab();
    });
    doc.getElementById("btn-jump-to-firing")?.addEventListener("click", () => {
      activeFiringSource = activeModelScope === "MODEL_LEAN" ? "MODEL_EV" : activeModelScope;
      syncPillGroup(doc, "#firing-source-pills", "data-firing-source", activeFiringSource);
      selectTab("firing");
    });
    for (const id of [
      "model-filter-market",
      "model-filter-side",
      "model-filter-line",
      "model-filter-action",
      "model-filter-status",
      "model-breakdown-dim"
    ]) {
      doc.getElementById(id)?.addEventListener("change", renderModel);
    }
    for (const id of [
      "ct-filter-market",
      "ct-filter-edge",
      "ct-filter-odds",
      "ct-filter-team",
      "ct-filter-status",
      "ct-filter-window",
      "ct-row-dim",
      "ct-col-dim",
      "ct-cell-mode"
    ]) {
      doc.getElementById(id)?.addEventListener("change", renderCrossTab);
    }
    for (const id of ["cash-filter-book", "cash-filter-market", "cash-filter-side", "cash-filter-line"]) {
      doc.getElementById(id)?.addEventListener("change", renderCash);
    }
    doc.getElementById("btn-swap-dims")?.addEventListener("click", () => {
      const rSel = doc.getElementById("ct-row-dim");
      const cSel = doc.getElementById("ct-col-dim");
      if (rSel && cSel) {
        const tmp = rSel.value;
        rSel.value = cSel.value;
        cSel.value = tmp;
        renderCrossTab();
      }
    });
    doc.getElementById("btn-unit-mode-toggle")?.addEventListener("click", () => {
      isUnitMode = !isUnitMode;
      syncUnitBtnUI();
      renderActiveView();
    });
    doc.getElementById("btn-refresh-data")?.addEventListener("click", () => {
      void refresh({ triggerBridgeSync: true });
    });
    wireDeskImportExportControls({
      doc,
      getActiveTab: () => activeTab,
      getPools,
      onImportedBundle: (fileName, bundle) => {
        importedLedgerRows = bundle.ledgerRows;
        if (bundle.hasModelKelly) rawModelKellyRows = bundle.modelKelly;
        if (bundle.hasModelEv) rawModelEvRows = bundle.modelEv;
        if (bundle.hasModelLean) rawModelLeanRows = bundle.modelLean;
        cachedPools = null;
        const p = getPools();
        sourceLabel = `Imported ${fileName} (${p.cash.length} Cash)`;
        populateDynamicSelects();
        renderActiveView();
      }
    });
    wireDrilldownDialogClose(doc);
    const unsubLedger = ledger.subscribe(() => {
      cachedPools = null;
      populateDynamicSelects();
      renderActiveView();
    });
    await refresh({ triggerBridgeSync: false });
    return {
      refresh,
      selectTab: (t) => selectTab(t, false),
      destroy: () => {
        destroyed = true;
        unsubLedger();
      }
    };
  }

  // apps/nhl-extension/src/analytics/desk-main.ts
  function buildStandaloneStorage(win) {
    try {
      if (win?.localStorage) {
        return createLocalStorageAdapter(win.localStorage, "vlDesk:");
      }
    } catch {
    }
    return createMemoryStorageAdapter();
  }
  async function bootAnalyticsDeskRuntime(doc) {
    const win = doc.defaultView;
    const fetchImpl = win?.fetch ? win.fetch.bind(win) : void 0;
    if (typeof chrome !== "undefined" && chrome.storage?.local && fetchImpl) {
      const storage2 = createChromeStorageAdapter(chrome.storage.local);
      const tierUrl = chrome.runtime?.getURL ? chrome.runtime.getURL("tier.json") : "../tier.json";
      const { tier, bridge } = await resolveTierAndBridge({ fetch: fetchImpl, url: tierUrl, storage: storage2 });
      try {
        await migrateLegacyStorageIfNeeded(storage2);
      } catch {
      }
      const ledger2 = new WagerLedger({
        storage: storage2,
        bridge,
        fetch: fetchImpl
      });
      const rawBankroll = await storage2.get("userBankroll") ?? await storage2.get(TRACKER_UI_STORAGE_KEYS.bankroll);
      const bankroll = Math.max(10, Number(rawBankroll) || 500);
      return mountAnalyticsDesk(doc, {
        ledger: ledger2,
        getBankroll: () => bankroll,
        tier,
        bridge
      });
    }
    const snapWin = win ?? globalThis;
    const unitsOnly = Boolean(snapWin.NHL_EDGE_UNITS_ONLY);
    const updatedTag = snapWin.NHL_EDGE_SNAPSHOT_UPDATED_AT ? `Synced ${snapWin.NHL_EDGE_SNAPSHOT_UPDATED_AT}` : "AES-256-GCM";
    const encryptedEnvelope = snapWin.VECTORLINE_ENCRYPTED_SNAPSHOT ?? snapWin.NHL_EDGE_ENCRYPTED_SNAPSHOT;
    const storage = buildStandaloneStorage(win);
    let activeDesk = null;
    const mountFromBundle = async (bundle, labelPrefix, canLock) => {
      activeDesk?.destroy();
      const extracted = extractSnapshotRows(bundle);
      const ledger2 = new WagerLedger({
        storage,
        bridge: DISABLED_BRIDGE,
        ...fetchImpl ? { fetch: fetchImpl } : {}
      });
      setVaultLockedUI(doc, false, "", canLock);
      const handle = await mountAnalyticsDesk(doc, {
        ledger: ledger2,
        getBankroll: () => 500,
        bridge: DISABLED_BRIDGE,
        initialUnitsOnly: unitsOnly,
        initialSourceLabel: `${labelPrefix} (${extracted.modelEv.length.toLocaleString()} +EV • ${updatedTag})`,
        initialLedgerRows: extracted.ledgerRows,
        modelKellyRows: extracted.modelKelly,
        modelEvRows: extracted.modelEv,
        modelLeanRows: extracted.modelLean
      });
      activeDesk = handle;
      return handle;
    };
    if (encryptedEnvelope && typeof encryptedEnvelope.ct === "string" && encryptedEnvelope.ct.length > 0) {
      return mountEncryptedVaultUnlockFlow({
        doc,
        envelope: encryptedEnvelope,
        updatedTag,
        onUnlocked: (unlocked) => mountFromBundle(unlocked, "🔒 Vault", true),
        onLock: () => {
          activeDesk?.destroy();
          activeDesk = null;
        }
      });
    }
    const plainSnapshot = snapWin.VECTORLINE_WAGER_SNAPSHOT ?? snapWin.NHL_EDGE_WAGER_SNAPSHOT;
    if (plainSnapshot) {
      return mountFromBundle(plainSnapshot, "Snapshot", false);
    }
    const ledger = new WagerLedger({
      storage,
      bridge: DISABLED_BRIDGE,
      ...fetchImpl ? { fetch: fetchImpl } : {}
    });
    return mountAnalyticsDesk(doc, {
      ledger,
      getBankroll: () => 500,
      bridge: DISABLED_BRIDGE,
      initialUnitsOnly: unitsOnly
    });
  }
  if (typeof document !== "undefined") {
    const start = () => {
      void bootAnalyticsDeskRuntime(document);
    };
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", start, { once: true });
    } else {
      start();
    }
  }
})();
//# sourceMappingURL=analytics.js.map
