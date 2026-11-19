Original prompt: Lets make a quick update, make the movement more fluid, its cell based now jumping to specific squares it should be fluid

- Claude's PR #6 landed on `main` during this work. It supplies the single movement implementation: continuous keyboard motion, a touch thumbstick, collision sliding, breadcrumb followers, and smooth click-to-walk. Our overlapping movement edits were discarded to keep one implementation.
- Added smoothly blended battle shots: behind the attacker, overhead, attacker/defender POV, and projectile follow shots for critical attacks. Attack pacing now depends on the acting unit's SPD and the battle speed setting.
- Added dodge, guard, and resistance reactions in the 3D arena and the 2D fallback. Battle turns wait for the camera sequence to finish before advancing.
- Rechecked Claude's merged continuous movement in Chromium: fractional and diagonal movement, collision, click-to-walk, and 3D view passed.
- Move unlocks now arrive at levels 2/3/4 for Special/Enhancer/Ultimate, with move teaching, equipping, and Dojo training at level 5. Existing saves backfill newly unlocked signature moves.
- Added overhead move names and trait activation effects in the 3D arena and 2D fallback. Traits also introduce themselves at battle start.
- Verified in Chromium: combat UI progression, critical shot sequencing, speed-based timing, miss/immune/resist/block reactions, overhead name visibility, progression at levels 1-5, old-save migration, level 4/5 teaching gate, and trait event emission. Inspected battle screenshots; no browser errors. Node syntax checks, diff check, and a 10-run battle simulation passed.
- Published the tested game files to GitHub `main` (`f805cff`) and version 4 of the existing private GPT site at https://anime-vs-adventure.rocbambino.chatgpt.site.
- Fixed Substitution to trigger on every incoming hit while the fighter has 0 stamina. Verified that Rin dodges repeated critical hits and Turret Shot at 0 ST, takes regular damage at 1 and 90 ST, and shows the dodge and trait callout in Chromium.
- Moved Willowmere's gate and overworld arrival to the north. Verified that towns require confirmation and that passing through, dismissing, and approaching again work in Chromium.
- Named attacks now hold their overhead title for one second before movement and projectile launch. Verified the hold and the delayed knockout in both renderers, including at faster battle speed, and checked Auto battle through the normal UI.
- Restored rotating battle views after the fixed camera felt too static. Regular attacks use one sweep through impact, and critical hits can follow a projectile or shift to the defender’s perspective. Checked continuous transitions and team framing at desktop and phone sizes in Chromium.
- Set the idle battle camera to orbit for five seconds between steady close-ups that alternate between enemy and party fighters. Attack shots interrupt the cycle and blend from the active camera view.
