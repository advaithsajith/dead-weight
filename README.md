# Dead Weight

Part three of the Hanging Weight series, timeline B (Live Weight ending "The line is short tonight"). Twelve years after Dunmore Provisions closed, a salvage surveyor photographs five things for a valuation.

Play in the browser: https://advaithsajith.github.io/dead-weight/

## Controls
WASD move, mouse look, Shift run, E use, click or V night vision, F torch, Esc pause.

## Structure
1. Photograph the time clock, the cooler rail, the hanging scale, the foreman's card rack and the grinder. Each photograph changes something.
2. The fifth starts the line. Something in butcher paper comes for you. It can only be seen in night vision, and it only holds still while you watch it through the camera. The battery is short.
3. Three endings:
   - **Decommissioned** (the true ending): cut the mains in the breaker room, then walk out. Wes dies. Continues in Gross Weight.
   - **Survey Filed**: get out through the staff door. A lesser ending.
   - **Same Time Tomorrow**: clock in at the time clock. You become the new host, the road to the series' worst ending.

The title screen counts endings found. The last ending is saved as `hw.dead.ending`.

## Test hooks
`HW.dbg.begin()`, `HW.dbg.go(step 0-5)`, `HW.dbg.startLine()`, `HW.dbg.tp(tx, tz, yaw)`, `HW.dbg.setNV(bool)`, `HW.dbg.state()`, `HW.step(seconds)`. Set `HW.dbg.S.nolock = true` where pointer lock is unavailable. Run `python tools/bump.py` after editing js; `tools/make_html.py` regenerates `index.html` from Live Weight's.

## Windows download
`DeadWeight-win64.exe` on the [releases page](https://github.com/advaithsajith/dead-weight/releases) runs the same game in its own window. It needs Microsoft Edge or Chrome, installs nothing, and is not code-signed, so Windows SmartScreen will ask before the first run.
