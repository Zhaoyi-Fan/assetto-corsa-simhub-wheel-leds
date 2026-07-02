# Assetto Corsa → SimHub Wheel LEDs (VRC FA25 replica)

A [SimHub](https://www.simhubdash.com/) LED profile that replicates the in-game formula wheel's
LED behaviour — shift lights, DRS, hybrid overtake, pit limiter, flags — onto a **physical
26-LED rim** (WKSim). Import-only: one `ScriptedContent` JavaScript container, no plugin build
or recompile required.

Built for the VRC Formula Alpha 2025 car; the mapping mirrors that car's `lights.lua`
(e.g. the side "eboost" LEDs follow manual hybrid overtake, as VRC25 does — VRC24's automatic
red-zone eboost is intentionally not reproduced).

## Physical LED layout (26-LED rim, confirmed)

```
LEFT   idx  0 (bottom) → 4 (top)
TOP    idx  5 (left)   → 20 (right)
RIGHT  idx 21 (top)    → 25 (bottom)
```

The replica maps the car's virtual wheel onto these as documented in the header of
[`vrc_fa25_replica_wheel_leds.js`](vrc_fa25_replica_wheel_leds.js).

## Files

| File | Purpose |
|---|---|
| `vrc_fa25_replica_wheel_leds.js` | The LED logic (the source of truth). |
| `VRC_FA25_Replica_Wheel_LEDs.ledsprofile` | Importable SimHub profile wrapping the JS. |
| `VRC_FA25_LED_CALIBRATION.ledsprofile` | A calibration profile to verify LED index order. |

## Install

No build needed — the profiles import directly into SimHub.

1. Download `VRC_FA25_Replica_Wheel_LEDs.ledsprofile` from the
   [latest release](../../releases/latest) (don't copy-paste from the GitHub file view —
   download the actual file).
2. In SimHub → **Arduino / RGB LEDs → Import profile**, pick the downloaded `.ledsprofile`.
3. Assign it to your device and map 26 LEDs.
4. **Known SimHub quirk:** the first import can offset every LED by +1. If so, toggle
   `StartPosition` once in the LED editor to correct it.
5. Optional: import `VRC_FA25_LED_CALIBRATION.ledsprofile` (also in the release) to confirm
   index 0 is where you expect before racing.

## Notes

Contains only my own original LED logic and profiles — no VRC mod files (`lights.lua`, LUTs,
car data) are included or redistributed. Not affiliated with or endorsed by the VRC Modding Team.

## License

MIT — see [LICENSE](LICENSE).
