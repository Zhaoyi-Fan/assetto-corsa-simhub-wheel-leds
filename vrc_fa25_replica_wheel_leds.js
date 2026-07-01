// ============================================================================
//  VRC Formula Alpha 2025 -- VRC25 wheel LED replica for a 26-LED WKSim display
//
//  Physical 26-LED layout (confirmed):
//      LEFT  = idx 0 bottom -> 4 top
//      TOP   = idx 5 left   -> 20 right
//      RIGHT = idx 21 top   -> 25 bottom
//
//  Replica mapping requested by the user:
//      idx 0,1      = unused/off
//      idx 2,3,4    = VRC25 left side 3 LEDs
//      idx 5..19    = VRC25 top 15 LEDs
//      idx 20       = duplicate idx19 (extra blue LED)
//      idx 21,22,23 = VRC25 right side 3 LEDs
//      idx 24,25    = unused/off
//
//  This profile intentionally does NOT recreate VRC24 auto-eboost. It follows
//  VRC25 lights.lua: side eboost = manual hybrid overtake only.
// ============================================================================

var OFF     = '#000000';
var C_RED   = '#FF1810';
var C_BLUE  = '#1828FF';
var C_GREEN = '#00C020';
var C_YELL  = '#FF6000';
var PIT_LIMIT = 80;   // km/h -- pit speed-bar reference (most tracks 80; export pitSpeedLimit for others)

function P(n){ try { return $prop(n); } catch(e){ return null; } }
function num(v){ v = Number(v); return isNaN(v) ? 0 : v; }
function on(v){
  if (v === true) return true;
  if (typeof v === 'string') {
    var s = v.toLowerCase();
    if (s === 'true' || s === 'yes' || s === 'on') return true;
  }
  return num(v) > 0;
}
function anyOn(names){
  for (var i = 0; i < names.length; i++) if (on(P(names[i]))) return true;
  return false;
}
var out = [];
for (var k = 0; k < 26; k++) out[k] = OFF;

// --- clear the strip when the game isn't running ------------------------------
// After you quit AC, SimHub freezes the plugin/game props at their last in-game values, so this
// script would keep painting the last frame -> the LEDs look "stuck". SimHub still re-evaluates
// LED profiles while the game is closed, so returning all-off here actively clears the hardware
// on exit and it lights again on the next session. Logic-only: it never touches StartPosition,
// so you won't have to re-toggle the LED start position. (Only checked when the prop is *explicitly*
// false, so a missing GameRunning prop can never blank the strip during play.)
var gameRunning = P('GameRunning');
if (gameRunning === null) gameRunning = P('DataCorePlugin.GameRunning');
if (gameRunning === false || gameRunning === 0 || gameRunning === 'False' || gameRunning === 'false') return out;

var carId = '' + (P('CarId') || P('CarModel') || P('DataCorePlugin.GameData.CarId') || '');
var connected = num(P('VrcFa25TelemetryPlugin.Connected'));
var isVRC = carId.indexOf('vrc_formula_alpha_2025') >= 0 || connected === 1;
if (!isVRC) return out;

var rpm   = num(P('Rpms')) || num(P('DataCorePlugin.GameData.Rpms'));
var gearS = '' + (P('Gear') || 'N');
var gearN = (gearS === 'R') ? -1 : ((gearS === 'N' || gearS === '') ? 0 : parseInt(gearS, 10));
if (isNaN(gearN)) gearN = 0;

var speed = num(P('SpeedKmh'));
var cRaw = num(P('Clutch'));
var clutch = cRaw > 1 ? cRaw / 100 : cRaw;
var drsAvail = on(P('DRSAvailable'));
var drsActive = on(P('DRSEnabled'));
var pit = on(P('PitLimiterOn'));
// caution = the EXACT in-game source, published via our bridge (PRIMARY). lights.lua uses
// sim.raceFlagType == ac.FlagType.Caution, a CSP flag that is NOT in AC shared memory, so
// SimHub cannot read it natively -- which is why every shared-memory attempt failed. The raw
// AC graphics flag (==2 yellow) + normalized Flag_Yellow are kept only as fallbacks for a
// standard waved yellow / before the updated plugin is deployed.
var caution = num(P('VrcFa25TelemetryPlugin.IsCaution')) === 1
  || num(P('DataCorePlugin.GameRawData.Graphics.Flags')) === 2
  || anyOn(['DataCorePlugin.GameData.NewData.Flag_Yellow', 'Flag_Yellow']);

var overtake = num(P('VrcFa25TelemetryPlugin.Overtake')) === 1;
var kersAnti = num(P('VrcFa25TelemetryPlugin.KersAnti')) === 1;
var puMode = num(P('VrcFa25TelemetryPlugin.PuMode'));
var engRun = num(P('VrcFa25TelemetryPlugin.IsEngineRunning')) === 1;
var antistall = num(P('VrcFa25TelemetryPlugin.IsAntistallActive')) === 1;
var ign1 = num(P('VrcFa25TelemetryPlugin.IsIgnitionStage1'));
var ign2 = num(P('VrcFa25TelemetryPlugin.IsIgnitionStage2'));

var ignitionOn = connected === 1 ? (ign1 === 1 && ign2 === 1) : true;
if (connected !== 1) engRun = engRun || rpm > 50;

var rechargeMode = puMode === 1;
var gearFree = speed < 5 && clutch <= 0.05;
var eboost = overtake; // VRC25 manual overtake only.

// Pattern 1 thresholds from rpm_led_shift_pattern_1.2dlut.
// cols 0..4 = top red LEDs, cols 5..9 = top blue LEDs.
var SHIFT = [
 [5454,6126,6798,7469,8141,8813,9485,10156,10828,11500],
 [5454,6126,6798,7469,8141,8813,9485,10156,10828,11500],
 [5454,6126,6798,7469,8141,8813,9485,10156,10828,11500],
 [9243,9494,9745,9995,10246,10497,10748,10998,11249,11500],
 [10092,10248,10405,10561,10718,10874,11031,11187,11344,11500],
 [10554,10659,10764,10869,10974,11080,11185,11290,11395,11500],
 [10888,10956,11024,11092,11160,11228,11296,11364,11432,11500],
 [11145,11184,11224,11263,11303,11342,11382,11421,11461,11500],
 [11380,11393,11407,11420,11433,11447,11460,11473,11487,11500],
 [20000,20000,20000,20000,20000,20000,20000,20000,20000,20000]
];

var row = gearN + 1;
if (row < 0) row = 0;
if (row > 9) row = 9;
function shiftOn(col){ return rpm >= SHIFT[row][col]; }

var now = Date.now();
function phase(ms){ return Math.floor(now / ms) % 2 === 0; }
function topColor(pos){ return pos < 5 ? C_GREEN : (pos < 10 ? C_RED : C_BLUE); }

// Virtual VRC25 wheel LEDs:
//   0..2   = left side, bottom -> top
//   3..17  = top strip, left -> right
//   18..20 = right side, top -> bottom
var v = [];
for (var i = 0; i < 21; i++) v[i] = OFF;

// TOP STRIP -- follows lights.lua RPM_LED_CONTROLLER:run() priority. The two engine
// boot/stall SWEEP animations are timed one-shots needing persistent state that SimHub's
// stateless formula can't hold, so they render as OFF (their end state): the top strip stays
// blank until the engine is running. This also stops cranking/idle from flickering shift LEDs
// (the "wrong at startup" bug).
if (ignitionOn && engRun) {
  if (antistall) {
    // antistallSequence: alternating LEDs in their base colours (~1 Hz)
    for (var a = 3; a <= 17; a++) v[a] = ((a - 3) % 2 === (phase(500) ? 0 : 1)) ? topColor(a - 3) : OFF;
  } else if (speed < 1 && clutch < 0.95 && rpm > 9800) {
    // startSequence: narrow launch-RPM windows near 10700 (not a low-rpm fill bar)
    var rpmGroup = rpm >= 10400 ? 150 : 50;
    for (var s = 0; s < 15; s++) {
      var target = 10700 - (50 * (15 - s));
      if (rpm >= target - rpmGroup && rpm < target) v[3 + s] = topColor(s);
    }
  } else if (pit) {
    // pitSequence: symmetric SPEED bar vs the pit limit (NOT a blue blink). Lit per the
    // in-game pit LUTs; each LED uses its base colour. Uses PIT_LIMIT (default 80 km/h).
    var sp = Math.round(speed);
    var uL = [1, 5, 10, 10, 15, 15, 25, 25, 25, 15, 15, 10, 10, 5, 1];
    var oL = [25, 25, 15, 15, 10, 10, 5, 0, 5, 10, 10, 15, 15, 25, 25];
    for (var pi = 0; pi < 15; pi++) {
      var lit = (sp <= PIT_LIMIT) ? (sp >= PIT_LIMIT - uL[pi]) : (sp < PIT_LIMIT + oL[pi]);
      if (lit) v[3 + pi] = topColor(pi);
    }
  } else {
    // shiftSequence + DRS
    if (drsActive) {
      v[3] = C_GREEN;
      v[4] = C_GREEN;
    } else if (drsAvail) {
      v[3] = C_GREEN;
    }
    for (var r = 0; r < 5; r++) if (shiftOn(r)) v[8 + r] = C_RED;
    // blue LEDs turn on TOGETHER at the final threshold -- matches the user's in-game observation
    // (their shift pattern = 2/3, whose blue cols are all 11500). Do NOT change to progressive.
    if (shiftOn(9)) {
      for (var bl = 0; bl < 5; bl++) v[13 + bl] = C_BLUE;
    }
  }
}

// SIDE info (INFO_LED_CONTROLLER) -- runs whenever ignition is on, independent of the engine
// boot gate above; each condition already checks engRun where the original does.
if (ignitionOn) {
  // left[1]  = engine && (gearFree || recharge || overtake)
  // left[2]  = engine && (gearFree || recharge || anti)
  // left[3]  = (engine && recharge) || caution
  // right[1] = overtake || gearFree     (crash flash omitted; no SimHub source)
  // right[2] = engine && (gearFree || anti)
  // right[3] = caution
  if (engRun && (gearFree || rechargeMode || eboost)) v[0] = C_BLUE;
  if (engRun && (gearFree || rechargeMode || kersAnti)) v[1] = C_RED;
  if ((engRun && rechargeMode) || caution) v[2] = C_YELL;

  if (eboost || gearFree) v[20] = C_BLUE;
  if (engRun && (gearFree || kersAnti)) v[19] = C_RED;
  if (caution) v[18] = C_YELL;
}

// Project the 21-LED VRC25 layout into the 26-LED physical loop.
out[2] = v[0];
out[3] = v[1];
out[4] = v[2];
for (var t = 0; t < 15; t++) out[5 + t] = v[3 + t];
out[20] = out[19];
out[21] = v[18];
out[22] = v[19];
out[23] = v[20];

return out;
