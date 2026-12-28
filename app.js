/* Ripple - Brain Dump & Reset Planner 2027. Offline-first, data stays on this device. */
(function () {
  "use strict";
  var YEAR = 2027;
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var DOW = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  var DAY = 86400000;
  var STORE_KEY = "ripple.v1";
  var accounts = !!(window.BBAccount && window.BBAccount.on);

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
    if (window.BBAccount) window.BBAccount.touched(k);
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
  /* a writing box with a drag handle under it. The handle sits outside the slot, so the ink layer is not covered. */
  function G(k, rows, ph, cls) { return A(k, rows, ph, "", "sizable" + (cls ? " " + cls : "")) + '<button type="button" class="grip" aria-label="Drag up or down to resize this box"></button>'; }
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
    [["day", "Today"], ["sort", "Sort"], ["dump", "Dump"]].forEach(function (x) { h += '<a class="minitab' + (cur === x[0] ? " on" : "") + '" href="#/' + x[0] + "/" + md + '">' + x[1] + "</a>"; });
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
    h += card("Appointments", G("appt:" + m, 5, "Dates, times, places"), "t-month");
    h += '<div class="grid2">' + card("Focus", G("focus:" + m, 3, ""), "t-month") + card("Let it go", G("let:" + m, 3, ""), "t-month") + "</div>";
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
    h += '<section class="card one"><div class="row optname"><h2>Must-do</h2>' + C("done:" + md) + "</div>" + G("must:" + md, 8, "The one thing", "tall xtall") + "</section>";
    /* Optional 1 and 2 are now one slot; anything already typed in the old Optional 2 folds into it */
    var ok = "o:" + md + ":1", ok1 = "o:" + md + ":2", ok2 = "o2:" + md + ":1";
    [ok1, ok2].forEach(function (old) { if (get(old)) { set(ok, (get(ok) ? get(ok) + "\n" : "") + get(old)); set(old, ""); } });
    h += '<section class="card t-day"><div class="row optname"><h2>Optional task</h2>' + C("od:" + md + ":1") + "</div>" + G(ok, 8, "", "tall xtall") + "</section>";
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
    h += card("Next week's one thing", G(k + ":one", 3, "What matters most next week?"), "one");
    h += '<div class="grid2">' + card("Wins", G(k + ":wins", 5), "t-reflect") + card("Let go", G(k + ":let", 5), "t-reflect") + "</div>";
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
  function autoGrow() { document.querySelectorAll("textarea:not(.dumpbox)").forEach(fit); }

  /* ---------- boxes you can drag taller or shorter ---------- */
  var MINH = 56;   /* room for the reminder bell and its time */
  function sizes() { return data.settings.sizes || (data.settings.sizes = {}); }   /* per device, like the other settings */
  function inkBottom(sl) {   /* lowest point of the pen writing in this box, in screen pixels */
    var low = 0;
    (get("ink:" + sl.dataset.slot) || []).forEach(function (s) { s.p.forEach(function (p) { if (p[1] > low) low = p[1]; }); });
    return low ? Math.ceil(low * sl.clientWidth / 1000) + 6 : 0;
  }
  function fit(t) {
    var sl = t.closest(".slot.sizable"), y = window.scrollY, want, ink;
    if (!sl) { t.style.height = "auto"; t.style.height = Math.max(t.scrollHeight, 44) + "px"; return; }
    want = sizes()[sl.dataset.slot]; ink = inkBottom(sl);
    sl.style.minHeight = t.style.minHeight = want ? "0" : "";
    if (want) { t.style.height = "0px"; t.style.height = Math.max(MINH, want, t.scrollHeight, ink) + "px"; }
    else {
      t.style.height = "auto"; t.style.height = Math.max(t.scrollHeight, 44) + "px";
      if (ink > t.offsetHeight) t.style.height = ink + "px";
    }
    if (window.scrollY !== y) window.scrollTo(0, y);
  }
  /* typed text and pen writing set the lowest a box can go, so nothing is ever hidden */
  function resizeBox(grip, h) {
    var sl = grip.previousElementSibling, t = sl.querySelector("textarea"), k = sl.dataset.slot;
    sizes()[k] = Math.round(Math.max(MINH, h)); fit(t);
    sizes()[k] = t.offsetHeight; persist();
  }
  var drag = null;
  app.addEventListener("pointerdown", function (e) {
    var g = e.target.closest(".grip"); if (!g || drag || (e.pointerType === "mouse" && e.button !== 0)) return;
    drag = { g: g, id: e.pointerId, y: e.clientY, h: g.previousElementSibling.offsetHeight };
    try { g.setPointerCapture(e.pointerId); } catch (x) {}
    e.preventDefault();
  });
  app.addEventListener("pointermove", function (e) {
    if (!drag || e.pointerId !== drag.id || e.clientY === drag.y && !drag.moved) return;
    drag.moved = true; resizeBox(drag.g, drag.h + e.clientY - drag.y); e.preventDefault();
  });
  function dragEnd(e) { if (drag && e.pointerId === drag.id) drag = null; }
  app.addEventListener("pointerup", dragEnd); app.addEventListener("pointercancel", dragEnd);
  app.addEventListener("keydown", function (e) {
    var g = e.target.closest(".grip"); if (!g || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
    resizeBox(g, g.previousElementSibling.offsetHeight + (e.key === "ArrowDown" ? 24 : -24)); e.preventDefault();
  });
  window.addEventListener("resize", autoGrow);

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
      '<button class="btn ghost" data-do="erase">' + (accounts ? "Erase all my writing" : "Erase everything on this device") + "</button>" +
      (accounts ? '<button class="btn ghost" data-do="logout">Log out</button><p class="note ctr">Logged in as ' + esc(window.BBAccount.email()) + ". " + esc(window.BBAccount.status()) + "</p>" : "") +
      '<button class="btn" data-do="close">Done</button><p class="note ctr" id="setmsg">' + (accounts ? "Your writing is saved to your account and syncs between your devices." : "Your planner is saved only on this device. Back up before clearing browser data or changing phones.") + '</p>' +
      '<input type="file" id="impfile" accept="application/json,.json" hidden></div>';
    document.body.appendChild(s);
    function msg(t) { s.querySelector("#setmsg").textContent = t; }
    s.addEventListener("click", function (e) {
      if (e.target === s) return s.remove();
      var b = e.target.closest("button"); if (!b) return;
      if (b.dataset.theme) { data.settings.theme = b.dataset.theme; persist(); applyTheme(); s.querySelectorAll("[data-theme]").forEach(function (x) { x.classList.toggle("on", x === b); }); }
      var d = b.dataset["do"];
      if (d === "close") s.remove();
      if (d === "logout") { s.remove(); window.BBAccount.logOut(); }
      if (d === "finger") { data.settings.finger = data.settings.finger === false; persist(); applyFinger(); b.textContent = "Finger draws in pen mode: " + (data.settings.finger !== false ? "On" : "Off"); msg(data.settings.finger !== false ? "A finger now draws in pen mode." : "A finger scrolls the page. A stylus or mouse draws."); }
      if (d === "install" && deferredInstall) { deferredInstall.prompt(); deferredInstall = null; s.remove(); }
      if (d === "export") {
        var blob = new Blob([JSON.stringify(data)], { type: "application/json" }), a = document.createElement("a");
        a.href = URL.createObjectURL(blob); a.download = "ripple-backup-" + new Date().toISOString().slice(0, 10) + ".json";
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000); msg("Backup downloaded.");
      }
      if (d === "import") s.querySelector("#impfile").click();
      if (d === "erase" && window.confirm(accounts ? "Erase everything you have written? It will be erased from your account and all your devices. This cannot be undone." : "Erase everything you have written in Ripple on this device? This cannot be undone.")) {
        var gone = Object.keys(data.v); data = { v: {}, settings: data.settings }; if (accounts) gone.forEach(window.BBAccount.touched); localStorage.setItem(STORE_KEY, JSON.stringify(data)); s.remove(); route();
      }
    });
    s.querySelector("#impfile").addEventListener("change", function (e) {
      var f = e.target.files[0]; if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        try {
          var j = JSON.parse(rd.result);
          if (!j || typeof j.v !== "object") throw new Error("bad");
          var had = Object.keys(data.v); data = { v: j.v, settings: j.settings || data.settings }; if (accounts) had.concat(Object.keys(j.v)).forEach(window.BBAccount.touched); localStorage.setItem(STORE_KEY, JSON.stringify(data)); applyTheme(); applyHW(); if (window.__hwSync) window.__hwSync(); s.remove(); route();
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

  /* ---------- access code (one per buyer), used only while accounts are switched off ---------- */
  /* Only fingerprints of the codes are published here, never the codes themselves. */
  var CODE_SALT = "blushed-balance-ripple-v1";
  var CODE_HASHES = "0091ccec226ef5601cad1779e17d6191 01b5bf7bf08c6e7d8202a73f17173d75 02b4e316884c5584866fda2bca462182 02b9c25c8d84dea48c4728c1baef6425 02d9c6488c5069146a65d5ba18d23b1d 02f1ec82d451c3cd0d2e55ea25b36ac0 038e2e18305da35f282109e785c233f5 03a0904268a1c6d068830d0d9b3af293 0436894f61c07ae0fcad8484f85b446d 045844923e0285803d0e36695f49a1d3 04cb7df729bb9cbbef02f47e3643464f 05276da14a4b09875f182b1bc68138da 05eddb9a1b15c6ddaa152610cedc0800 0605e20a24335afe232688d25e92ac25 064326859c247eaf8275d1e59f1d2505 0662bd60c7fffaecb6ca98ba152059fb 072c9974a124383581e2d1dadd235e16 084e92bfae42513e758368abf3658812 0a9dbb3da1ff06b9298f30799a81dbff 0ac636bc4ff65097f05a00b957927514 0b7c305e9dd79d91ff905d055474f678 0bafb13d221b094884e87b2ef76975fb 0c2fd08589e589d258431529a7d9a47e 0e32dd8108a458743a30f9a724ce1cda 0e95aad68873439757a3d82f8be9fe0f 0f041a4fc74c9d64fa4114c6e75ef9e2 1088601c8b0891303cce979e653aa6ca 10aa7ebcdad2d4ea5e127b5846129bba 10bd3974d9792626bb8a436f15214a4e 10d5c4b08e71d99ed174a1ff4c743ed9 114d95f6b0212690bea253c738467737 11553a04dc249f51d43a3e6efb1d65a3 1182f18b824918308baabeedaf690e02 11f1547e3851a2f348b12a4a023eb9e2 12062d0a41287d5714c8ec1503a5f28f 1215df1d26021b6a47b13d35ebcc4e05 1243f3ee41567a98ba13d41b823825fa 1271d3fa0319b1a770b65e04f4b7d7e2 127dddc6a59d6b50977f251a465670e5 131954bb5048d5fa18ecde05d88ad28e 133aa5990f2467b211023a3395f1d022 13953ebb75f897d2735df6434ab9947a 13a0df88c5668c5541387c51be1e4c6c 14791f5367678e51424ab062e8c34567 1538204d7ffb89fd65bbbb357eeba9f8 15cccf3e63f308310b0fc48ab1a560c1 16087be90c2b79386fecbfb73962a5ab 1653ee89c443914601812539a66f7fe6 16709f372754054561bbe0d4ee07d2c7 16c40aa51531360b13e6b1fefac10494 171eae6c70461486d17afdf319ade8cb 17a913ef13eef832e7eb3d3ad8d9a112 17adca2d4fef272381d57d677195fa25 185595fd18caaba23600bec25c61d56b 19263a228e31886372730142baa6e2b4 1a829cd10cd826a78335bc43be5c4162 1c45d8dea41f36089ce9b617f9a72ef0 1cf4c0b017bb973e7713031c3b69058f 1e751226329db72438f5d66d2c825299 1f44e067e652f7afe067dd4582dc52db 1f59d93120b7d4eab9baf7ed410bd840 1f658180bbe452dfbbf785ae3f21380b 1ff02ecfe6d59de6a6f6b424b6f77e38 202bd5dac40c13982e9f8f34bea84116 20b65e8abbfbdf02bf5e128947bbdf6f 219b24723bc9ca7347b4ee8eaa061082 21b34d5af39d35b4b7b8c4d963c614bb 22ba984c086e00fc3a44ba0ccdd1531f 23028148c9b5fa4d1deb6364669a6d0e 2404580158ceab680ce505917edc0434 241f6745c1a9d5e3478e9a0a51aefd11 243a1185f37abde04dbede909af9f026 250f214f22108dfa42ad8b57bacb9bc5 252e76058e1bba901920d46e72ef1086 26a2cd3f38364be5479ffc11bf5f9e37 26bb4b1dc68c65ddf3a6bd49de1ef042 2840ef1f7786e58527d56754d808c023 28e6a50583d915c1985c2bcaa683efa8 290007a1521fe2423c1e478ecf9ac220 2923bff554e372066ba626fd08cbbccc 2982d7dce15a6e5d8a63be5e4e9a2702 29c97bb82d28dc81243e3096be9fcbee 2aaa11e13176df79eac3dac7d26a0998 2ac060e1dc6c881b36b8bb8034bb65a8 2b1e4d31d9702497faf8f56d02127242 2cd2f8c3e5449a17708f18f43800f636 2d68a12af43bb19fc329b4874f1dcfa7 2ecc3af24232d6567181882c7182f900 2f1ce68da2f37d2aac32e605a110ee1e 2faf7b9b98c95e472e8e8d61b25c2dd0 307e88fcb30849b97aaa8115c0dd2f3c 319110266e7c699538734756bb182d22 31e1fcd72364fa9b66fb6bd51ebbdb2c 338041ed222008f5ce4bae78e7654834 341b5177b93fa385c5e52ed71d22de11 35cf900da28a98ac61220e928ae57dc2 36ca45686d1b3dd007549197374b8d2b 3863504aa53a33ed6fece81423b20258 38b6227d501e5f927c3c91e7dcbc8533 38d5f63a30312d40199aed8b3f193c2f 3973c469fc388c7df3b264ef3c714a4e 39b1c70d093c6fd4a4402bcfd9dfa9a7 39c2093d82db714248b0bab025ef9d98 3aa0e870a3b105bd2a4e2b2853461098 3ac09a3302b5e9bd4a9e29798408e516 3b8a709c0469ca8c3c3dc4d481d58dbd 3ba4fb91b270476b4a9eb368ce53d1db 3cfb1112b3f4e9e0df8346ec8c2725f0 3d46453d5e34d6d17f73eb28d4729ca2 3d963ccf1be5a919cbe73acf27265669 3e35f073b59478824c5b8dcfaf29c60f 3e6a94d7cd6360ae44edf1c65b757998 3fac397676e0920cb7c2406c1c898a0b 40e3735826dc51154c07c5ca41b78bce 4163158c1636f153558287445bdffb53 416e4034691e468968f0ef34c2500719 428698094a7e2d773d7229941aff56c1 42ec43c83be82c5e2ec347a00293645b 4442fd760f3b526df0424af5fcdf52aa 44770b3965b92932f69da246fec26c7c 459eb779ca868584029d8c8546ed0e9c 45e0dd07b08546ae045b60150528a8ae 466f294b4fdb968295fad64ea6b359cf 467854791342ded2dbb4d2964a12ebc6 471eb5a49441bd9e8104263b1c5d0388 472da242f1497a373357ac8d4a786882 474209a6e4a9285b4df89c0633a242f2 47f1b69e84709cd33b7241104586a00e 4883bc5bbe4b7c36859d0183a433c7da 48937916d58b3b779960d33172278ac7 49343453f41ec186598728dd049b538b 4a7a88c4a30827424d8d1c014e444bd2 4b4176246a05b7f11414786cbefdb894 4befa71d0f2e118c5673b8d408468953 4c3e89aa203ad2734e76bc22ade8636a 4d8abb6ff970472be17f20fbb3df9ef7 4e0037122c6e098ce6fe7162c1cea47e 4e08239f5ae7d3aa9f6e85aa241954a4 4f38ce18591f39abc1221ece7764d91e 4fc10d8bfb7678d36804dba9310b9ff3 50505106c4e22b621b913648e2e224fc 506bcab74583aa846f60d7730aa3b306 5090b456113dea9c9dce37550f5fba9c 50948e8c712133fb5bc636fc4ab5a4e3 50a8c538a27831176a8a9330d2dfbba0 50faa0d3adddcf86ef00cae83f3fa280 517195f01d2d4071962e3a15b06f2128 5196648abaf7f59c43055d4fa1644370 51e75c9b2053fac2f5c75fed85bdcb21 52270d3581b9ed89d8b54578391e8c88 5387dbd80789ddb1a8da55742e6e8931 53de35f584af22334ee9a3593d16abb6 541785a0fa81550fe95fb50a0b26e0a0 549050065f672b0d1ccd614d1b70b767 54afae7a7245c4c70c9a63d13d848507 5546980ff45750972a8dfcc1945909d2 554b9ecb706fb5afcd366a42a0752fb1 55e6c42009bcb00411a3b17694d996c0 55efc23cf0eba4ef0264080331466af4 56ff71d0c4ac42ffca47be1e5f13dc13 57b9f068ae942832834a8e54e4a15de1 584d178a87e981696d07c00023cf5a36 5884636c19f4095b06aac3e007663ca9 58b56cdf5c62973549d6703d4f7b3618 58bea46d3d5a171e782e0fe9a926b56b 59da670282b6e917632b3bba21728b7f 59e466df4d336ccffcdac9a6552b9a84 5ab4be661282bcedfc806575621d128d 5b3c0874988d4e2eeb0950322adcaf14 5c460da5d859d2407d9a6c88b0db586b 5c518dbda2d70ab0d105b55ad5d9cd84 5cce5f79288e7e6f3806752ebcd27c24 5ced305b8df2a6746d1fc7bd143df0b5 5d24dba9021e4d76226ed2b787ec6491 5d9d8c4bb106383045f545f003dc501c 5dcd0731ec839718f47652bc98202cc0 5e7f47a9eead707de2c7f71fcd76796f 5ea8c1211ffd5eb71372d8d226f4beb1 5edfe6f96b80700111391874d4e6cd35 601452c21266d2705767f585d7ed51c0 606650a7c166fdda25c06e8228739f32 613dfda3fa2aa7cd3e838b1708d969f8 6151489cdfabf44e3dc9e88692ca8ce5 618648489c1361a60b280610f2bbea11 622d80e1317a03faf17be7e128295aa7 6235e875e918689c4a45c8220aa02657 62f744f213d7aa996f523ab4ed9a70c5 636f3be979a19213465750ce60bea098 63ccbb737c8256796876e352aabe9ad1 6421d23f11bdc02ce50ef617f8e4c91d 646b934a21f09a5f47328cd6f764b5cc 6513bdad951e349e68c25b0d7c76fbe9 65827aedecfd803b382d3953b914d05e 65fd6edc6876a24fa51d27f3a2aa6866 661567d17c1ee93fd10ccda0185098c2 6671ed1f307a9a74bffb67e6b74b2b60 6676e2f426cee2011c8db3e669bd0c43 66ac6417b1d4a37a7aca051cfbaa128c 66c7dc005053ac2790b66c25ed9ec30f 6877bd4b72baebe047109dcf42e931d3 68caa79ee79a0c652aa03d88ac72101f 69e207ea5b3a0add066bf6bf3f02526b 6a045eb7a328ce2c9ff3e8554e59e2bb 6d5687de9dd10487bd6066176cc18a5f 6e798b8cc17b3c9305606bbb376e81e5 6f110d2fd4b73c26bf36a61e22573b8d 6f2ea5c2ddb5fa4d2045e0fbf89de863 6fcd1e7c103939712b480784c634e7c2 701947e06eb50a59d04b97e294470493 7076477683306b54da380591312ae4c3 7121d2d18433e6b6f97807d49b1f4a3b 71e266487bd41a1cee3556493ef15b05 721ba526ef7cae436e9597fbee45b0d2 72231ce721e52149f24615957c50a4cf 73a5eba327bf83b87917068258f725b1 73ea2d919a4eaa837f394d9498cf365b 741b275d7543202a62d233225f6fa925 7528883ffe2cd3e6fc9a5d1964cb5034 756d3c74009af449ee0335a69186c7ac 7580ad63901a2118e67c9efd479e41f5 75ca3516a79adea6dd992c09f248275a 76246337a64f11c00ff98633cc9b3bca 7661a7b36d78d399d0fa47ed2d986fb6 7682183aa34bdf364298f1f3003d0496 7b3994d26cc3c5ab2a48c431cb738f0a 7c489f747ce886dd50e27ab14896316d 7c93d0752304fe8da73601c540c3d486 7cae245a1d66bc0edf452cc3026f5dbd 7cd36b8c9f688d5cb89b9fb2159aa9bc 7d6b50c19717b6e469f3ad57c1e2d74e 7e5f65c449921bf8a3ca97f29941c820 7ecc8c0cec4f7625bfbaf3e7e19845bc 7edea7f119ab7edbdfca3dd377526772 7f8dddfbcc8dd893c66b08370471ad67 7faa519a706b3546f1ea0dda09c51fb9 7fd4b77faa5b2ea13f66d126f937c993 80679d603a576d71def5ba9ad945493f 807d3ffabe09ea76475239d97653531e 80b51f6aeb1c5488474cb7b4893341c5 83271b97d9f119853a3525eed290f48a 833c9aa0b3729387f9979938c329f3f1 83d0c16efab6852a737d03a9e73c9491 83f0e813209f2634ce25916e02907231 84106fe1a5205cc2b114f4cf74ed9c90 844793240c1bd18a5f501c726e838b4b 8574aa20ac78e413602d6631b26f61d0 863c5f2b0b52ceac9e8afff8fef8cb8f 865b84de436481559b12d8aa06d2045c 867d41a2cbeee61e923c1919dabf89a5 86bbd1359756648c90af38a82c04352b 87c706be40703ab2b79643267e82a493 88cbe94fe14a5b0356e20a1baf01e11a 88cfb07a381a08b24f7b6dd4dbf90f1b 8a5925727499f2f8dd10eae400aaa3b8 8bf5d3a483e1a688d80ae5da1874285a 8c3b85dad500082d5747472a17a49fd0 8c6fe1add6cfae97d3ed55e3e7e735f9 8d197e2cf4dd8eab2080d8ff3a2cf83d 8d4de09e0dd4c231b8eed95c570ad853 8d97eb473aa1d61f02a16ce5351f3619 8db2ce5a1734629c0b62d1cadd8cdb04 8dda4814e910f528a3e3edfe5797b3ec 8de45ff4cbb41508b306ec6e77170d2d 8e2e2f9f4b4895940451358ce992f9bc 8e7d09cffe3f00ab538353916c60bd5d 8e824f710047a1923ccb792d0681ecce 8eb600cc31cf242f659eb4b3491a7192 8f080fd00ad2a9200daac8b48ee2859c 901c719f421630c045890d8d07e49619 90496657f07a66ffbc64dbe048b83f7b 906529e98c097afd37c518fe0222a6c7 90d705902fb727e80e875a3dc7de19cf 91e2e6c4df5f01509a30fb869d3e46fd 924bd8bbc5fa39e72286a06221e1994b 9257eabedc34f8b0f062e0ffa25c8159 9271241762a625df7728de299578acfb 93dd21f17d8e9d6639ae3214e7f518da 93f9eb421aa108348e3e720dd9346ea2 9415d5f416e0425377114d5ce7738b12 943a9447791ce197e8e0999bf8344b20 95059d485434ccd0d30688cc7b2214b9 954a2383ac7fb75864512b8c46f7f8c8 954f9565b628598494c0ee17103d3981 975fe3b48047f095023e94cd6a129087 98240228b3218150d4fa7ee2fb8aba8a 988e5bcb1e39d888c5d246823b6baebb 98e956b0982e4a354175c4c96b451397 99126fff2be46adf70d0358ae59ac6d8 997c7e826fd445b37b268d9068b0d3fd 9a2ba5facb743764b0fc6cdad9c02ce1 9a47af400f18661ae51bc0b4ed3a2c32 9a87de66b7ec5a5952cc493c7e345786 9ac92faa3adca1b185ca77660270f11e 9b0bd568c3410c39c6fdeaad04519ce8 9b36ae91e30538c6d2b5c03881cc7ad6 9b565ce1dc326fc245904371cc86b166 9bcfc2dd1977e01a1ba7c3f12455a6b5 9c2ba75ddd53a1bfcfb9b94f20951160 9dd2afbc538447c934a8037d9c362eaa 9dd6362fe948702c251444710224b9f7 9eaa534925aa59b833bd69957fcdd59b 9ef218874a7afc3c37c7bc7ac7839241 9f95148270835eea4194bc4884c11639 9fecfebdaacae073821c119845387f73 a00b114b6c94e2475c59ca621b157639 a0482c98ba926c549e19219996a8cb1c a0a9817560bb692d5c8637ad9bc35504 a10d1b8e46e275b491034beb4660a702 a124cff3d99c6ef228dcca0f1a9ef3fd a1e2adfda42e49d2c95cae79fb05772b a1ef056a7c2e0ae082e3eb5e4bc64eec a2077b6d1b7cad5c814b12960219e841 a415cb1bc7a9f215be230cba46c8c73b a4590ea389013f849af4f3040cff1856 a47f8bea8b6aece533b3b4fbd8ba3aed a5d518d531b8f4b4cab0f326bd076cac a5f4186007f28d3c655bcd0f34a15937 a614183436e9ee4127fa4f2a0aea429d a857ba1bd86c431721ad381ec2490f7e a8fb007966db8a56232eb7f78ed52e19 a917714e781cf6e9d536865fb350e724 a93622fceec31d1cbfa1e63143d0c836 a942299b8991e2a23a51cc0e3d9b0a9c a96d132fa835ce5ce2f025aa5e15c52b a9c40f8f9cce3b5acdf15fff02380d5a a9ea412ec1f22ae8e02b96168bd1d34c aa12cbbef1aaee008a29bdc7c1b63e18 aa9a13fdf102267cc72b973710c9f04e aaeefd720822604aff1d5d20805c731e ab4a2aad3bfa9aa7d3c2dc4d3f96fea4 ab69cbbfb4c61f5b4e782d44d6afa392 ab8353c9bfc1422adfcbf79badfea9a6 aba140da449134ef7e0322d8f5860ba3 abc69c34519ebcb692839c5dfb1faac7 acec06956ade0995bbe31f0263e88951 ad1294ebb9706e5fb1a2278a5bf9214c ad93a8445e7aa4aed44a693ff87f0741 b0bdcba756c44c6eb6037e0048503189 b1184a55dc21446a118f957f750da9af b151b3685864451974bb30b002d0ba3b b1542e682486118d2651e2e90a29f7dd b167b8ddcf9d0c87ffac51fb44db485d b28beef50761cbe75f07da9a8d01b070 b2ecf14c04a76abb1719744cfee0660d b45c8bb762220ce65adea195be5a9bd6 b552705341b0dd08e4ac13c73ea19357 b5d6f06ac0fee8a0d01f0d858e0e0b65 b5dc15b0edd284a1338fe3a7e27b1cd7 b5e2d1651d84e87ebcf1609446321ca8 b64b907e6038f8033a95dc0fb5752d50 b66e8f4fd32ed213d5cbcf4584d1693e b6e2d19509965eeeb4ad038c80b8bb85 b7a80c8e68eb057fd723309067ceed97 b90708fa978f7e98796bfa0f4f502f47 b9432917ad11ace123fa9b23bc62638f b945185d7dfd6afcb4f8d639204466bc b9d321f9356f62a886a1b0ea3e8652ee bac42f1ddddf39e60d91fac45636438e bb323481944378f8a0f559b546ea854b bb427bd8821285ac750e6bc6fad9ea56 bc21cd6e90ee66a852ccb63a0243581b bc917f8e808789c0e9ff7098825429aa bd281606e734794d6c34aaf7cf7c2444 bf05f4d94b56c9924dc681a913581bce bf5fc6fd0583b069a843edee1440bf5c bf9e8ee5637eb50682fbc05eab4c43be bfb1f877fc6a4b323897eca256c2345e c1389d0ea6f5ebfa78256d03d01ba40a c1954026bc997f34b2b88be8803df87d c2474b78ebd0c1df22def46b69706e19 c26b1f0756ced50f3d87d641bd26ba50 c38b9b131599c67f6300811a7e29ee6f c3ad264091769ba771f972e5de76fc2a c3b9973bdba86b4c6b2094c3c19e5dc6 c3cdbdf1e2739ec1af0879da6d117061 c3dd5ef10d270cd0e699909db68cef7a c40c68339149cac512c9ec63d74926df c4103f839296612f04cdf647ea02c11e c4560861a06117ca462277687333c30e c4c6c20dc7220ead1b5a966cca54497f c5af17b378cc87dce184f8832f01471e c5c71c1ac976ba430171118cf3fc67c0 c5f218c5683746b1f658507c1e2a9866 c6aa000967cc2545a889aa981be904f6 c6c1aadf194b61836be7ac47b2fa3866 c86a59933c6811ec111e19407333ac88 c87574c398edb6552abbb38a80b03a98 c8c04477f2e16f899e77787ff832ccb6 c954c7b94f4c317551660a386b77047c cba487ba149719d003cb92e89506966b cc35c6d599baa7672b0274d4618a84c2 cd98154ea5c97a97d97e4de5ed558afe ce2887f343cca376cee5a6719aa80811 ceb866b950cc391d36367c0b7f5144e6 ceefe9a87e299ee81cea702fe0d601e2 cffb60847a7a40c86fad48826c693b50 cffbd6388c63ee68bb3f479bfb4758cd d07a7a2b0984ba8c99e1b227e5b9e101 d095661d79bdcc80618ad2a9bb979aae d0b19a422f8d85495feb65d5ef631a26 d0d7f3247ae95f2d9da5a368d30303aa d14b3f8d1b90ca6db4f14299f1615d48 d1a367151ef92e474ced62d98fa1e401 d232dcb9552a0c742b55cdccdb0a2747 d3138dd94fdee9cba0a84db5072b6019 d3724be28d38f2da9aa2b64618b9e4aa d44622c72f5a0f64b2eb36f72cc6b164 d4529b52e235fac1237126578d5d789c d4dbdef7d6b1fc275c130ca30806184e d52b7c8a19c97995e8a118ef5de7583a d5e4db14c4c3515354b7076991921ff1 d5e50d0e30adc398480ace688a1214fd d69f28d701125757d7fc222371f6faeb d79b36c31539d913dd4758e699e50e05 d7c773eec17be993ed4927b57aed7566 d8723d41d57b4b6e50b58468e1071dbf d880f5364e2a31c265068c9dffc58e7f d88fea1d570cdc473c660fcd76519cdd d89c0a9de9cf9db7dca1fa941611038f d89d75accf1eaf6c9c0d826367ea46f0 db1a7ee621cba0939d500406270fd08f db34af0861e59a543cd021a0e32afba5 dc78f716d0320db61f04636a9dfecc9a dcae5c5807f56f99ed2e69d4bcf0c236 dcdbb5a5a8f6415af268a7b713d32931 dd5e13f065876d8fc7ce7917fa5f1e06 de4e67c4537bb66c214aecf9c68a81da de693244518292216907cb4c7d69587f de8e9ce2daa2abe599fd348ee701451e def43b7c97b05fc07aa5acb64c3891af df5027224fe879137a75db302cdf24c6 df53802f9cb7db91d72212d0d38f5d5c dfc36c2bd4c625c70d135558ec1fd98c dff299ef31e04ab272ab7e8512e714f4 e036cfec75d12fe0032ea218d8414644 e05c6666729ecc30e69d4bee92ab2897 e089c2228964c48278e202ac66d6a638 e18a888cab5832ae827ba903b17cfb03 e19c9da915492eefc7136076eea6967a e1b553d84ace304dbcd27e46e93ac7e7 e1b8d1a3e7f9ef85cc63175ae4021a24 e2111867d5e023f8f389326dafddb265 e2b351767e758482b97545ab6e5246f8 e2b5a07862d23784b4cb159f2435596b e4f0e720675e0fb7d41328eabf48e77f e5133bddca9b423983345867b250f123 e52dce70d5d881988621d3535aab234f e6083116417dce667d85dcafee748dca e7038902d4a303455e9a79ebebdf99f0 e7b9589de8a410bbb500783211cc3d93 e8919e73687a1f6fe54d87adb59f722d e980bb06a518ae03467b2aeeb12fea65 e9cc24a14a89cdacad8c6e15efb0f960 e9e847f541ecee3dbf28b10e739b6590 eb07534f1ffa449a0f1283d977162c50 eb5b060cefcae52a836065ba873b942e eb5c6946385fa4c1a6fc5e534dd89a3c ebe4b405c395be47f6988ed315c81dfa ec62dc9e975105c86ea9884a8d18485d ecd8da732b4ebea03db3760f3a1a1b14 ee2cb6396e5d6cd4154e3e02673ceaab ee55baa9b025bfa460ac0e7edd6751c9 ef293d65de3dd4246ae35b5eda433a91 ef6494852b44e42927e35e63697b0fa8 efbc6e3cf7771a25eb020d68b105619e f0410b1d207907069b0a7839c2fc2b37 f054994820e201707db8fb78eb01eeb4 f0dcb64ec982a0c1f8a43bda9fd4aa04 f136a0bf9e7bce2339abd9e3daa484a8 f1c527911ae5be94c1c20289edd1294e f2150b1dcbdebb7eac503f643e171afe f32599a96a6a4206ae5bd0c14cbbc8b6 f3431c30d82bc09af5a77ca44365880e f353e225121849aad02fb89728417af2 f36a1c01eb0bc11803517e32e074978b f3ab804c8dc4129bf97b2ee3d05a665e f42276332e9f91b6378bd6a2a70788f2 f44484b7f7060866f43a81612f1c2f27 f4e1f77c5d89c239b443be72aad45371 f4fe899e050c55f3cdc5b3a09a16cc70 f5aa6a246976dabafb695384ed3b1861 f5c03367dd6109752a1c79423da39234 f6d200abf961073c8530669fdddfe7a7 f77b223daac0b0f93440578df5f34db5 f7ea0ffc3103c49a2f2c190071dc234a f84f0cf01e03856c906ac98204e36c75 f8671326c8b9842888fd81252bb22382 f8d753449a9584375aee74cb1402c5c4 f8da5b6464298e3e47449294eb508950 f960967c3642abd9ed7714a10a704038 fa67add383a4ed3d447e07bddd182004 fa840d223901be0803115bd9820e9052 fbf1f292d65898b837bdf51c132c9e22 fc5d66ded4ba3844721908dcca5556a2 fd76c427181f43ece7011c796b05b1e2 fd78cdc685f82af6b0efab0fe48c710c fdd9b47e85f09475c0de5ba451873469 fe2a55eafe006d74efc0422c906969cf fe73d18435a21d1a75a07e2e7660ec00 ffe55c215409a5e22cf1ef986c560600"; /*CODE_HASHES*/
  var UNLOCK_KEY = "ripple.unlock";
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return (b < 16 ? "0" : "") + b.toString(16); }).join(""); }
  function utf8(t) { return new TextEncoder().encode(t); }
  function codeKey(code) {
    return crypto.subtle.importKey("raw", utf8(code), "PBKDF2", false, ["deriveBits"]).then(function (k) {
      return crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: utf8(CODE_SALT), iterations: 100000 }, k, 256);
    }).then(hex);
  }
  function keyAllowed(key) {
    return crypto.subtle.digest("SHA-256", utf8(key)).then(function (d) { return CODE_HASHES.split(" ").indexOf(hex(d).slice(0, 32)) !== -1; });
  }
  function startLock() {
    var box = document.createElement("div");
    box.id = "lock";
    box.innerHTML = '<form novalidate><h1>Ripple</h1><p>Enter the access code from your Etsy order.</p>' +
      '<input id="lock-code" type="text" aria-label="Access code" placeholder="XXXXX-XXXXX" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="20">' +
      '<button class="btn" type="submit">Unlock</button><p class="lock-msg" role="alert"></p>' +
      '<p class="lock-help">You only need to do this once on this device. No code? Message Blushed Balance through our Etsy shop.</p></form>';
    var behind = Array.prototype.filter.call(document.body.children, function (el) { return el.id !== "splash" && el.tagName !== "SCRIPT"; });
    behind.forEach(function (el) { el.inert = true; });
    document.body.appendChild(box);
    var input = box.querySelector("input"), msg = box.querySelector(".lock-msg");
    function open() { behind.forEach(function (el) { el.inert = false; }); box.remove(); }
    function ask() { box.classList.add("ask"); }
    box.querySelector("form").addEventListener("submit", function (e) {
      e.preventDefault();
      var code = input.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
      if (code.length !== 10) { msg.textContent = "A code has 10 letters and numbers."; return; }
      if (!window.crypto || !crypto.subtle) { msg.textContent = "Please open Ripple from its web link in an up-to-date browser."; return; }
      msg.textContent = "Checking...";
      codeKey(code).then(function (key) {
        return keyAllowed(key).then(function (ok) {
          if (!ok) { msg.textContent = "That code didn't work. Check it and try again."; return; }
          try { localStorage.setItem(UNLOCK_KEY, key); } catch (err) {}
          open();
        });
      }).catch(function () { msg.textContent = "Something went wrong. Close Ripple and try again."; });
    });
    var saved = ""; try { saved = localStorage.getItem(UNLOCK_KEY) || ""; } catch (e) {}
    if (saved && window.crypto && crypto.subtle) keyAllowed(saved).then(function (ok) { if (ok) open(); else ask(); }, ask); else ask();
  }

  applyHW();
  applyFinger();
  buildHW();
  applyTheme();
  if (accounts) window.BBAccount.start({
    values: function () { return data.v; },
    save: function () { try { localStorage.setItem(STORE_KEY, JSON.stringify(data)); } catch (e) {} },
    redraw: function () { var y = window.scrollY; route(); window.scrollTo(0, y); }
  });
  else startLock();
  startSplash();
  window.addEventListener("hashchange", route);
  route();
  setTimeout(dueReminders, 800);
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(function () {});
})();
