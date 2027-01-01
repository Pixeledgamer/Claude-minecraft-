# Pixeledcraft roadmap to Minecraft 1.18

Audited against actual codebase state at **v0.43.1**. The 1.18 list is from general knowledge, so check details against the Minecraft Wiki as you build.

✅ in the game · 🟡 simple or partial · ❌ missing

## 1. World
- 🟡 Height: 128 (`high` worlds) with chunk sections (`ALL_SECTIONS`); ❌ target -64 to 320
- 🟡 Terrain: biomes, rivers, oceans, ravines, 3D noise caves (v0.38)
- ✅ Noise caves, aquifers, deepslate layer and variants, height-based ores, copper, amethyst geodes (v0.38)
- ✅ Biomes: jagged/frozen/stony peaks, meadow, grove, snowy slopes, mushroom fields, dripstone & lush caves (incl. HUD/F3 underground detection), ocean variants (deep/cold/lukewarm/warm coral reefs/frozen icebergs), forest variants (birch/old growth birch/dark/flower), taiga variants (taiga/old growth/snowy), ice spikes, sunflower plains, bamboo jungle (v0.39)
- ✅ Structures: dungeon, village, mineshaft, stronghold, desert pyramid, jungle temple, igloo, witch hut, pillager outpost, ocean monument, woodland mansion, shipwreck, ocean ruin, buried treasure, ruined portal, fossil — all biome-gated, chunk-bounded, and stocked with loot chests (v0.40)
- ✅ Nether: 5 biomes (Nether Wastes, Crimson Forest, Warped Forest, Soul Sand Valley, Basalt Deltas), lava sea, glowstone clusters, ancient debris, Nether Fortress, Bastion Remnant, Nether Portals & Flint and Steel, separate dimension saves, biome-tinted fog, `/nether` & `/overworld` commands (v0.41)
- ✅ The End: central floating island, 8 obsidian pillars with glowstone caps, bedrock exit fountain & End Portal, void gap, outer End islands with Chorus Plants/Flowers, End Cities, floating End Ships with loot chests, End Gateways (central ↔ outer warp), End Rods, Eye of Ender, separate dimension saves, starry indigo fog, `/end` command (v0.42)
- ✅ Light, liquids, weather (v0.43): sky/block light & glowing amethyst/portals/gateways/end rods/fire in worker; flowing liquids; thunderstorms with sky flash, synthesized thunder SFX & lightning ignition (blocked by nearby `Lightning Rod`); cold-biome freezing (`Ice`) & `Snow Layer` accumulation; `waterlogged` state tracking (bucket pour/drain, breaking restores water, per-dimension saves — translucent sub-mesh inside shaped blocks still pending); `Fire` spread, rain/water extinguish, eternal burn on Netherrack/Soul Sand/Soul Soil & survival damage; bubble columns (`Soul Sand` upward lift, `Magma Block` downward pull, breath refill & HUD indicator)

## 2. Mobs
- ✅ Pig, cow, sheep, chicken, zombie, skeleton, spider, slime (plus your own shade)
- 🟡 Systems: passive animal saving & restore (`animals` in IndexedDB), basic breeding/baby growth (`young`). ❌ pathfinding, hostile mob saving, mob sounds, variant behaviour
- ❌ Farm and mounts: horse, donkey, mule, skeleton horse, llama, trader llama, mooshroom, rabbit, goat, strider
- ❌ Wild and pets: wolf, cat, ocelot, fox, parrot, bat, bee, panda, polar bear, turtle
- ❌ Water: cod, salmon, pufferfish, tropical fish, squid, glow squid, dolphin, axolotl
- ❌ Hostile: creeper, enderman, endermite, cave spider, silverfish, husk, stray, drowned, zombie villager, witch, phantom, guardian
- ❌ Illagers: pillager, vindicator, evoker, vex, ravager
- ❌ Nether and End: blaze, ghast, magma cube, wither skeleton, piglin, piglin brute, zombified piglin, hoglin, zoglin, shulker
- ❌ Helpers: villager, wandering trader, iron golem, snow golem
- ❌ Bosses: Ender Dragon, Wither, Elder Guardian

## 3. Blocks and items
Per-item ticks live in `ITEMS.md` (header updated v0.43; full per-item audit pending). Colours and wood sets are largely done.
- 🟡 Plants & coral: `Sunflower`, `Bamboo`, 5 warm-ocean coral blocks (v0.39), `Chorus Plant`, `Chorus Flower` (v0.42); basic flowers/mushrooms/crops exist. ❌ remaining saplings, leaves, vines, kelp, seagrass, azalea, dripleaf, moss growth, cactus growth, coral fans/dead corals
- 🟡 Stone & deepslate: full deepslate layer, horizontal slate texture, `Deepslate` → `Cobbled Deepslate` drop, and full crafting/smelting chain (`Cobbled` → `Polished` → `Bricks` → `Tiles`, `Cracked`, `Chiseled`, slabs/stairs/walls) done (v0.38); `Tuff`, `Calcite`, `Smooth Basalt` in worldgen. ❌ remaining non-deepslate stone variants, blackstone, quartz, prismarine, end stone crafting sets
- 🟡 Copper: 4 oxidation stages (plain & waxed), ore, deepslate ore, raw copper, ingot, nugget, blocks, doors, trapdoors, bars, lanterns, chains, chests, lightning rod recipe & smelting done. ❌ live oxidation tick & waxing mechanic
- 🟡 Dimension & utility blocks: `Nether Portal` & `Flint and Steel` (v0.41), `End Portal`, `End Gateway`, `End Rod`, `Eye of Ender` (v0.42), `Snow Layer`, `Fire`, `Ice` (v0.43). ❌ ladder, scaffolding, chain placement, barrel, ender chest, shulker box behaviour, beacon, conduit, jukebox, lectern, cauldron, bell, lodestone, respawn anchor, TNT, item frame, painting, armour stand, flower pot, heads
- ❌ Job blocks: cartography, fletching and smithing tables, loom, grindstone, stonecutter, composter, blast furnace, smoker, campfire, brewing stand
- 🟡 Tools and armour: tiers, durability, bow, shield, `Flint and Steel`, `Eye of Ender`, pickaxe mining rules for deepslate/tuff/calcite/basalt/dripstone/amethyst. ❌ netherite, crossbow, trident, elytra, shears, compass, clock, spyglass, lead, name tag, horse armour, firework rocket, ender pearl
- ❌ Food: carrot, potato, beetroot, melon, pumpkin pie, cake, cookie, stews, cooked fish, golden apple, golden carrot, berries, honey
- 🟡 Materials: coal, raw iron/gold/copper, ingots, nuggets, diamond, emerald, lapis, redstone dust, amethyst shard, flint, netherite scrap. ❌ remaining mob drops, shards, shells, crystals, rods
- ❌ Potions, tipped arrows, enchanted books, spawn eggs, music discs, banner patterns

## 4. Gameplay
- 🟡 Crafting and smelting (timed): Coal item, Coal ore & Planks fuel; smelts sand, iron/deepslate iron, raw iron/gold/copper, copper/deepslate copper, gold/deepslate gold, cobbled deepslate, deepslate bricks/tiles, ancient debris; recipes for `Flint and Steel`, `Eye of Ender`, `Bamboo Planks`, `Yellow Dye`, deepslate variants, lightning rod. ❌ full recipes, remaining fuels, stonecutting, smithing, repair
- 🟡 Farming, breeding, fishing. ❌ other crops, bone meal, tree growth variety, full loot tables
- 🟡 Health, hunger, experience, drowning (`air` bubbles & bubble-column refill synced in v0.43), fire contact damage (v0.43). ❌ status effects, fall-damage modifiers, critical hits, attack cooldown, knockback checks
- 🟡 Dimensions & portals: Overworld ↔ Nether (8:1 scaling, safe arrival portal), Overworld ↔ The End (obsidian arrival platform), End Gateway central ↔ outer island warp, separate saved `dimStore` per dimension. ❌ portal auto-frame validation
- ❌ Enchanting, anvil, brewing, villager trading, raids, advancements
- ❌ Redstone: dust, torch, repeater, comparator, lever, working buttons and plates, piston, observer, hopper, dropper, dispenser, lamp, note block, target, daylight sensor, sculk sensor, doors driven by power
- 🟡 Boats (held over water). ❌ sitting in boats, all rails and minecarts, mounts
- 🟡 Survival, creative, difficulty, commands (`/time`, `/weather clear|rain|thunder`, `/tp`, `/gamemode`, `/give`, `/seed`, `/xp`, `/nether`, `/end`, `/overworld`). ❌ adventure, spectator, hardcore, game rules, world border
- 🟡 Beds set spawn and skip night (single-block). ❌ two-block beds

## 5. Interface
- 🟡 Title, world list, pause, options, inventory, chest, crafting, furnace, chat, F3 (shows surface, cave, Nether & End biomes), maps, texture packs
- 🟡 HUD: hearts, food, air bubbles, defence/shield readout, level, biome. ❌ armour bar icon strip (verify), effect icons, boss bar, advancement tree, statistics, subtitles
- ❌ Drag-splitting and shift-move, tooltips, recipe book, creative tabs and search
- ❌ Screens for enchanting, anvil, brewing, trading, hopper, horse, beacon
- ❌ Key and touch-control rebinding, FOV/render distance/accessibility options (verify), seed and world-type choices, death screen details, credits

## 6. Audio, tech, multiplayer
- 🟡 Synthesised effects. ❌ music, ambience, positional sound
- ❌ Particles and animations for the new content, third-person views (verify)
- 🟡 Tech: terrain generation & lighting in Web Worker (verified across Overworld, Nether & End), chunk sections, IndexedDB saves (with safe `localStorage` migration & per-dimension `dimStore` including `waterlogged` and `flows`). ❌ background-thread chunk meshing, save versioning and backup export
- ❌ LAN and servers, player skins

## Order of work
| Version | Status | Goal | Done when |
|-|-|-|-|
| 0.36–0.37 | 🟡 | Terrain & lighting in a worker, chunk sections, IndexedDB saves; meshing still to move | Flying is smooth |
| 0.38 | ✅ | Noise caves, aquifers, deepslate transition & variants, height-based ores, copper veins, amethyst geodes | Verified in `tests/check.js` |
| 0.39 | ✅ | Full 1.18 biome suite (33 surface + 2 cave biomes), sunflower, bamboo, coral blocks | Verified in `tests/check.js` |
| 0.40 | ✅ | All 16 overworld structures (biome-gated, chunk-bounded, loot chests) | Verified in `tests/check.js` |
| 0.41 | ✅ | Nether dimension: 5 biomes, lava sea, ancient debris, Fortress, Bastion, portals, Flint and Steel | Verified in `tests/check.js` |
| 0.42 | ✅ | The End: central island, pillars, outer islands, Chorus, End Cities/Ships, Gateways, Eye of Ender | Verified in `tests/check.js` |
| 0.43 / 0.43.1 | ✅ | Thunderstorms, freezing, `Snow Layer`, waterlogging state, fire spread, bubble columns; menu & block-edit framerate fix (surgical light/chunk invalidation, cached time-sliced `<img>` icons, paused menu rendering, debounced saves) | Verified in `tests/check.js` |
| 0.44–0.47 | ⬜ | Full -64 to 320 world height, waterlogged sub-mesh rendering, live copper oxidation, items, food, farming, smelting blocks | Survival start needs no commands |
| 0.48–0.55 | ⬜ | Pathfinding and all overworld mobs | Each behaves distinctly |
| 0.56–0.62 | ⬜ | Villager trading, raids, structure mob spawns | Exploring pays off |
| 0.63–0.68 | ⬜ | Enchanting, brewing, effects, advancements | XP has a use |
| 0.69–0.76 | ⬜ | Redstone, rails, vehicles | Farms can be automated |
| 0.77–0.86 | ⬜ | Bosses (Ender Dragon, Wither, Elder Guardian) & Nether/End mobs | Game can be finished |
| 0.87–1.0 | ⬜ | Interface, audio, modes, multiplayer | Release |

Rule for every version: `node tests/check.js` passes, an old save loads, `ITEMS.md` and this file are updated.

If you share the game publicly, use your own names, art, sounds and creature designs.
