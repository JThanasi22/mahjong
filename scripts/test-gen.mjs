import { generateLevel } from "../lib/game/generator.ts";
import { verifySolvable } from "../lib/game/solver.ts";
import { TIERS, getTierConfig } from "../lib/game/tiers.ts";

const ASPECTS = [0.5, 0.62, 0.8, 1.3]; // portrait phone → landscape
const PER = 12;

let worst = 0;
let failures = 0;

for (const tier of TIERS) {
  const want = getTierConfig(tier).tileCount;
  for (const aspect of ASPECTS) {
    for (let i = 0; i < PER; i++) {
      const start = Date.now();
      const b = generateLevel(tier, `seed-${i}`, aspect);
      const ms = Date.now() - start;
      worst = Math.max(worst, ms);

      const maxZ = Math.max(...b.tiles.map((t) => t.position.z));
      const ok =
        b.tiles.length === want &&
        b.tiles.length % 2 === 0 &&
        maxZ >= 1 &&
        verifySolvable(b.tiles);
      if (!ok) {
        failures++;
        console.error(
          `FAIL ${tier} aspect=${aspect} seed=${i} count=${b.tiles.length}/${want} maxZ=${maxZ}`
        );
      }
    }
  }
}

console.log(
  failures === 0
    ? `OK — all tiers/aspects solvable, exact count, with depth. worst gen ${worst}ms`
    : `${failures} FAILURES (worst gen ${worst}ms)`
);
process.exit(failures === 0 ? 0 : 1);
