// High Speed Lynx — original scenic route landmarks (render-only, deterministic).
// window.HSLRouteScenery.draw(ctx, stage, cameraX, frameCount)
(function () {
  "use strict";
  var FRAC = [0.15, 0.38, 0.63, 0.84];
  var PAR = 0.55; // parallax factor so landmarks read as background
  // Per-world subdued palettes: [far, mid, near, trim, light]
  var PAL = {
    1: ["#B9824A", "#9C6A3C", "#7E5530", "#D9A766", "#E8C089"],
    2: ["#5E7D9C", "#4A6784", "#3A536C", "#9DBAD3", "#C9DCEB"],
    3: ["#3A2450", "#2C1B40", "#201432", "#8A3F86", "#B96AB0"],
    5: ["#D5A85F", "#A87848", "#79563C", "#42A88C", "#DCE6A0"],
    6: ["#293640", "#202C35", "#19242C", "#9A7458", "#D9B078"]
  };
  // kind per sector, names per act
  var ACTS = {
    1: [["aqueduct", "Sunline Aqueduct"], ["oasis", "Palmwell Oasis"], ["gate", "Saffron Gate"], ["observatory", "Dune Star Dome"]],
    2: [["gate", "Sandstone Arch"], ["aqueduct", "Broken Channel"], ["tower", "Sundial Spire"], ["oasis", "Last Cistern"]],
    3: [["observatory", "Burrow Watch"], ["gate", "Stinger Pass"], ["aqueduct", "Dry Sluice"], ["keep", "Carapace Keep"]],
    4: [["pines", "Resin Hollow"], ["relay", "Ridge Relay"], ["bridge", "Timber Trestle"], ["lodge", "Pine Lodge"]],
    5: [["observatory", "Snowfield Dome"], ["bridge", "Gully Span"], ["relay", "Slide Warning Mast"], ["lodge", "Shelter Hut"]],
    6: [["pines", "Talon Woods"], ["relay", "Cloudline Relay"], ["bridge", "Aerie Cableway"], ["keep", "Eyrie Keep"]],
    7: [["metro", "Skyrail Line 3"], ["tower", "Rooftop Billboards"], ["relay", "Antenna Garden"], ["canal", "Glasswater Canal"]],
    8: [["tower", "Prism Exchange"], ["metro", "Beam Viaduct"], ["canal", "Lumen Basin"], ["relay", "Grid Relay"]],
    9: [["metro", "Core Line"], ["tower", "Sentinel Block"], ["relay", "Uplink Array"], ["keep", "Guardian Spire"]],
    10: [["village", "Mudbrick Quarter"], ["field", "Green Nile Fields"], ["oasis", "Palm Canal"], ["pyramid", "Giza on the Horizon"]],
    11: [["causeway", "West Causeway"], ["obelisk", "Sun Marker"], ["pyramid", "The Great Pyramid"], ["causeway", "Processional Road"]],
    12: [["tomb", "Relief Gallery"], ["torch", "Torch Passage"], ["relief", "Royal Reliefs"], ["chamber", "Phoenix Chamber"]],
    13: [["night_market", "Amber Night Market"], ["tram", "Rainline Tram"], ["market", "Canopy Walk"], ["signal", "Lantern Signal"]],
    14: [["balcony", "Rain-Slick Balconies"], ["water_tower", "Water Tower Row"], ["stairwell", "Roof Stairwell"], ["bridge", "Skyway Link"]],
    15: [["mech_plaza", "Assembly Plaza"], ["coolant", "Coolant Channel"], ["searchlights", "Command Searchlights"], ["hangar", "Hangar Keep"]],
    16: [["evac_bridge", "Evacuation Bridge"], ["emergency", "Emergency Line"], ["harbor", "Harbor Lock"], ["dawn", "Dawn Lighthouse"]]
  };

  function R(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  // stepped pyramid/roof
  function steps(c, x, y, w, n, sh, col) { for (var i = 0; i < n; i++) R(c, x + i * (w / (2 * n)), y - (i + 1) * sh, w - i * (w / n), sh, col); }
  function windows(c, x, y, w, h, col, f, seed) {
    for (var j = 0; j < h; j += 10) for (var i = 0; i < w; i += 8)
      if (((i * 7 + j * 13 + seed) % 5) < 2 + (((f >> 6) + i + j) % 3 === 0 ? 1 : 0)) R(c, x + i, y + j, 3, 4, col);
  }

  var DRAW = {
    aqueduct: function (c, x, p, f) {
      R(c, x - 90, 160, 180, 10, p[1]);
      for (var i = 0; i < 5; i++) { R(c, x - 90 + i * 40, 170, 12, 60, p[1]); R(c, x - 78 + i * 40, 170, 28, 6, p[2]); }
      R(c, x - 90, 156, 180, 4, p[3]);
      var t = (f >> 3) % 6; for (var k = 0; k < 30; k++) if ((k + t) % 6 === 0) R(c, x - 90 + k * 6, 157, 4, 2, p[4]);
    },
    gate: function (c, x, p) {
      R(c, x - 50, 140, 26, 90, p[1]); R(c, x + 24, 140, 26, 90, p[1]);
      R(c, x - 58, 130, 116, 14, p[2]); steps(c, x - 58, 130, 116, 3, 6, p[1]);
      R(c, x - 24, 150, 48, 4, p[3]); R(c, x - 46, 150, 6, 10, p[3]); R(c, x + 40, 150, 6, 10, p[3]);
    },
    oasis: function (c, x, p, f) {
      R(c, x - 60, 220, 120, 10, p[2]); R(c, x - 50, 222, 100, 4, "#4F7F86");
      if ((f >> 4) % 2) R(c, x - 30, 223, 20, 1, "#7FAFB0");
      for (var i = -1; i <= 1; i += 2) {
        var sx = x + i * 34; for (var k = 0; k < 7; k++) R(c, sx + i * (k >> 1), 220 - k * 10, 5, 10, p[2]);
        var sw = Math.round(Math.sin(f * 0.03 + i) * 2);
        R(c, sx - 18 + sw, 150, 40, 5, "#5E6B3A"); R(c, sx - 24 + sw, 155, 10, 4, "#5E6B3A"); R(c, sx + 18 + sw, 155, 10, 4, "#5E6B3A");
      }
    },
    observatory: function (c, x, p, f) {
      R(c, x - 40, 180, 80, 50, p[1]); steps(c, x - 40, 180, 80, 4, 7, p[2]);
      R(c, x - 3, 140, 6, 12, p[3]);
      var a = (f >> 5) % 4; R(c, x + 3 + a * 3, 140 - a * 2, 14, 4, p[3]);
      R(c, x - 6, 200, 12, 30, p[0]);
    },
    tower: function (c, x, p, f) {
      R(c, x - 70, 150, 40, 80, p[1]); R(c, x - 25, 110, 46, 120, p[2]); R(c, x + 26, 170, 44, 60, p[1]);
      R(c, x - 22, 104, 40, 6, p[3]); windows(c, x - 20, 120, 38, 100, p[4], f, 3); windows(c, x - 66, 160, 32, 60, p[3], f, 9);
    },
    pines: function (c, x, p) {
      for (var i = 0; i < 6; i++) { var px = x - 75 + i * 30, hh = 50 + ((i * 37) % 30);
        for (var k = 0; k < 5; k++) R(c, px - (5 - k) * 3, 230 - hh + k * (hh / 5), (5 - k) * 6 + 4, hh / 5, k % 2 ? p[2] : "#35554E"); }
    },
    relay: function (c, x, p, f) {
      for (var k = 0; k < 12; k++) R(c, x - 14 + k, 230 - k * 10, 3, 10, p[2]), R(c, x + 11 - k, 230 - k * 10, 3, 10, p[2]);
      R(c, x - 1, 108, 3, 12, p[3]); R(c, x - 18, 140, 36, 3, p[2]); R(c, x - 26, 170, 52, 3, p[2]);
      if ((f >> 5) % 2) R(c, x - 1, 104, 3, 3, p[4]);
      R(c, x + 30, 205, 34, 25, p[1]); R(c, x + 36, 211, 8, 6, p[3]);
    },
    bridge: function (c, x, p, f) {
      R(c, x - 100, 196, 200, 8, p[2]); R(c, x - 60, 140, 10, 90, p[1]); R(c, x + 50, 140, 10, 90, p[1]);
      for (var i = 0; i < 10; i++) { var h = Math.abs(i - 4.5) * 10; R(c, x - 55 + i * 11, 150 + (45 - h), 2, h + 1, p[3]); }
      var cx = ((f * 0.6) % 220) - 110; R(c, x + cx, 190, 14, 6, p[4]);
    },
    lodge: function (c, x, p, f) {
      R(c, x - 45, 190, 90, 40, p[1]); steps(c, x - 55, 190, 110, 5, 8, p[2]);
      R(c, x + 20, 140, 10, 20, p[0]); R(c, x - 25, 205, 10, 8, p[4]); R(c, x + 10, 205, 10, 8, p[4]);
      var s = (f >> 4) % 3; R(c, x + 22 + s, 132 - s * 4, 6, 4, "rgba(220,230,240,0.35)");
    },
    metro: function (c, x, p, f) {
      R(c, x - 110, 180, 220, 6, p[2]);
      for (var i = 0; i < 4; i++) R(c, x - 100 + i * 66, 186, 8, 44, p[1]);
      var tx = ((f * 1.4) % 300) - 150;
      if (tx > -150 && tx < 110) { R(c, x + tx, 166, 50, 14, p[3]); for (var w = 0; w < 5; w++) R(c, x + tx + 4 + w * 9, 170, 5, 4, p[4]); }
    },
    canal: function (c, x, p, f) {
      R(c, x - 90, 214, 180, 16, "#2A4A5A"); R(c, x - 90, 210, 180, 4, p[2]);
      for (var i = 0; i < 6; i++) R(c, x - 85 + i * 30 + ((f >> 3) % 6), 220 + (i % 2) * 4, 10, 1, p[4]);
      R(c, x - 70, 170, 30, 40, p[1]); R(c, x + 40, 160, 30, 50, p[1]); R(c, x - 40, 188, 80, 6, p[2]);
      windows(c, x - 66, 176, 24, 30, p[3], f, 5);
    },
    forge: function (c, x, p, f) {
      R(c, x - 60, 180, 120, 50, p[1]); R(c, x - 40, 130, 14, 50, p[2]); R(c, x + 20, 145, 12, 35, p[2]);
      steps(c, x - 60, 180, 120, 2, 6, p[2]);
      var g = (f >> 4) % 3; R(c, x - 30, 200, 60, 10, g ? p[3] : p[4]);
      R(c, x - 38 + g, 122 - g * 3, 8, 5, "rgba(80,60,55,0.5)");
    },
    keep: function (c, x, p, f) {
      R(c, x - 55, 160, 110, 70, p[1]); R(c, x - 22, 118, 44, 112, p[2]);
      for (var i = 0; i < 6; i++) R(c, x - 55 + i * 20, 152, 10, 8, p[1]);
      for (var j = 0; j < 3; j++) R(c, x - 22 + j * 17, 110, 10, 8, p[2]);
      R(c, x - 6, 130, 12, 18, (f >> 5) % 2 ? p[4] : p[3]); R(c, x - 12, 200, 24, 30, p[0]);
    },
    village: function (c, x, p) {
      R(c, x - 66, 178, 132, 52, "#9B6946"); R(c, x - 76, 169, 152, 12, "#C1844F");
      R(c, x - 48, 188, 23, 42, "#6D4735"); R(c, x + 12, 190, 39, 24, "#E2B66D");
      R(c, x + 19, 195, 25, 14, "#4E7180"); R(c, x - 40, 183, 17, 5, "#D9A76B");
      R(c, x - 5, 160, 6, 9, "#825633");
    },
    field: function (c, x, p, f) {
      R(c, x - 100, 220, 200, 10, "#4E7B41"); R(c, x - 96, 230, 192, 5, "#7C8C48");
      for (var i = 0; i < 9; i++) {
        var gx = x - 83 + i * 21, sway = Math.sin(f * .025 + i) * 2;
        R(c, gx, 192 + (i % 3) * 4, 3, 30, "#5F7D3A");
        R(c, gx - 5 + sway, 190 + (i % 3) * 4, 7, 4, i % 2 ? "#D5B55C" : "#A5B95A");
      }
    },
    pyramid: function (c, x, p) {
      c.fillStyle = "#C69A5C"; c.beginPath(); c.moveTo(x - 104, 228); c.lineTo(x, 131); c.lineTo(x + 104, 228); c.closePath(); c.fill();
      c.fillStyle = "#E0BD79"; c.beginPath(); c.moveTo(x, 131); c.lineTo(x + 104, 228); c.lineTo(x + 2, 228); c.closePath(); c.fill();
      for (var i = 0; i < 6; i++) R(c, x - 82 + i * 27, 208 - i * 11, 17, 2, "#9E7649");
      R(c, x - 5, 207, 10, 21, "#614637");
    },
    causeway: function (c, x, p) {
      R(c, x - 102, 218, 204, 11, "#A98559"); R(c, x - 84, 229, 168, 6, "#6B543E");
      for (var i = 0; i < 11; i++) R(c, x - 92 + i * 18, 220 + (i % 2), 12, 2, i % 2 ? "#D6B377" : "#8E704D");
      R(c, x - 106, 211, 9, 22, "#7D6042"); R(c, x + 97, 211, 9, 22, "#7D6042");
    },
    obelisk: function (c, x, p) {
      R(c, x - 9, 154, 18, 76, "#B99A6A"); R(c, x - 14, 224, 28, 7, "#806747");
      c.fillStyle = "#D7B677"; c.beginPath(); c.moveTo(x - 9, 154); c.lineTo(x, 137); c.lineTo(x + 9, 154); c.closePath(); c.fill();
      R(c, x - 2, 170, 4, 35, "#8B6B45");
    },
    tomb: function (c, x, p) {
      R(c, x - 76, 126, 152, 104, "#5B4032"); R(c, x - 64, 139, 128, 91, "#9B7550");
      R(c, x - 42, 166, 84, 64, "#2D2929"); R(c, x - 49, 157, 98, 9, "#C29A64");
      for (var i = 0; i < 5; i++) R(c, x - 60 + i * 25, 144, 4, 13, "#D2B274");
    },
    torch: function (c, x, p, f) {
      R(c, x - 4, 168, 8, 62, "#66452F"); R(c, x - 10, 160, 20, 5, "#88603D");
      var hot = (f >> 3) % 2;
      c.fillStyle = hot ? "#FF9C45" : "#F3D06B"; c.beginPath(); c.moveTo(x, 130); c.lineTo(x - 9, 160); c.lineTo(x + 9, 160); c.closePath(); c.fill();
      c.fillStyle = "rgba(255,166,69,0.12)"; c.beginPath(); c.moveTo(x, 141); c.lineTo(x - 45, 230); c.lineTo(x + 45, 230); c.closePath(); c.fill();
    },
    relief: function (c, x, p) {
      R(c, x - 94, 151, 188, 79, "#98714A"); R(c, x - 86, 159, 172, 63, "#B79360");
      for (var i = 0; i < 5; i++) {
        var px = x - 65 + i * 32;
        R(c, px, 173, 12, 29, "#74543B"); R(c, px + 2, 165, 8, 9, "#D5B775");
        R(c, px - 4, 184, 20, 3, "#E1C17B");
      }
    },
    chamber: function (c, x, p) {
      R(c, x - 94, 132, 188, 98, "#624636"); R(c, x - 82, 142, 164, 88, "#A28057");
      R(c, x - 56, 172, 112, 58, "#2C292A"); R(c, x - 68, 162, 136, 10, "#D2AA6F");
      R(c, x - 12, 199, 24, 31, "#563F31");
    },
    night_market: function (c, x, p, f) {
      R(c, x - 78, 176, 156, 54, "#382D38");
      R(c, x - 84, 166, 168, 12, "#774936");
      R(c, x - 78, 174, 156, 4, "#F4B85F");
      R(c, x - 62, 188, 44, 34, "#201D2A"); R(c, x + 18, 188, 44, 34, "#201D2A");
      R(c, x - 56, 194, 32, 21, "#F0A852"); R(c, x + 24, 194, 32, 21, "#E28D45");
      R(c, x - 72, 158, 144, 7, (f >> 5) % 2 ? "#D58A4B" : "#B56D43");
      for (var i = 0; i < 7; i++) R(c, x - 72 + i * 24, 158, 12, 7, i % 2 ? "#E2A65A" : "#9A5540");
      R(c, x - 18, 138, 36, 16, "#282434"); R(c, x - 14, 142, 28, 2, "#FFD18A");
    },
    tram: function (c, x, p, f) {
      R(c, x - 108, 174, 216, 5, "#394451");
      for (var i = 0; i < 5; i++) R(c, x - 92 + i * 46, 179, 5, 50, "#34414D");
      var tx = ((f * 0.38) % 220) - 110;
      R(c, x + tx, 157, 64, 19, "#4A4750"); R(c, x + tx + 5, 161, 9, 8, "#F1B769");
      R(c, x + tx + 18, 161, 10, 8, "#F1B769"); R(c, x + tx + 34, 161, 10, 8, "#DB9256");
      R(c, x + tx + 3, 175, 57, 2, "#D2A06A");
    },
    market: function (c, x, p, f) {
      R(c, x - 70, 201, 140, 7, "#4B3A40");
      R(c, x - 65, 170, 7, 33, "#54414A"); R(c, x + 58, 170, 7, 33, "#54414A");
      R(c, x - 72, 164, 144, 9, (f >> 6) % 2 ? "#C98253" : "#A85E49");
      for (var i = 0; i < 6; i++) R(c, x - 68 + i * 24, 173, 12, 4, "#E7A75F");
      R(c, x - 50, 188, 100, 4, "#F3C076");
      R(c, x - 44, 192, 3, 10, "#D9904E"); R(c, x + 41, 192, 3, 10, "#D9904E");
    },
    signal: function (c, x, p, f) {
      R(c, x - 3, 128, 6, 102, "#4B4650");
      R(c, x - 28, 150, 56, 6, "#59505A");
      R(c, x - 25, 138, 50, 12, "#312D37");
      R(c, x - 20, 141, 8, 6, "#FFBF69");
      R(c, x - 5, 141, 8, 6, (f >> 5) % 2 ? "#F4D9A4" : "#C37D4F");
      R(c, x + 10, 141, 8, 6, "#E8A44E");
    },
    balcony: function (c, x, p, f) {
      R(c, x - 74, 143, 148, 87, "#172535"); R(c, x - 65, 151, 130, 8, "#35444D");
      R(c, x - 58, 171, 34, 38, "#253039"); R(c, x + 24, 171, 34, 38, "#253039");
      R(c, x - 54, 177, 26, 27, "#E0A86C"); R(c, x + 28, 177, 26, 27, "#B77D5A");
      R(c, x - 78, 207, 156, 5, "#73808A");
      for (var i = 0; i < 8; i++) R(c, x - 72 + i * 20, 197, 3, 15, "#697781");
      R(c, x - 76, 194, 152, 4, "#A7A6A0");
      if ((f >> 6) % 3 === 0) R(c, x - 7, 181, 14, 8, "#DAB47B");
    },
    water_tower: function (c, x, p) {
      R(c, x - 48, 154, 96, 34, "#263440"); R(c, x - 55, 150, 110, 9, "#56616A");
      R(c, x - 36, 188, 6, 42, "#52606A"); R(c, x + 30, 188, 6, 42, "#52606A");
      R(c, x - 31, 164, 62, 3, "#89A0A6"); R(c, x - 28, 174, 56, 2, "#DDA66B");
      R(c, x - 4, 129, 8, 21, "#434C57"); R(c, x - 20, 130, 40, 4, "#6C7378");
    },
    stairwell: function (c, x, p) {
      R(c, x - 68, 224, 136, 6, "#4B5159");
      for (var i = 0; i < 7; i++) R(c, x - 66 + i * 18, 222 - i * 11, 20, 5, "#66727A");
      R(c, x - 67, 144, 5, 80, "#39444C"); R(c, x + 61, 144, 5, 80, "#39444C");
      R(c, x - 20, 137, 40, 6, "#9A7861"); R(c, x - 8, 171, 16, 3, "#DAA46F");
    },
    mech_plaza: function (c, x, p, f) {
      R(c, x - 88, 165, 176, 65, "#222C39"); R(c, x - 98, 156, 196, 10, "#56636D");
      R(c, x - 76, 174, 14, 56, "#65717A"); R(c, x + 62, 174, 14, 56, "#65717A");
      R(c, x - 48, 183, 96, 35, "#141D29"); R(c, x - 40, 187, 80, 4, "#E5AA61");
      R(c, x - 15, 198, 30, 18, "#3A4650"); R(c, x - 7, 201, 14, 8, (f >> 5) % 2 ? "#FFCF75" : "#E0834D");
      R(c, x - 106, 226, 18, 4, "#DF9F57"); R(c, x + 88, 226, 18, 4, "#DF9F57");
    },
    coolant: function (c, x, p, f) {
      R(c, x - 104, 205, 208, 18, "#172D39"); R(c, x - 104, 201, 208, 4, "#64777D");
      for (var i = 0; i < 8; i++) R(c, x - 96 + i * 27 + ((f >> 3) % 9), 209, 12, 2, "#D6A45E");
      R(c, x - 82, 174, 18, 27, "#36434A"); R(c, x + 61, 167, 20, 34, "#36434A");
      R(c, x - 64, 184, 128, 4, "#9A7253");
    },
    searchlights: function (c, x, p, f) {
      R(c, x - 60, 224, 120, 6, "#454B54");
      R(c, x - 42, 151, 8, 73, "#5A626B"); R(c, x + 34, 151, 8, 73, "#5A626B");
      var drift = Math.sin(f * 0.02) * 18;
      c.fillStyle = "rgba(255,207,132,0.09)";
      c.beginPath(); c.moveTo(x - 38, 154); c.lineTo(x - 92 + drift, 102); c.lineTo(x - 8 + drift, 102); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(x + 38, 154); c.lineTo(x + 14 - drift, 102); c.lineTo(x + 98 - drift, 102); c.closePath(); c.fill();
      R(c, x - 46, 147, 16, 6, "#F6C77E"); R(c, x + 30, 147, 16, 6, "#F6C77E");
    },
    hangar: function (c, x, p) {
      R(c, x - 80, 165, 160, 65, "#1F2935"); R(c, x - 92, 156, 184, 10, "#505B64");
      for (var i = 0; i < 5; i++) R(c, x - 64 + i * 32, 169, 16, 5, i % 2 ? "#DCA260" : "#879096");
      R(c, x - 45, 187, 90, 43, "#131C27"); R(c, x - 34, 196, 68, 34, "#8A654C");
      R(c, x - 26, 200, 52, 30, "#25313A");
    },
    evac_bridge: function (c, x, p, f) {
      R(c, x - 104, 206, 208, 8, "#5A6064"); R(c, x - 88, 148, 10, 82, "#49525A"); R(c, x + 78, 148, 10, 82, "#49525A");
      for (var i = 0; i < 9; i++) R(c, x - 74 + i * 18, 183 + Math.abs(i - 4) * 4, 3, 34, "#7A8080");
      R(c, x - 48, 193, 34, 8, "#E7A64E"); R(c, x + 14, 193, 34, 8, "#E7A64E");
      R(c, x - 31, 172, 62, 12, "#262D35"); R(c, x - 24, 176, 48, 3, "#FFD079");
      R(c, x - 11, 181, 22, 2, "#F5E8CC");
    },
    emergency: function (c, x, p, f) {
      R(c, x - 60, 225, 120, 5, "#4C5257");
      R(c, x - 4, 128, 8, 97, "#56616A"); R(c, x - 32, 145, 64, 8, "#353D46");
      var pulse = (f >> 4) % 2;
      R(c, x - 28, 137, 18, 9, pulse ? "#FF6B59" : "#A84A48");
      R(c, x + 10, 137, 18, 9, pulse ? "#A84A48" : "#FF6B59");
      R(c, x - 36, 184, 72, 24, "#242C34");
      R(c, x - 29, 190, 58, 4, "#D49A5D");
    },
    dawn: function (c, x, p, f) {
      R(c, x - 34, 156, 68, 74, "#35424A"); R(c, x - 48, 148, 96, 10, "#6E7779");
      R(c, x - 24, 128, 48, 20, "#4C5B62"); R(c, x - 5, 117, 10, 11, "#D6A66B");
      R(c, x - 12, 176, 24, 36, "#16232B");
      var pulse = (f >> 4) % 2;
      R(c, x - 42, 137, 84, 4, pulse ? "#F2C27C" : "#BF8258");
    }
  };

  function draw(ctx, stage, cameraX, frameCount) {
    if (!ctx || !stage || !stage.len) return;
    var acts = ACTS[stage.id]; if (!acts) return;
    var p = PAL[stage.world] || PAL[1], f = frameCount | 0, W = ctx.canvas ? ctx.canvas.width : 800;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 100, W, 130); ctx.clip();
    ctx.globalAlpha = 0.62;
    for (var i = 0; i < 4; i++) {
      var wx = stage.len * FRAC[i];
      if (i === 3 && stage.checkpointX && stage.bossX) wx = Math.min(wx, stage.checkpointX - 400);
      var sx = Math.round(wx * PAR - cameraX * PAR + W * 0.5);
      if (sx < -140 || sx > W + 140) continue;
      var fn = DRAW[acts[i][0]]; if (fn) fn(ctx, sx, p, f);
      if (Math.abs(sx - W / 2) < 160) {
        ctx.globalAlpha = 0.8;
        var name = acts[i][1].toUpperCase();
        ctx.font = "bold 9px monospace"; ctx.textAlign = "center"; ctx.textBaseline = "top";
        var tw = Math.ceil(ctx.measureText(name).width) + 12;
        R(ctx, sx - tw / 2, 100, tw, 13, p[2]); R(ctx, sx - tw / 2, 112, tw, 1, p[3]);
        ctx.fillStyle = p[4]; ctx.fillText(name, sx, 102);
        ctx.globalAlpha = 0.62;
      }
    }
    ctx.restore();
  }

  function drawNightfall(ctx, stage, cameraX, frameCount) {
    if (!ctx || !stage || stage.world !== 6) return;
    var W = ctx.canvas ? ctx.canvas.width : 800;
    var f = frameCount | 0;
    var offset = -cameraX * 0.78;
    ctx.save();
    ctx.lineCap = "round";
    if (stage.id === 13) {
      // Amber shops and low street lamps make the market read at the start of the run.
      for (var i = -2; i < 8; i++) {
        var x = ((i * 156 + offset) % (W + 180) + W + 180) % (W + 180) - 80;
        R(ctx, x, 258, 132, 85, i % 2 ? "#292631" : "#302A32");
        R(ctx, x + 8, 272, 116, 6, "#68433C");
        R(ctx, x + 13, 282, 38, 36, "#181C24"); R(ctx, x + 62, 282, 54, 36, "#171C25");
        R(ctx, x + 16, 287, 32, 24, "#D48D4E"); R(ctx, x + 67, 287, 44, 24, "#E3A45D");
        R(ctx, x + 5, 262, 122, 10, "#B46546");
        for (var aw = 0; aw < 6; aw++) R(ctx, x + 7 + aw * 20, 272, 10, 8, aw % 2 ? "#D39156" : "#9D5745");
        R(ctx, x + 48, 250, 42, 10, "#211F29"); R(ctx, x + 53, 253, 32, 2, "#F3C27A");
        R(ctx, x + 133, 236, 4, 106, "#56515A"); R(ctx, x + 124, 244, 22, 3, "#D5A06A");
        R(ctx, x + 128, 245, 8, 9, "#FFD18A");
        for (var r = 0; r < 5; r++) {
          ctx.globalAlpha = 0.14 + r * 0.015;
          R(ctx, x + 8 + r * 24 + ((f >> 3) % 7), 356, 18, 2, "#E0A763");
        }
        ctx.globalAlpha = 1;
      }
    } else if (stage.id === 14) {
      // Rooftop parapets, visible stair flights, occupied-looking balconies, and rain glints.
      for (var j = -1; j < 8; j++) {
        var bx = ((j * 174 + offset) % (W + 210) + W + 210) % (W + 210) - 100;
        var top = 244 + (j % 3) * 14;
        R(ctx, bx, top, 142, 9, "#59616A"); R(ctx, bx + 11, top - 34, 5, 34, "#474F58");
        R(ctx, bx + 16, top - 34, 62, 4, "#77797A");
        for (var rail = 0; rail < 5; rail++) R(ctx, bx + 18 + rail * 13, top - 31, 2, 25, "#68737B");
        R(ctx, bx + 88, top - 22, 42, 19, "#1A222A"); R(ctx, bx + 94, top - 17, 30, 12, "#D4A56C");
        R(ctx, bx + 84, top - 25, 50, 4, "#A78567");
        for (var step = 0; step < 6; step++) R(ctx, bx + 4 + step * 8, top - 6 - step * 7, 12, 3, "#7A8185");
        R(ctx, bx + 16, top - 49, 16, 12, "#171E27"); R(ctx, bx + 20, top - 46, 8, 7, "#D7A86F");
      }
      for (var rain = 0; rain < 16; rain++) {
        var rx = (rain * 71 + f * 2) % W, ry = 220 + (rain * 29 % 108);
        ctx.strokeStyle = "rgba(185,205,214,0.34)"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 3, ry + 8); ctx.stroke();
      }
    } else if (stage.id === 15) {
      // Hard-lit arena geometry; keep the boss silhouette and telegraphs unobstructed.
      R(ctx, 0, 320, W, 30, "#1A222D");
      for (var p = 0; p < 5; p++) {
        var px = ((p * 212 + offset * 0.56) % (W + 250) + W + 250) % (W + 250) - 120;
        R(ctx, px, 170, 16, 150, "#333D47"); R(ctx, px + 5, 178, 6, 130, "#66717A");
        R(ctx, px - 18, 166, 52, 6, "#D2A261");
        ctx.fillStyle = "rgba(245,189,112,0.075)";
        ctx.beginPath(); ctx.moveTo(px - 8, 170); ctx.lineTo(px - 72, 316); ctx.lineTo(px + 105, 316); ctx.closePath(); ctx.fill();
      }
      for (var mark = 0; mark < 7; mark++) {
        var mx = ((mark * 139 + offset) % (W + 140) + W + 140) % (W + 140) - 70;
        R(ctx, mx, 345, 54, 3, mark % 2 ? "#9A6847" : "#DDA45F");
      }
    } else {
      // Evacuation route with amber wayfinding and alternating emergency beacons.
      for (var e = -1; e < 7; e++) {
        var ex = ((e * 184 + offset) % (W + 220) + W + 220) % (W + 220) - 100;
        R(ctx, ex, 248, 6, 96, "#535D65"); R(ctx, ex - 10, 256, 26, 4, "#C68D57");
        R(ctx, ex - 7, 259, 20, 12, (e + (f >> 5)) % 2 ? "#E36157" : "#B24D4C");
        R(ctx, ex + 32, 282, 66, 30, "#212932"); R(ctx, ex + 37, 287, 56, 3, "#D3A063");
        R(ctx, ex + 40, 293, 15, 3, "#F1C37B"); R(ctx, ex + 61, 293, 24, 3, "#F1C37B");
        R(ctx, ex + 104, 324, 52, 4, "#8C634A");
        for (var stripe = 0; stripe < 4; stripe++) R(ctx, ex + 105 + stripe * 13, 316, 7, 8, "#D99A50");
        ctx.globalAlpha = 0.18;
        R(ctx, ex - 23, 352, 54, 2, "#E16A57");
        ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
  }
  window.HSLRouteScenery = { draw: draw, drawNightfall: drawNightfall, sectors: ACTS };
})();
