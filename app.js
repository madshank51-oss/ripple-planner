/* Ripple - Brain Dump & Reset Planner 2027. Offline-first, data stays on this device. */
(function () {
  "use strict";
  var YEAR = 2027;
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var DOW = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  var DAY = 86400000;
  var STORE_KEY = "ripple.v1";

  /* ---------- storage ---------- */
  var data = {};
  try { data = JSON.parse(localStorage.getItem(STORE_KEY) || "{}") || {}; } catch (e) { data = {}; }
  if (!data.v) data.v = {};
  if (!data.settings) data.settings = { theme: "auto" };
  var saveTimer = null;
  function persist() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(data)); } catch (e) { /* storage full or blocked */ }
    }, 150);
  }
  function get(k) { return data.v[k]; }
  function set(k, v) {
    if (v === "" || v === false || v == null) delete data.v[k]; else data.v[k] = v;
    persist();
  }
  window.addEventListener("pagehide", function () { try { localStorage.setItem(STORE_KEY, JSON.stringify(data)); } catch (e) {} });

  /* ---------- dates (UTC math so DST never shifts a day) ---------- */
  function ut(y, m, d) { return Date.UTC(y, m - 1, d); }
  var MON1 = ut(YEAR, 1, 4);
  function dt(ms) { var x = new Date(ms); return { y: x.getUTCFullYear(), m: x.getUTCMonth() + 1, d: x.getUTCDate(), dow: (x.getUTCDay() + 6) % 7 }; }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function mmdd(o) { return pad(o.m) + pad(o.d); }
  function parseMD(s) { return { m: +s.slice(0, 2), d: +s.slice(2, 4) }; }
  function weekOf(ms) { return Math.min(52, Math.max(0, Math.floor((ms - MON1) / (7 * DAY))) + 1); }
  function weekDays(w) {
    var mon = MON1 + (w - 1) * 7 * DAY, out = [], i;
    if (w === 1) for (i = 1; i <= 3; i++) out.push(ut(YEAR, 1, i));
    for (i = 0; i < 7; i++) out.push(mon + i * DAY);
    return out.filter(function (ms) { return dt(ms).y === YEAR; });
  }
  function weekMonth(w) { return dt(MON1 + (w - 1) * 7 * DAY).m; }
  function monthWeeks(m) { var r = []; for (var w = 1; w <= 52; w++) if (weekMonth(w) === m) r.push(w); return r; }
  function todayMs() { var n = new Date(); return ut(n.getFullYear(), n.getMonth() + 1, n.getDate()); }
  function inYear(ms) { return dt(ms).y === YEAR; }
  function todayTarget() { var t = todayMs(); return inYear(t) ? t : ut(YEAR, 1, 1); }
  function longDate(ms) { var o = dt(ms); return DOW[o.dow] + ", " + MONTHS[o.m - 1] + " " + o.d + ", " + o.y; }
  function short(ms) { var o = dt(ms); return MONTHS[o.m - 1].slice(0, 3) + " " + o.d; }

  /* ---------- icons ---------- */
  var IC = {
    home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    month: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    week: '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="7" cy="6" r=".6"/><circle cx="7" cy="12" r=".6"/><circle cx="7" cy="18" r=".6"/>',
    today: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
    year: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
    note: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    habits: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>',
    reset: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
    wait: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    shopping: '<path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8a3 3 0 0 1 6 0"/>',
    ideas: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.7.6 1 1.3 1 2.1h5c0-.8.3-1.5 1-2.1A6 6 0 0 0 12 3z"/>',
    wins: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    gear: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
    left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>',
    back: '<path d="M19 12H5"/><path d="M11 6l-6 6 6 6"/>',
    bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 21h4"/>',
    pen: '<path d="M4 20l4-1 11-11a2.1 2.1 0 0 0-3-3L5 16z"/><path d="M14 7l3 3"/>',
    keyboard: '<rect x="2" y="6" width="20" height="12" rx="2.5"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
    eraser: '<path d="M8 20h11"/><path d="M5.2 14.3l8.6-8.6a2 2 0 0 1 2.8 0l3 3a2 2 0 0 1 0 2.8L11.6 20H8.4l-3.2-3.2a2 2 0 0 1 0-2.5z"/><path d="M9.5 10.5l5 5"/>',
    hl: '<path d="M9 15l7-7 3 3-7 7H9z"/><path d="M9 15l-2 4 5-1"/><path d="M4 21h6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>'
  };
  function svg(n, extra) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ' + (extra || "") + ' aria-hidden="true">' + IC[n] + "</svg>"; }

  /* ---------- html helpers ---------- */
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  /* a "slot" wraps every writable field: the field itself, a reminder bell (top right) and, in pen mode, an ink canvas.
     opt "nobell" keeps the wrapper (so pen works) but drops the bell; "raw" skips the wrapper (tiny table cells). */
  function fmtAt(ms) {
    var d = new Date(ms), n = new Date(), t = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    return d.toDateString() === n.toDateString() ? t : d.toLocaleDateString([], { month: "short", day: "numeric" }) + " " + t;
  }
  function bellHtml(k) {
    var r = get("rem:" + k), on = r && !r.fired;
    return '<button type="button" class="bell' + (on ? " on" : "") + '" data-bell="' + esc(k) + '" aria-label="' + (on ? "Reminder set for " + esc(fmtAt(r.at)) + ". Tap to change." : "Add a reminder") + '">' + svg("bell", 'width="18" height="18"') + "</button>" + (on ? '<span class="bell-t">' + esc(fmtAt(r.at)) + "</span>" : "");
  }
  function slot(k, inner, cls, opt) {
    if (opt === "raw") return inner;
    var r = get("rem:" + k), on = r && !r.fired && opt !== "nobell";
    return '<div class="slot ' + (cls || "") + (on ? " has-rem" : "") + '" data-slot="' + esc(k) + '">' + inner + (opt === "nobell" ? "" : bellHtml(k)) + "</div>";
  }
  function T(k, ph, extra, opt) { return slot(k, '<input type="text" data-k="' + esc(k) + '" value="' + esc(get(k)) + '" placeholder="' + esc(ph || "") + '" autocomplete="off" ' + (extra || "") + ">", "s1", opt); }
  function C(k, big) { return '<input type="checkbox" class="chk' + (big ? " big" : "") + '" data-k="' + esc(k) + '"' + (get(k) ? " checked" : "") + ' aria-label="done">'; }
  function A(k, rows, ph, opt, cls) { return slot(k, '<textarea data-k="' + esc(k) + '" rows="' + (rows || 3) + '" placeholder="' + esc(ph || "") + '">' + esc(get(k)) + "</textarea>", "sm" + (cls ? " " + cls : ""), opt); }
  function card(title, body, cls) { return '<section class="card ' + (cls || "") + '">' + (title ? "<h2>" + esc(title) + "</h2>" : "") + body + "</section>"; }
  function link(href, label, cls) { return '<a class="' + (cls || "") + '" href="#' + href + '">' + label + "</a>"; }

  /* ---------- chrome ---------- */
  var navIdx = 0, lastIdx = -1;   /* position of this page in the browser history: Back shows when above 0 */
  function penMode() { return data.settings.mode === "pen"; }
  function header(title, opts) {
    opts = opts || {};
    var h = '<header class="hdr"><div class="hdr-row">';
    h += navIdx > 0 ? '<button class="iconbtn back" data-act="back" aria-label="Back to the previous page">' + svg("back", 'width="22" height="22"') + "</button>" : "";
    h += opts.prev ? '<a class="iconbtn" href="#' + opts.prev + '" aria-label="Previous">' + svg("left", 'width="22" height="22"') + "</a>" : "";
    h += "<h1>" + esc(title) + "</h1>";
    h += opts.next ? '<a class="iconbtn" href="#' + opts.next + '" aria-label="Next">' + svg("right", 'width="22" height="22"') + "</a>" : "";
    if (title !== "Home") h += '<a class="iconbtn" href="#/home" aria-label="Home">' + svg("home", 'width="22" height="22"') + "</a>";
    h += '<button class="iconbtn" data-act="settings" aria-label="Settings">' + svg("gear", 'width="22" height="22"') + "</button>";
    h += "</div>";
    if (opts.sub) h += '<p class="sub">' + opts.sub + "</p>";
    return h + "</header>";
  }
  /* The four-link bar at the bottom of the screen was removed: the left Home slide holds the same links. */
  function tabbar() { return ""; }
  function monthTabs(cur, prefix) {
    var h = '<div class="mtabs">', L = "JFMAMJJASOND";
    for (var m = 1; m <= 12; m++) h += '<a class="mtab' + (m === cur ? " on" : "") + '" href="#/' + prefix + "/" + m + '" aria-label="' + MONTHS[m - 1] + '">' + L[m - 1] + "</a>";
    return h + "</div>";
  }
  function dayTabs(md, cur) {
    var h = '<div class="minitabs">';
    [["dump", "Dump"], ["sort", "Sort"], ["day", "Today"]].forEach(function (x) { h += '<a class="minitab' + (cur === x[0] ? " on" : "") + '" href="#/' + x[0] + "/" + md + '">' + x[1] + "</a>"; });
    return h + "</div>";
  }
  function dayNeighbours(ms, kind) {
    var p = ms - DAY, n = ms + DAY;
    return { prev: inYear(p) ? "/" + kind + "/" + mmdd(dt(p)) : null, next: inYear(n) ? "/" + kind + "/" + mmdd(dt(n)) : null };
  }

  /* ---------- pages ---------- */
  var P = {};

  function homeInner(tilesOnly) {
    var t = todayMs(), tt = todayTarget(), o = dt(tt), banner = "";
    if (!inYear(t)) banner = card("", '<p class="ctr" style="margin:0"><b>Your ' + YEAR + " planner starts Fri 1 Jan.</b><br>Today opens Jan 1 until then. You can start dumping now.</p>", "one");
    var tiles = [
      ["Notes", "/list/note/1", "note", "start"], ["Year", "/year", "year", "month"], ["Month", "/month/" + o.m, "month", "month"], ["Week", "/week/" + weekOf(tt), "week", "week"],
      ["Today", "/day/" + mmdd(o), "today", "day"], ["Habits", "/habit/" + o.m, "habits", "habit"], ["Reset", "/reset/" + weekOf(tt), "reset", "reflect"],
      ["Waiting For", "/list/wait/1", "wait", "sort"], ["Shopping", "/list/shopl/1", "shopping", "notes"], ["Ideas", "/list/idea/1", "ideas", "notes"], ["Wins", "/list/win/1", "wins", "notes"]
    ];
    if (tilesOnly) {
      var s = '<div class="tiles">';
      tiles.forEach(function (x) { s += '<a class="tile" style="background:var(--s-' + x[3] + ')" href="#' + x[1] + '"><span class="ic" style="background:var(--t-' + x[3] + ')">' + svg(x[2]) + "</span>" + x[0] + "</a>"; });
      return s + "</div>";
    }
    var h = '<div class="hero"><div class="hero-logo" role="img" aria-label="Ripple"><i class="hw hw1"></i><i class="hw hw2"></i><i class="hw hw3"></i><i class="hw hw4"></i><div class="rings"></div></div><h2>Ripple</h2><p class="tag">Brain Dump &amp; Reset Planner</p><p class="tag2">Get it out, sort it out, one step at a time.</p></div>';
    h += banner + link("/dump/" + mmdd(o), "Start today: Brain Dump", "btn");
    h += '<div class="tiles">';
    tiles.forEach(function (x) { h += '<a class="tile" style="background:var(--s-' + x[3] + ')" href="#' + x[1] + '"><span class="ic" style="background:var(--t-' + x[3] + ')">' + svg(x[2]) + "</span>" + x[0] + "</a>"; });
    h += "</div>";
    h += '<p class="note ctr">Everything you type is saved on this device. Back it up any time in Settings.</p>';
    return h;
  }
  P.home = function () {
    return { html: header("Home") + homeInner() + tabbar("home") };
  };

  /* rows shown on a list page: at least 5, more if the user pressed + or already wrote further down */
  function nRows(rk, probe) {
    var stored = +get(rk), n = stored >= 1 ? stored : 5, i, j, ks;
    for (i = 60; i > n; i--) { ks = probe(i); for (j = 0; j < ks.length; j++) if (get(ks[j])) break; if (j < ks.length) { n = i; break; } }
    return Math.min(60, n);
  }
  function plusBtn(rk, n, what) { return '<button type="button" class="addrow" data-addrow="' + esc(rk) + '" data-n="' + n + '" aria-label="' + esc(what) + '">' + svg("plus", 'width="22" height="22"') + "<span>" + esc(what) + "</span></button>"; }
  /* each list page registers the saved keys of row i, so removing a bar can slide the later bars up */
  var rowDefs = {}, rowWord = {};
  function delBtn(rk, i, n) { var w = rowWord[rk] || "bar"; return n > 1 ? '<button type="button" class="delrow" data-delrow="' + esc(rk) + '" data-i="' + i + '" data-n="' + n + '" aria-label="Remove this ' + esc(w) + '" title="Remove this ' + esc(w) + '">' + svg("x", 'width="16" height="16"') + "</button>" : ""; }
  function rowHasData(rk, i) { var f = rowDefs[rk]; return !!f && f(i).some(function (k) { var v = get(k), ink = get("ink:" + k); return !!v || !!(ink && ink.length); }); }
  function removeRow(rk, i, n) {
    var f = rowDefs[rk]; if (!f || n <= 1) return;
    var pre = ["", "ink:", "rem:"], j, t, q, a, b;
    for (j = i; j < n; j++) { a = f(j); b = f(j + 1); for (t = 0; t < a.length; t++) for (q = 0; q < pre.length; q++) set(pre[q] + a[t], get(pre[q] + b[t])); }
    f(n).forEach(function (k) { pre.forEach(function (p) { set(p + k, ""); }); });
    set(rk, n - 1);
  }

  P.year = function () {
    var t = todayMs(), h = header("Year " + YEAR) + '<div class="ymonths" style="margin-top:12px">';
    for (var m = 1; m <= 12; m++) {
      h += '<a class="ym" href="#/month/' + m + '"><b>' + MONTHS[m - 1] + '</b><div class="g">';
      "MTWTFSS".split("").forEach(function (x) { h += "<i>" + x + "</i>"; });
      var first = dt(ut(YEAR, m, 1)).dow, n = new Date(Date.UTC(YEAR, m, 0)).getUTCDate(), i;
      for (i = 0; i < first; i++) h += "<span></span>";
      for (i = 1; i <= n; i++) h += '<span class="' + (ut(YEAR, m, i) === t ? "now" : "") + '">' + i + "</span>";
      h += "</div></a>";
    }
    return { html: h + "</div>" + tabbar("home") };
  };

  P.month = function (a) {
    var m = Math.max(1, Math.min(12, +a[0] || 1)), t = todayMs(), h;
    h = header(MONTHS[m - 1] + " " + YEAR, { prev: m > 1 ? "/month/" + (m - 1) : null, next: m < 12 ? "/month/" + (m + 1) : null });
    h += monthTabs(m, "month");
    var first = dt(ut(YEAR, m, 1)).dow, n = new Date(Date.UTC(YEAR, m, 0)).getUTCDate();
    var cells = [], i;
    for (i = 0; i < first; i++) cells.push(null);
    for (i = 1; i <= n; i++) cells.push(i);
    while (cells.length % 7) cells.push(null);
    h += '<div class="cal"><div class="h">Wk</div>' + DOW.map(function (d) { return '<div class="h">' + d.slice(0, 3) + "</div>"; }).join("");
    var r, c;
    for (r = 0; r < cells.length / 7; r++) {
      var row = cells.slice(r * 7, r * 7 + 7), firstDay = row.filter(Boolean)[0];
      var wk = weekOf(ut(YEAR, m, firstDay));
      h += link("/week/" + wk, "Wk " + wk, "wkbtn");
      for (c = 0; c < 7; c++) {
        var d = row[c];
        if (!d) { h += '<span class="cell void"></span>'; continue; }
        var ms = ut(YEAR, m, d), md = pad(m) + pad(d);
        var has = get("must:" + md) || get("dump:" + md) || get("done:" + md) || get("ink:must:" + md) || get("ink:dump:" + md);
        h += '<a class="cell' + (c >= 5 ? " we" : "") + (ms === t ? " now" : "") + '" href="#/day/' + md + '">' + d + (has ? '<span class="dot"></span>' : "") + "</a>";
      }
    }
    h += "</div>";
    h += card("Appointments", A("appt:" + m, 5, "Dates, times, places"), "t-month");
    h += '<div class="grid2">' + card("Focus", A("focus:" + m, 3, ""), "t-month") + card("Let it go", A("let:" + m, 3, ""), "t-month") + "</div>";
    h += link("/habit/" + m, "Habits for " + MONTHS[m - 1], "btn ghost");
    return { html: h + tabbar("month") };
  };

  P.habit = function (a) {
    var m = Math.max(1, Math.min(12, +a[0] || 1)), t = todayMs();
    var nd = new Date(Date.UTC(YEAR, m, 0)).getUTCDate(), d, r;
    var h = header("Habits", { prev: m > 1 ? "/habit/" + (m - 1) : null, next: m < 12 ? "/habit/" + (m + 1) : null }) + monthTabs(m, "habit");
    h += '<p class="sub" style="margin:4px 0 10px">' + MONTHS[m - 1] + " " + YEAR + "</p>";
    h += '<div class="hscroll"><table class="htab"><thead><tr><th class="name">Habit</th>';
    for (d = 1; d <= nd; d++) { var o = dt(ut(YEAR, m, d)); h += "<th" + (ut(YEAR, m, d) === t ? ' style="color:var(--coral)"' : "") + ">" + d + "<br>" + "MTWTFSS"[o.dow] + "</th>"; }
    h += "</tr></thead><tbody>";
    var hrk = "rows:habit:" + m, hn = nRows(hrk, function (i) { return ["hn:" + m + ":" + i]; });
    rowWord[hrk] = "habit";
    rowDefs[hrk] = function (i) { var ks = ["hn:" + m + ":" + i], dd; for (dd = 1; dd <= 31; dd++) ks.push("h:" + m + ":" + i + ":" + dd); return ks; };
    for (r = 1; r <= hn; r++) {
      h += '<tr><td class="name"><div class="hname">' + T("hn:" + m + ":" + r, "Habit " + r, "", "raw") + delBtn(hrk, r, hn) + "</div></td>";
      for (d = 1; d <= nd; d++) h += '<td><button class="hb' + (get("h:" + m + ":" + r + ":" + d) ? " on" : "") + '" data-toggle="h:' + m + ":" + r + ":" + d + '" aria-label="Habit ' + r + " day " + d + '"></button></td>';
      h += "</tr>";
    }
    h += "</tbody></table></div>" + plusBtn(hrk, hn, "Add a habit") + link("/month/" + m, MONTHS[m - 1], "btn ghost");
    return { html: h + tabbar("") };
  };

  P.week = function (a) {
    var w = Math.max(1, Math.min(52, +a[0] || 1)), days = weekDays(w), t = todayMs(), wm = weekMonth(w);
    var x = days[0], y = days[days.length - 1], ox = dt(x), oy = dt(y);
    var span = short(x) + " - " + (ox.m === oy.m ? oy.d : short(y)) + ", " + oy.y;
    var h = header("Week " + w, { prev: w > 1 ? "/week/" + (w - 1) : null, next: w < 52 ? "/week/" + (w + 1) : null, sub: span });
    h += '<div class="row" style="margin:10px 0;gap:8px">' + link("/month/" + wm, MONTHS[wm - 1], "pill") + link("/reset/" + w, "Reset", "pill") + "</div>";
    var top = "";
    for (var j = 1; j <= 3; j++) top += '<div class="row">' + C("top:" + w + ":" + j) + T("topt:" + w + ":" + j, "Top " + j) + "</div>";
    h += card("Top 3", top, "one");
    days.forEach(function (ms) {
      var o = dt(ms), md = mmdd(o);
      var must = get("must:" + md);
      h += '<a class="dayrow' + (ms === t ? " now" : "") + '" href="#/day/' + md + '"><b>' + DOW[o.dow] + "</b><span>" + short(ms) + (must ? " - " + esc(must) : "") + '</span><i class="go">&rsaquo;</i></a>';
    });
    h += card("Week reset", '<div class="row"><span class="lbl">Wins</span>' + T("ww:" + w) + '</div><div class="row"><span class="lbl">Let go</span>' + T("wl:" + w) + '</div><div class="hl row" style="margin-top:8px"><span class="lbl" style="min-width:90px">One thing</span>' + T("wn:" + w, "Next week's one thing") + "</div>", "t-week");
    return { html: h + tabbar("week") };
  };

  P.dump = function (a) {
    var md = a[0], o = parseMD(md), ms = ut(YEAR, o.m, o.d), nb = dayNeighbours(ms, "dump");
    var h = header("Brain Dump", { prev: nb.prev, next: nb.next, sub: longDate(ms) }) + dayTabs(md, "dump");
    h += slot("dump:" + md, '<textarea class="dumpbox" data-k="dump:' + md + '" placeholder="Empty your head here. No order, no rules.">' + esc(get("dump:" + md)) + "</textarea>", "lg");
    h += link("/sort/" + md, "Next: Sort It", "btn");
    return { html: h + tabbar("day") };
  };

  var CATS = ["Task", "Idea", "Shopping", "Appt.", "Let it go"];
  P.sort = function (a) {
    var md = a[0], o = parseMD(md), ms = ut(YEAR, o.m, o.d), nb = dayNeighbours(ms, "sort");
    var h = header("Sort It", { prev: nb.prev, next: nb.next, sub: longDate(ms) }) + dayTabs(md, "sort");
    var dump = get("dump:" + md);
    if (dump) h += card("From your Brain Dump", '<p class="note" style="white-space:pre-wrap;margin:0;max-height:140px;overflow:auto">' + esc(dump) + "</p>", "t-dump");
    for (var i = 1; i <= 8; i++) {
      var k = "s:" + md + ":" + i, cur = get(k + ":c");
      h += '<div class="sortrow"><div class="row">' + T(k + ":t", "Item " + i) + '<label class="todaylbl">' + C(k + ":today") + "Today</label></div><div class=\"chips\">";
      CATS.forEach(function (c) { h += '<label><input type="radio" name="' + k + ':c" data-radio="' + k + ':c" value="' + c + '"' + (cur === c ? " checked" : "") + ">" + c + "</label>"; });
      h += "</div></div>";
    }
    h += link("/day/" + md, "Next: Today", "btn");
    return { html: h + tabbar("day") };
  };

  P.day = function (a) {
    var md = a[0], o = parseMD(md), ms = ut(YEAR, o.m, o.d), nb = dayNeighbours(ms, "day");
    var h = header("Today", { prev: nb.prev, next: nb.next, sub: longDate(ms) }) + dayTabs(md, "day");
    h += '<div class="row" style="gap:8px;margin:0 0 6px">' + link("/week/" + weekOf(ms), "Week " + weekOf(ms), "pill") + link("/month/" + o.m, MONTHS[o.m - 1], "pill") + "</div>";
    var sent = [];
    for (var i = 1; i <= 8; i++) { var k = "s:" + md + ":" + i; if (get(k + ":today") && get(k + ":t")) sent.push(esc(get(k + ":t")) + (get(k + ":c") ? ' <span class="muted">(' + esc(get(k + ":c")) + ")</span>" : "")); }
    if (sent.length) h += card("Sent from Sort It", '<ul class="sent">' + sent.map(function (s) { return "<li>" + s + "</li>"; }).join("") + "</ul>", "t-sort");
    h += '<section class="card one"><div class="row optname"><h2>Must-do</h2>' + C("done:" + md) + "</div>" + A("must:" + md, 8, "The one thing", "", "tall xtall") + "</section>";
    /* Optional 1 and 2 are now one slot; anything already typed in the old Optional 2 folds into it */
    var ok = "o:" + md + ":1", ok1 = "o:" + md + ":2", ok2 = "o2:" + md + ":1";
    [ok1, ok2].forEach(function (old) { if (get(old)) { set(ok, (get(ok) ? get(ok) + "\n" : "") + get(old)); set(old, ""); } });
    h += '<section class="card t-day"><div class="row optname"><h2>Optional task</h2>' + C("od:" + md + ":1") + "</div>" + A(ok, 8, "", "", "tall xtall") + "</section>";
    h += card("", '<div class="row"><span class="lbl">Win of the day</span>' + T("win:" + md) + '</div><div class="row"><span class="lbl">Let it go</span>' + T("let:" + md) + "</div>", "t-reflect");
    return { html: h + tabbar("day") };
  };

  P.reset = function (a) {
    var w = Math.max(1, Math.min(52, +a[0] || weekOf(todayTarget()))), k = "r:" + w;
    var h = header("Reset", { prev: w > 1 ? "/reset/" + (w - 1) : null, next: w < 52 ? "/reset/" + (w + 1) : null, sub: "Week " + w });
    var inbox = "";
    for (var i = 1; i <= 5; i++) inbox += '<div class="row">' + C(k + ":i" + i) + T(k + ":it" + i, "Inbox item " + i) + "</div>";
    h += card("Clear the inbox", inbox, "t-reflect");
    h += card("", '<div class="row">' + C(k + ":wf") + '<b style="flex:1;color:var(--deep)">Review Waiting For</b>' + link("/list/wait/1", "Open list", "pill") + "</div>", "t-sort");
    h += card("Next week's one thing", A(k + ":one", 3, "What matters most next week?"), "one");
    h += '<div class="grid2">' + card("Wins", A(k + ":wins", 5), "t-reflect") + card("Let go", A(k + ":let", 5), "t-reflect") + "</div>";
    h += link("/week/" + w, "Week " + w, "btn ghost");
    return { html: h + tabbar("") };
  };

  var LISTS = { wait: "Waiting For", shopl: "Shopping", idea: "Ideas", win: "Wins", note: "Notes" };
  P.list = function (a) {
    var kind = LISTS[a[0]] ? a[0] : "note", pg = Math.max(1, +a[1] || 1), k = kind + ":" + pg, i;
    var h = header(LISTS[kind], { sub: "Page " + pg });
    var rk = "rows:" + k, n;
    var word = { wait: "waiting item", shopl: "shopping item", idea: "idea", win: "win", note: "note" }[kind];
    rowWord[rk] = word;
    if (kind === "wait") {
      rowDefs[rk] = function (j) { return [k + ":a" + j, k + ":b" + j, k + ":c" + j, k + ":d" + j]; };
      n = nRows(rk, function (j) { return [k + ":a" + j, k + ":b" + j, k + ":c" + j, k + ":d" + j]; });
      h += '<div class="row muted" style="font-weight:700;padding:0 4px"><span style="flex:2">Waiting for</span><span style="flex:1">From</span><span style="flex:1">Asked</span><span style="width:34px">Done</span></div>';
      for (i = 1; i <= n; i++) h += '<div class="row sortrow" style="gap:6px;padding:4px 8px"><span style="flex:2">' + T(k + ":a" + i, "", "", "raw") + '</span><span style="flex:1">' + T(k + ":b" + i, "", "", "raw") + '</span><span style="flex:1">' + T(k + ":c" + i, "", "", "raw") + "</span>" + C(k + ":d" + i) + delBtn(rk, i, n) + "</div>";
    } else if (kind === "shopl") {
      rowDefs[rk] = function (j) { return [k + ":t" + j, k + ":d" + j]; };
      n = nRows(rk, function (j) { return [k + ":t" + j, k + ":d" + j]; });
      for (i = 1; i <= n; i++) h += '<div class="row">' + C(k + ":d" + i) + T(k + ":t" + i, "Item") + delBtn(rk, i, n) + "</div>";
    } else {
      /* Notes, Ideas, Wins: bars too. Bar 1 keeps the key the old single page used, so earlier writing is not lost. */
      rowDefs[rk] = function (j) { return [j === 1 ? k : k + ":n" + j]; };
      n = nRows(rk, function (j) { return [k + ":n" + j]; });
      for (i = 1; i <= n; i++) h += '<div class="rowwrap">' + A(i === 1 ? k : k + ":n" + i, 2, "Write here") + delBtn(rk, i, n) + "</div>";
    }
    h += plusBtn(rk, n, "Add " + (/^[aeiou]/.test(word) ? "an " : "a ") + word);
    if (pg > 1) h += '<div class="pager">' + link("/list/" + kind + "/" + (pg - 1), "&lsaquo; Page " + (pg - 1), "btn ghost") + "</div>";
    return { html: h + tabbar("") };
  };

  /* ---------- toast + in-app alert ---------- */
  function toast(msg) {
    var t = document.createElement("div"); t.className = "toast"; t.textContent = msg; document.body.appendChild(t);
    setTimeout(function () { t.classList.add("out"); setTimeout(function () { t.remove(); }, 450); }, 3600);
  }

  /* ---------- pen mode: ink layer on every slot ---------- */
  var inkRO = null;
  function inkColour() { var c = hwState().color; return c ? hsv2hex(c.h, c.s, c.v) : 0; }
  function inkDefault() { return document.documentElement.getAttribute("data-theme") === "dark" ? "#F6EADF" : "#4A3B35"; }
  function sizeInk(c) {
    var sl = c.parentNode, w = sl.clientWidth, h = sl.clientHeight, d = Math.min(2, window.devicePixelRatio || 1);
    if (!w || !h) return;
    if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
    drawInk(c);
  }
  function strokePath(x, pts, k) {
    x.beginPath();
    if (pts.length === 1) { x.arc(pts[0][0] * k, pts[0][1] * k, x.lineWidth / 2, 0, 6.2832); x.fill(); return; }
    x.moveTo(pts[0][0] * k, pts[0][1] * k);
    for (var i = 1; i < pts.length - 1; i++) x.quadraticCurveTo(pts[i][0] * k, pts[i][1] * k, (pts[i][0] + pts[i + 1][0]) / 2 * k, (pts[i][1] + pts[i + 1][1]) / 2 * k);
    x.lineTo(pts[pts.length - 1][0] * k, pts[pts.length - 1][1] * k);
    x.stroke();
  }
  /* pen tools: three line thicknesses, a highlighter and an eraser. Width is in screen pixels; the highlighter is see-through. */
  var TOOLS = { fine: { w: 1.6 }, med: { w: 2.8 }, thick: { w: 5.5 }, hl: { w: 17, hl: true } };
  function toolId() { var t = data.settings.tool; return (t === "erase" || TOOLS[t]) ? t : "med"; }
  function drawInk(c, live) {
    var x = c.getContext("2d"), sl = c.parentNode, d = c.width / (sl.clientWidth || 1), k = c.width / 1000, all = (get("ink:" + sl.dataset.slot) || []).concat(live ? [live] : []), pass;
    x.clearRect(0, 0, c.width, c.height); x.lineCap = "round"; x.lineJoin = "round";
    for (pass = 0; pass < 2; pass++) {   /* highlighter strokes first so pen strokes always sit on top of them */
      all.forEach(function (s) {
        var hl = s.t === "hl"; if ((pass === 0) !== hl) return;
        x.globalAlpha = hl ? 0.4 : 1; x.lineWidth = (s.w || 2.6) * d; x.strokeStyle = x.fillStyle = s.c || (hl ? "#FFD83D" : inkDefault()); strokePath(x, s.p, k);
      });
    }
    x.globalAlpha = 1;
  }
  /* Clear lives in the Writing side slide and acts on the slot you last wrote in (outlined on the page). */
  var lastInk = null;
  function markInk() {
    document.querySelectorAll("#app .slot.ink-on").forEach(function (n) { n.classList.remove("ink-on"); });
    var sl = lastInk && slotEl(lastInk); if (sl && penMode()) sl.classList.add("ink-on");
  }
  function inkAction(what) {
    if (!penMode()) { toast("Switch to Pen first."); return; }
    var sl = lastInk && slotEl(lastInk);
    if (!sl) { toast("Write in a slot with the pen first. Clear works on the slot you last wrote in."); return; }
    var key = "ink:" + lastInk, st = (get(key) || []).slice();
    if (!st.length) { toast("Nothing written in that slot yet."); return; }
    if (what === "clear") st = [];
    set(key, st.length ? st : ""); mountInk(); markInk();
  }
  function segDist(px, py, ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)) : 0, ex = ax + t * dx - px, ey = ay + t * dy - py;
    return Math.sqrt(ex * ex + ey * ey);
  }
  function strokeHit(s, q, r) {
    var p = s.p, i;
    if (p.length === 1) return Math.sqrt(Math.pow(p[0][0] - q[0], 2) + Math.pow(p[0][1] - q[1], 2)) <= r;
    for (i = 1; i < p.length; i++) if (segDist(q[0], q[1], p[i - 1][0], p[i - 1][1], p[i][0], p[i][1]) <= r) return true;
    return false;
  }
  var touchDown = {};   /* touch pointers currently on screen: a second finger means pinch-zoom, never writing */
  function touchCount() { return Object.keys(touchDown).length; }
  function bindInk(sl, c) {
    var cur = null, erasing = false, scrollY0 = null, key = "ink:" + sl.dataset.slot;
    function pt(e) { var b = c.getBoundingClientRect(); return [Math.round((e.clientX - b.left) / b.width * 1000), Math.round((e.clientY - b.top) / b.width * 1000)]; }
    function eraseAt(e) {
      var b = c.getBoundingClientRect(), r = 14 / b.width * 1000, evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e], arr = get(key) || [], n = arr.length;
      if (!evs.length) evs = [e];
      evs.forEach(function (q) { var p = pt(q); arr = arr.filter(function (s) { return !strokeHit(s, p, r); }); });
      if (arr.length !== n) { set(key, arr.length ? arr : ""); drawInk(c); }
    }
    c.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (e.pointerType === "touch") {
        touchDown[e.pointerId] = 1;
        if (touchCount() > 1) { cur = null; erasing = false; drawInk(c); return; }   /* second finger = pinch zoom, drop the stroke in progress */
        if (data.settings.finger === false) { scrollY0 = e.clientY; return; }   /* finger scrolls only if "Finger draws" was switched off */
      }
      try { c.setPointerCapture(e.pointerId); } catch (x) {}
      lastInk = sl.dataset.slot; markInk();
      var tl = toolId();
      if (tl === "erase") { erasing = true; eraseAt(e); e.preventDefault(); return; }
      var T2 = TOOLS[tl], col = inkColour();
      cur = { c: col, p: [pt(e)], w: T2.w }; if (T2.hl) cur.t = "hl";
      drawInk(c, cur); e.preventDefault();
    });
    c.addEventListener("pointermove", function (e) {
      if (e.pointerType === "touch" && touchCount() > 1) return;
      if (erasing) { eraseAt(e); e.preventDefault(); return; }
      if (!cur) { if (e.pointerType === "touch" && scrollY0 !== null) { window.scrollBy(0, scrollY0 - e.clientY); scrollY0 = e.clientY; } return; }
      var evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; if (!evs.length) evs = [e];
      evs.forEach(function (q) { cur.p.push(pt(q)); });
      drawInk(c, cur); e.preventDefault();
    });
    function end() {
      erasing = false;
      if (!cur) return;
      var arr = (get(key) || []).slice(); arr.push(cur); cur = null; set(key, arr); drawInk(c);
    }
    function up(e) { delete touchDown[e.pointerId]; scrollY0 = null; end(); }
    function cancel(e) {   /* the browser took the gesture (pinch or scroll): keep nothing half-drawn */
      delete touchDown[e.pointerId]; scrollY0 = null; erasing = false;
      if (e.pointerType === "touch" && cur && cur.p.length < 3) { cur = null; drawInk(c); return; }
      end();
    }
    c.addEventListener("pointerup", up); c.addEventListener("pointercancel", cancel);
  }
  function mountInk() {
    if (inkRO) { inkRO.disconnect(); inkRO = null; }
    /* the ink layer is always there, so what was written by hand stays visible under the typing in keyboard mode.
       Pen mode: the ink takes the touches. Keyboard mode: the ink is look-only and the text field takes them. */
    document.querySelectorAll("#app .slot").forEach(function (sl) { var o = sl.querySelector("canvas.ink"); if (o) o.remove(); sl.classList.remove("pen"); });
    if (window.ResizeObserver) inkRO = new ResizeObserver(function (es) { es.forEach(function (en) { var c = en.target.querySelector("canvas.ink"); if (c) sizeInk(c); }); });
    document.querySelectorAll("#app .slot").forEach(function (sl) {
      var old = sl.querySelector("canvas.ink"); if (old) old.remove();
      sl.classList.toggle("pen", penMode());
      var c = document.createElement("canvas"); c.className = "ink"; c.setAttribute("aria-label", "Write here with your pen");
      sl.appendChild(c); sizeInk(c); bindInk(sl, c);
      if (inkRO) inkRO.observe(sl);
    });
    markInk();
  }

  /* ---------- reminders ---------- */
  function slotEl(k) { var all = document.querySelectorAll("#app .slot"), i; for (i = 0; i < all.length; i++) if (all[i].dataset.slot === k) return all[i]; return null; }
  function refreshBell(k) {
    var sl = slotEl(k); if (!sl) return;
    sl.querySelectorAll(".bell,.bell-t").forEach(function (n) { n.remove(); });
    sl.insertAdjacentHTML("beforeend", bellHtml(k));
    var r = get("rem:" + k); sl.classList.toggle("has-rem", !!(r && !r.fired));
  }
  function localInput(ms) { var d = new Date(ms); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + "T" + pad(d.getHours()) + ":" + pad(d.getMinutes()); }
  function defaultRemAt() {
    var m = (location.hash || "").match(/^#\/(?:day|dump|sort)\/(\d{2})(\d{2})/);
    if (m) { var d = new Date(YEAR, +m[1] - 1, +m[2], 9, 0); if (d.getTime() > Date.now()) return d.getTime(); }
    var x = new Date(Date.now() + 3600000); x.setMinutes(0, 0, 0); return x.getTime();
  }
  function whereAmI() { var h = document.querySelector("#app h1"), s = document.querySelector("#app .hdr .sub"); return (h ? h.textContent : "Ripple") + (s ? " - " + s.textContent : ""); }
  function notifState() { return "Notification" in window ? Notification.permission : "unsupported"; }
  function openReminder(k) {
    var r = get("rem:" + k), s = document.createElement("div"), txt = get(k);
    s.className = "sheet";
    s.innerHTML = '<div class="sheet-in" role="dialog" aria-label="Reminder"><h2>Remind me</h2>' +
      '<p class="note" style="margin:0 0 10px">' + (typeof txt === "string" && txt ? esc(txt.slice(0, 90)) : "Pick a day and time. Ripple will nudge you.") + "</p>" +
      '<label class="lbl" for="remat" style="display:block;margin-bottom:6px">When</label><input type="datetime-local" id="remat" class="remin" value="' + localInput(r && !r.fired ? r.at : defaultRemAt()) + '">' +
      '<button class="btn" data-r="save">Set reminder</button>' + (r ? '<button class="btn ghost" data-r="remove">Remove reminder</button>' : "") + '<button class="btn ghost" data-r="cancel">Cancel</button>' +
      '<p class="note ctr" id="remmsg">You get a banner whenever Ripple is open or running in the background. A fully closed app cannot wake itself, so open it now and then.</p></div>';
    document.body.appendChild(s);
    s.addEventListener("click", function (e) {
      if (e.target === s) return s.remove();
      var b = e.target.closest("[data-r]"); if (!b) return;
      if (b.dataset.r === "cancel") s.remove();
      if (b.dataset.r === "remove") { set("rem:" + k, ""); refreshBell(k); s.remove(); toast("Reminder removed"); }
      if (b.dataset.r === "save") {
        var ms = new Date(s.querySelector("#remat").value).getTime();
        if (isNaN(ms) || ms <= Date.now()) { s.querySelector("#remmsg").textContent = "Pick a time in the future."; return; }
        set("rem:" + k, { at: ms, fired: false, where: whereAmI(), page: location.hash || "#/home" });
        refreshBell(k); s.remove(); toast("Reminder set for " + fmtAt(ms));
        if (notifState() === "default") { try { Notification.requestPermission(); } catch (x) {} }
      }
    });
  }
  function alertBar(title, body, href) {
    var a = document.createElement("div"); a.className = "alertbar"; a.setAttribute("role", "alert");
    a.innerHTML = '<span class="al-ic">' + svg("bell", 'width="22" height="22"') + '</span><span class="al-tx"><b>' + esc(title) + "</b><br>" + esc(body) + '</span><a class="al-go" href="' + esc(href || "#/home") + '">Open</a><button class="al-x" aria-label="Dismiss">' + svg("x", 'width="16" height="16"') + "</button>";
    a.addEventListener("click", function (e) { if (e.target.closest(".al-x") || e.target.closest(".al-go")) a.remove(); });
    document.body.appendChild(a);
  }
  function fireReminder(k, r) {
    var txt = get(k), body = (typeof txt === "string" && txt.trim() ? txt.trim().slice(0, 120) : "Something you planned") + (r.where ? "  (" + r.where + ")" : "");
    alertBar("Ripple reminder", body, r.page);
    if (document.hidden && notifState() === "granted") {
      var opts = { body: body, icon: "icon-192.png", tag: "rem-" + k, data: { href: r.page || "#/home" } };
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) navigator.serviceWorker.getRegistration().then(function (reg) { if (reg && reg.showNotification) reg.showNotification("Ripple reminder", opts); else new Notification("Ripple reminder", opts); }).catch(function () {});
      else { try { new Notification("Ripple reminder", opts); } catch (x) {} }
    }
  }
  function dueReminders() {
    var now = Date.now();
    Object.keys(data.v).forEach(function (key) {
      if (key.indexOf("rem:") !== 0) return;
      var r = data.v[key];
      if (r && typeof r === "object" && !r.fired && r.at <= now) { r.fired = true; persist(); fireReminder(key.slice(4), r); refreshBell(key.slice(4)); }
    });
  }
  setInterval(dueReminders, 15000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) dueReminders(); });
  if (navigator.serviceWorker) navigator.serviceWorker.addEventListener("message", function (e) { if (e.data && e.data.href) location.hash = e.data.href.replace(/^#?/, "#"); });

  /* ---------- opening animation ---------- */
  function startSplash() {
    var s = document.getElementById("splash"); if (!s) return false;
    var seen = false; try { seen = sessionStorage.getItem("ripple.splash") === "1"; } catch (e) {}
    var h0 = location.hash || "";
    var deep = h0 !== "" && h0 !== "#" && h0 !== "#/" && h0 !== "#/home";   /* a tapped reminder opens its own page, no splash */
    if (seen || deep) { s.remove(); return false; }
    try { sessionStorage.setItem("ripple.splash", "1"); } catch (e) {}
    try { history.replaceState(null, "", "#/home"); } catch (e) {}
    var done = false, reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches, btn = document.getElementById("sp-go");
    function finish() { if (done) return; done = true; s.remove(); if (location.hash !== "#/home") location.hash = "#/home"; }
    /* the animation plays out, then the Get started bar appears; it is the only way in */
    if (btn) btn.addEventListener("click", finish);
    var ready = document.fonts && document.fonts.load ? Promise.race([document.fonts.load('72px "HW Dancing"'), new Promise(function (r) { setTimeout(r, 1500); })]) : Promise.resolve();
    ready.catch(function () {}).then(function () { s.classList.add("go"); if (btn) btn.focus({ preventScroll: true }); });
    return true;
  }

  /* ---------- router ---------- */
  var app = document.getElementById("app");
  function route() {
    var st = null; try { st = history.state; } catch (e) {}
    navIdx = st && typeof st.i === "number" ? st.i : lastIdx + 1;
    try { history.replaceState({ i: navIdx }, ""); } catch (e) {}
    lastIdx = navIdx;
    var parts = (location.hash || "#/home").replace(/^#\/?/, "").split("/");
    var name = parts.shift() || "home";
    if ((name === "dump" || name === "sort" || name === "day") && !/^\d{4}$/.test(parts[0] || "")) parts = [mmdd(dt(todayTarget()))];
    if (!P[name]) { name = "home"; parts = []; }
    var r;
    try { r = P[name](parts); } catch (e) { r = { html: header("Ripple") + card("Something went wrong", "<p>" + esc(e.message) + "</p>" + link("/home", "Back home", "btn")) }; }
    app.innerHTML = r.html;
    window.scrollTo(0, 0);
    autoGrow();
    lastInk = null; mountInk();
    document.title = "Ripple - " + name.charAt(0).toUpperCase() + name.slice(1);
  }
  function autoGrow() {
    document.querySelectorAll("textarea:not(.dumpbox)").forEach(function (t) { t.style.height = "auto"; t.style.height = Math.max(t.scrollHeight, 44) + "px"; });
  }

  /* ---------- input binding ---------- */
  app.addEventListener("input", function (e) {
    var t = e.target;
    if (!t.dataset) return;
    if (t.dataset.k && (t.type === "text" || t.tagName === "TEXTAREA")) { set(t.dataset.k, t.value); if (t.tagName === "TEXTAREA" && !t.classList.contains("dumpbox")) autoGrow(); }
  });
  app.addEventListener("change", function (e) {
    var t = e.target;
    if (t.type === "checkbox" && t.dataset.k) set(t.dataset.k, t.checked);
    if (t.type === "radio" && t.dataset.radio) set(t.dataset.radio, t.value);
  });
  app.addEventListener("click", function (e) {
    var tg = e.target.closest("[data-toggle]");
    if (tg) { var k = tg.dataset.toggle, v = !get(k); set(k, v); tg.classList.toggle("on", v); return; }
    var rd = e.target.closest("input[type=radio]");
    if (rd && rd.dataset.radio && rd.dataset.was === "1") { set(rd.dataset.radio, ""); rd.checked = false; rd.dataset.was = ""; return; }
    if (rd) { document.querySelectorAll('input[data-radio="' + rd.dataset.radio + '"]').forEach(function (x) { x.dataset.was = ""; }); rd.dataset.was = "1"; }
    if (e.target.closest("[data-act=settings]")) { openSettings(); return; }
    if (e.target.closest("[data-act=back]")) { if (navIdx > 0) history.back(); return; }
    var ad = e.target.closest("[data-addrow]");
    if (ad) { var y0 = window.scrollY; set(ad.dataset.addrow, Math.min(60, (+ad.dataset.n || 5) + 1)); route(); window.scrollTo(0, y0); return; }
    var dl = e.target.closest("[data-delrow]");
    if (dl) {
      var drk = dl.dataset.delrow, di = +dl.dataset.i, dn = +dl.dataset.n, dw = rowWord[drk] || "bar";
      if (rowHasData(drk, di) && !window.confirm("Remove this " + dw + " and what is written in it?")) return;
      var y1 = window.scrollY; removeRow(drk, di, dn); route(); window.scrollTo(0, y1); return;
    }
    var bl = e.target.closest("[data-bell]");
    if (bl) { openReminder(bl.dataset.bell); return; }
  });

  /* ---------- theme ---------- */
  var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  function applyTheme() {
    var s = data.settings.theme, dark = s === "dark" || (s === "auto" && mq && mq.matches);
    document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute("content", dark ? "#1D181C" : "#FFF8EE");
  }
  if (mq && mq.addEventListener) mq.addEventListener("change", applyTheme);

  /* ---------- settings sheet ---------- */
  var deferredInstall = null;
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); deferredInstall = e; });
  function openSettings() {
    var s = document.createElement("div");
    s.className = "sheet";
    var th = data.settings.theme;
    s.innerHTML = '<div class="sheet-in" role="dialog" aria-label="Settings"><h2>Settings</h2>' +
      '<div class="minitabs">' + ["auto", "light", "dark"].map(function (x) { return '<button class="minitab' + (th === x ? " on" : "") + '" data-theme="' + x + '">' + x.charAt(0).toUpperCase() + x.slice(1) + "</button>"; }).join("") + "</div>" +
      '<button class="btn ghost" data-do="finger">Finger draws in pen mode: ' + (data.settings.finger !== false ? "On" : "Off") + "</button>" +
      (deferredInstall ? '<button class="btn ghost" data-do="install">Install Ripple on this device</button>' : "") +
      '<button class="btn ghost" data-do="export">Back up my planner (download file)</button>' +
      '<button class="btn ghost" data-do="import">Restore from a backup file</button>' +
      '<button class="btn ghost" data-do="erase">Erase everything on this device</button>' +
      '<button class="btn" data-do="close">Done</button><p class="note ctr" id="setmsg">Your planner is saved only on this device. Back up before clearing browser data or changing phones.</p>' +
      '<input type="file" id="impfile" accept="application/json,.json" hidden></div>';
    document.body.appendChild(s);
    function msg(t) { s.querySelector("#setmsg").textContent = t; }
    s.addEventListener("click", function (e) {
      if (e.target === s) return s.remove();
      var b = e.target.closest("button"); if (!b) return;
      if (b.dataset.theme) { data.settings.theme = b.dataset.theme; persist(); applyTheme(); s.querySelectorAll("[data-theme]").forEach(function (x) { x.classList.toggle("on", x === b); }); }
      var d = b.dataset["do"];
      if (d === "close") s.remove();
      if (d === "finger") { data.settings.finger = data.settings.finger === false; persist(); applyFinger(); b.textContent = "Finger draws in pen mode: " + (data.settings.finger !== false ? "On" : "Off"); msg(data.settings.finger !== false ? "A finger now draws in pen mode." : "A finger scrolls the page. A stylus or mouse draws."); }
      if (d === "install" && deferredInstall) { deferredInstall.prompt(); deferredInstall = null; s.remove(); }
      if (d === "export") {
        var blob = new Blob([JSON.stringify(data)], { type: "application/json" }), a = document.createElement("a");
        a.href = URL.createObjectURL(blob); a.download = "ripple-backup-" + new Date().toISOString().slice(0, 10) + ".json";
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000); msg("Backup downloaded.");
      }
      if (d === "import") s.querySelector("#impfile").click();
      if (d === "erase" && window.confirm("Erase everything you have written in Ripple on this device? This cannot be undone.")) {
        data = { v: {}, settings: data.settings }; localStorage.setItem(STORE_KEY, JSON.stringify(data)); s.remove(); route();
      }
    });
    s.querySelector("#impfile").addEventListener("change", function (e) {
      var f = e.target.files[0]; if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        try {
          var j = JSON.parse(rd.result);
          if (!j || typeof j.v !== "object") throw new Error("bad");
          data = { v: j.v, settings: j.settings || data.settings }; localStorage.setItem(STORE_KEY, JSON.stringify(data)); applyTheme(); applyHW(); if (window.__hwSync) window.__hwSync(); s.remove(); route();
        } catch (err) { msg("That file is not a Ripple backup."); }
      };
      rd.readAsText(f);
    });
  }

  /* ---------- handwriting side slide ---------- */
  var HW_FONTS = [
    { id: "default", name: "Planner", css: "", size: 1 },
    { id: "caveat", name: "Caveat", css: "HW Caveat", size: 1.3 },
    { id: "patrick", name: "Patrick Hand", css: "HW Patrick Hand", size: 1.05 },
    { id: "indie", name: "Indie Flower", css: "HW Indie Flower", size: 1 },
    { id: "kalam", name: "Kalam", css: "HW Kalam", size: 1 },
    { id: "shadows", name: "Shadows Into Light", css: "HW Shadows", size: 1.15 },
    { id: "reenie", name: "Reenie Beanie", css: "HW Reenie", size: 1.55 },
    { id: "handlee", name: "Handlee", css: "HW Handlee", size: 1.1 },
    { id: "gloria", name: "Gloria Hallelujah", css: "HW Gloria", size: 0.95 },
    { id: "architects", name: "Architects Daughter", css: "HW Architects", size: 1.05 }
  ];
  var HW_PRESET = { h: 12, s: 0.7, v: 0.85 };
  function hsv2hex(h, s, v) {
    var f = function (n) { var k = (n + h / 60) % 6, x = v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); return Math.round(x * 255); };
    return "#" + [f(5), f(3), f(1)].map(function (x) { return (x < 16 ? "0" : "") + x.toString(16); }).join("");
  }
  function hwState() { if (!data.settings.hw) data.settings.hw = { font: "default", color: null }; return data.settings.hw; }
  function applyHW() {
    var st = hwState(), f = HW_FONTS.filter(function (x) { return x.id === st.font; })[0] || HW_FONTS[0], r = document.documentElement.style;
    if (f.css) { r.setProperty("--hw-font", '"' + f.css + '"'); r.setProperty("--hw-size", f.size); } else { r.removeProperty("--hw-font"); r.removeProperty("--hw-size"); }
    if (st.color) { r.setProperty("--hw-color", hsv2hex(st.color.h, st.color.s, st.color.v)); } else { r.removeProperty("--hw-color"); }
    document.documentElement.classList.toggle("hw-on", !!(f.css || st.color));
  }
  function buildHW() {
    var tab = document.createElement("button");
    tab.className = "hw-tab"; tab.setAttribute("aria-label", "Handwriting"); tab.setAttribute("aria-expanded", "false");
    tab.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l4-1 11-11a2.1 2.1 0 0 0-3-3L5 16z"/><path d="M14 7l3 3"/></svg>';
    var tabHome = document.createElement("button");
    tabHome.className = "hw-tab hw-tab-home"; tabHome.setAttribute("aria-label", "Home slide"); tabHome.setAttribute("aria-expanded", "false");
    tabHome.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/></svg>';
    var p = document.createElement("aside");
    p.className = "hw-panel"; p.setAttribute("aria-label", "Handwriting"); p.setAttribute("aria-hidden", "true");
    p.innerHTML = '<div class="hw-top"><div class="hw-seg" role="tablist"><button class="hw-sg" role="tab" data-slide="0">Home</button><button class="hw-sg" role="tab" data-slide="1">Writing</button></div><button class="hw-x" aria-label="Close">&times;</button></div>' +
      '<div class="hw-view"><div class="hw-track"><section class="hw-slide hw-home" aria-label="Home"></section><section class="hw-slide hw-write" aria-label="Handwriting">' +
      '<div class="hw-lbl hw-first">Style</div>' +
      '<div class="hw-fonts" role="radiogroup" aria-label="Handwriting style">' + HW_FONTS.map(function (f) {
        return '<button class="hw-f" role="radio" data-font="' + f.id + '"' + (f.css ? ' style="font-family:\'' + f.css + '\';font-size:' + (19 * Math.min(f.size, 1.3)) + 'px"' : "") + ">" + f.name + "</button>";
      }).join("") + "</div>" +
      '<div class="hw-lbl">Write with</div>' +
      '<div class="hw-modes" role="radiogroup" aria-label="Write with"><button class="hw-m" role="radio" data-mode="type">' + svg("keyboard", 'width="20" height="20"') + 'Keyboard</button><button class="hw-m" role="radio" data-mode="pen">' + svg("pen", 'width="20" height="20"') + 'Pen</button></div>' +
      '<div class="hw-tools" role="radiogroup" aria-label="Pen type">' +
        [["fine", "Fine", "1.5"], ["med", "Medium", "3"], ["thick", "Thick", "6"], ["hl", "Highlighter", "hl"]].map(function (t) {
          return '<button class="hw-t" role="radio" data-tool="' + t[0] + '"><i class="hw-ln' + (t[2] === "hl" ? " hl" : "") + '"' + (t[2] === "hl" ? "" : ' style="height:' + t[2] + 'px"') + "></i>" + t[1] + "</button>";
        }).join("") +
        '<button class="hw-t" role="radio" data-tool="erase">' + svg("eraser", 'width="18" height="18"') + "Eraser</button>" +
        '<button class="hw-t hw-clr" data-ink="clear" aria-label="Clear the slot you last wrote in">' + svg("x", 'width="16" height="16"') + "Clear slot</button></div>" +
      '<p class="hw-hint" id="hwhint"></p>' +
      '<div class="hw-lbl">Colour</div>' +
      '<div class="hw-wheel" role="slider" aria-label="Colour wheel" tabindex="0"><i class="hw-dot"></i></div>' +
      '<div class="hw-swatches"><button class="hw-bw" data-bw="black" aria-label="Black"><i style="background:#000"></i>Black</button><button class="hw-bw" data-bw="white" aria-label="White"><i style="background:#fff"></i>White</button></div>' +
      '<div class="hw-prev"><span class="hw-sw"></span><span class="hw-sample">The quick brown fox</span></div></section></div></div>';
    /* the dock holds both edge tabs and the panel. While you pinch-zoom the page it follows the visible area at its normal size, so the side bars stay with you. */
    var dock = document.createElement("div"); dock.id = "hwdock";
    dock.appendChild(tab); dock.appendChild(tabHome); dock.appendChild(p); document.body.appendChild(dock);
    (function trackZoom() {
      var vv = window.visualViewport; if (!vv) return;
      function f() {
        var s = vv.scale || 1;
        dock.style.transform = s > 1.01 ? "translate(" + vv.offsetLeft + "px," + vv.offsetTop + "px) scale(" + (1 / s) + ")" : "";
      }
      vv.addEventListener("resize", f); vv.addEventListener("scroll", f); f();
      window.__hwZoom = f;
    })();
    var track = p.querySelector(".hw-track"), homeSlide = p.querySelector(".hw-home"), writeSlide = p.querySelector(".hw-write"), curSlide = 0;
    function show(i) {
      curSlide = i; track.style.transform = "translateX(" + (-50 * i) + "%)";
      p.querySelectorAll(".hw-sg").forEach(function (b) { var on = +b.dataset.slide === i; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
      if (i === 0) { writeSlide.setAttribute("inert", ""); homeSlide.removeAttribute("inert"); } else { homeSlide.setAttribute("inert", ""); writeSlide.removeAttribute("inert"); }
    }
    var wheel = p.querySelector(".hw-wheel"), dot = p.querySelector(".hw-dot"), sw = p.querySelector(".hw-sw"), smp = p.querySelector(".hw-sample");
    function open(o, slide) {
      if (o) { homeSlide.innerHTML = homeInner(true); show(slide === undefined ? curSlide : slide); }
      p.classList.toggle("open", o); tab.classList.toggle("hide", o); tabHome.classList.toggle("hide", o);
      tab.setAttribute("aria-expanded", o ? "true" : "false"); tabHome.setAttribute("aria-expanded", o ? "true" : "false"); p.setAttribute("aria-hidden", o ? "false" : "true");
    }
    function sync() {
      var st = hwState(), c = st.color || HW_PRESET, hex = hsv2hex(c.h, c.s, c.v), a = c.h * Math.PI / 180, r = c.s * 50;
      p.querySelectorAll(".hw-f").forEach(function (b) { var on = b.dataset.font === st.font; b.classList.toggle("on", on); b.setAttribute("aria-checked", on); });
      p.querySelectorAll(".hw-m").forEach(function (b) { var on = (b.dataset.mode === "pen") === penMode(); b.classList.toggle("on", on); b.setAttribute("aria-checked", on); });
      var tl = toolId();
      p.querySelectorAll(".hw-t[data-tool]").forEach(function (b) { var on = b.dataset.tool === tl; b.classList.toggle("on", on); b.setAttribute("aria-checked", on); b.disabled = !penMode(); });
      p.querySelectorAll(".hw-clr").forEach(function (b) { b.disabled = !penMode(); });
      p.querySelectorAll(".hw-bw").forEach(function (b) { var on = !!st.color && st.color.s === 0 && st.color.v === (b.dataset.bw === "white" ? 1 : 0); b.classList.toggle("on", on); });
      p.querySelector("#hwhint").textContent = penMode() ? (tl === "erase" ? "Drag over your writing to erase it." : "Pick a pen, then write in any slot.") : "Pick Pen to write by hand. The pens and eraser work in Pen mode.";
      dot.style.left = (50 + Math.sin(a) * r) + "%"; dot.style.top = (50 - Math.cos(a) * r) + "%"; dot.style.background = hex;
      dot.style.opacity = st.color ? 1 : 0.45;
      sw.style.background = st.color ? hex : "var(--ink)";
      var f = HW_FONTS.filter(function (x) { return x.id === st.font; })[0] || HW_FONTS[0];
      smp.style.fontFamily = f.css ? "'" + f.css + "'" : "inherit"; smp.style.color = st.color ? hex : "var(--ink)";
    }
    function pick(e) {
      var b = wheel.getBoundingClientRect(), R = b.width / 2, dx = e.clientX - (b.left + R), dy = e.clientY - (b.top + R);
      var h = (Math.atan2(dx, -dy) * 180 / Math.PI + 360) % 360, s = Math.min(1, Math.sqrt(dx * dx + dy * dy) / R), st = hwState();
      st.color = { h: Math.round(h), s: Math.round(s * 100) / 100, v: 1 };   /* full brightness; black and white have their own boxes */
      applyHW(); sync(); persist();
    }
    wheel.addEventListener("pointerdown", function (e) { wheel.setPointerCapture(e.pointerId); wheel.dataset.drag = "1"; pick(e); e.preventDefault(); });
    wheel.addEventListener("pointermove", function (e) { if (wheel.dataset.drag) pick(e); });
    wheel.addEventListener("pointerup", function () { wheel.dataset.drag = ""; });
    wheel.addEventListener("pointercancel", function () { wheel.dataset.drag = ""; });
    p.addEventListener("click", function (e) {
      if (e.target.closest("a")) { open(false); return; }
      var b = e.target.closest("button"); if (!b) return;
      if (b.classList.contains("hw-sg")) { show(+b.dataset.slide); return; }
      if (b.classList.contains("hw-x")) open(false);
      if (b.dataset.mode) { data.settings.mode = b.dataset.mode; persist(); mountInk(); sync(); return; }
      if (b.dataset.tool) { data.settings.tool = b.dataset.tool; persist(); sync(); return; }
      if (b.dataset.bw) { hwState().color = { h: 0, s: 0, v: b.dataset.bw === "white" ? 1 : 0 }; applyHW(); sync(); persist(); return; }
      if (b.dataset.ink) { inkAction(b.dataset.ink); return; }
      if (b.dataset.font) { hwState().font = b.dataset.font; applyHW(); sync(); persist(); autoGrow(); }
    });
    /* tapping anywhere off the panel slides it back in */
    function offTap(e) { if (p.classList.contains("open") && !p.contains(e.target) && !e.target.closest(".hw-tab")) open(false); }
    document.addEventListener("pointerdown", offTap, true);
    tab.addEventListener("click", function () { open(true, 1); });
    tabHome.addEventListener("click", function () { open(true, 0); });
    /* thumb swipe: drag in from the left edge to open, drag left on the slide to close. Only horizontal drags count; vertical stays scroll. */
    var sw0 = null;
    function endSwipe() { sw0 = null; p.style.transition = ""; p.style.transform = ""; p.style.visibility = ""; }
    document.addEventListener("touchstart", function (e) {
      if (e.touches.length !== 1) { sw0 = null; return; }
      var t = e.touches[0], isOpen = p.classList.contains("open"), mode = null;
      if (!isOpen && t.clientX <= 24) mode = "open";
      else if (isOpen && p.contains(e.target) && !e.target.closest(".hw-wheel, input[type=range]")) mode = "close";
      if (!mode) { sw0 = null; return; }
      sw0 = { mode: mode, x: t.clientX, y: t.clientY, drag: false, dx: 0 };
    }, { passive: true });
    document.addEventListener("touchmove", function (e) {
      if (!sw0) return;
      var t = e.touches[0], dx = t.clientX - sw0.x, dy = t.clientY - sw0.y, W = p.offsetWidth || 270;
      if (!sw0.drag) {
        if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { sw0 = null; return; }
        if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) { sw0.drag = true; if (sw0.mode === "open") { homeSlide.innerHTML = homeInner(true); show(curSlide); } }
        else return;
      }
      sw0.dx = dx;
      var x = sw0.mode === "open" ? Math.min(0, Math.max(-W, -W + dx)) : Math.min(0, Math.max(-W, dx));
      p.style.transition = "none"; p.style.visibility = "visible"; p.style.transform = "translateX(" + x + "px)";
    }, { passive: true });
    document.addEventListener("touchend", function () {
      if (!sw0) return;
      var s = sw0, W = p.offsetWidth || 270; endSwipe();
      if (!s.drag) return;
      if (s.mode === "open") open(s.dx > W * 0.3); else open(!(s.dx < -W * 0.25));
    });
    document.addEventListener("touchcancel", function () { if (sw0 && sw0.drag) { var m = sw0.mode; endSwipe(); open(m === "close"); } else sw0 = null; });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") open(false); });
    window.__hwSync = sync;
    sync();
  }

  /* ---------- boot ---------- */
  function applyFinger() { document.documentElement.classList.toggle("finger", data.settings.finger !== false); }
  applyHW();
  applyFinger();
  buildHW();
  applyTheme();
  startSplash();
  window.addEventListener("hashchange", route);
  route();
  setTimeout(dueReminders, 800);
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(function () {});
})();
