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
    4: ["#5A2A20", "#46201A", "#331612", "#A4492A", "#D77A3E"],
    5: ["#1C3248", "#152739", "#0F1D2B", "#2F7A8C", "#6FC3CF"]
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
    10: [["forge", "Cinder Smelter"], ["observatory", "Ash Seismograph"], ["bridge", "Basalt Causeway"], ["relay", "Vent Monitor"]],
    11: [["forge", "Deep Foundry"], ["aqueduct", "Magma Flume"], ["gate", "Ember Portal"], ["forge", "Slag Works"]],
    12: [["observatory", "Rim Station"], ["bridge", "Crater Span"], ["forge", "Crucible Hall"], ["keep", "Caldera Bastion"]],
    13: [["metro", "Grid Avenue Line"], ["canal", "Lowtide Canal"], ["tower", "Night Market"], ["relay", "Signal Block"]],
    14: [["tower", "Water Tower Row"], ["relay", "Pirate Antenna"], ["metro", "Overpass Rail"], ["bridge", "Skyway Link"]],
    15: [["forge", "Mech Assembly"], ["canal", "Coolant Channel"], ["relay", "Command Relay"], ["keep", "Hangar Keep"]],
    16: [["bridge", "Evacuation Bridge"], ["metro", "Final Express"], ["canal", "Harbor Lock"], ["observatory", "Dawn Lighthouse"]]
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
  window.HSLRouteScenery = { draw: draw, sectors: ACTS };
})();
