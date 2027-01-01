# Pixeledcraft roadmap to Minecraft 1.18

Audit of v0.35 from code searches, not play-testing. The 1.18 list is from general knowledge, so check details against the Minecraft Wiki as you build.
✅ in the game · 🟡 simple or partial · ❌ missing

## 1. World
- 🟡 Height: 128 (tall worlds); target -64 to 320, chunk sections
- 🟡 Terrain: biomes, rivers, oceans, caves, ravines
- ✅ Noise caves, aquifers, deepslate layer and variants, height-based ores, copper, amethyst geodes (v0.38)
- 🟡 Biomes left: peaks, meadow, grove, snowy slopes, mushroom fields, dripstone caves, ocean/forest/taiga variants, ice spikes, sunflower plains, bamboo jungle
- 🟡 Structures: dungeons only. ❌ village, mineshaft, stronghold, desert pyramid, jungle temple, igloo, witch hut, pillager outpost, monument, mansion, shipwreck, ocean ruin, buried treasure, ruined portal, fossil
- ❌ Nether: 5 biomes, fortress, bastion, portals
- ❌ End: islands, cities, ships, gateways
- 🟡 Light, liquids, weather. ❌ thunder, freezing, snow layers, waterlogging, fire spread, bubble columns

## 2. Mobs
- ✅ Pig, cow, sheep, chicken, zombie, skeleton, spider, slime (plus your own shade)
- ❌ Farm and mounts: horse, donkey, mule, skeleton horse, llama, trader llama, mooshroom, rabbit, goat, strider
- ❌ Wild and pets: wolf, cat, ocelot, fox, parrot, bat, bee, panda, polar bear, turtle
- ❌ Water: cod, salmon, pufferfish, tropical fish, squid, glow squid, dolphin, axolotl
- ❌ Hostile: creeper, enderman, endermite, cave spider, silverfish, husk, stray, drowned, zombie villager, witch, phantom, guardian
- ❌ Illagers: pillager, vindicator, evoker, vex, ravager
- ❌ Nether and End: blaze, ghast, magma cube, wither skeleton, piglin, piglin brute, zombified piglin, hoglin, zoglin, shulker
- ❌ Helpers: villager, wandering trader, iron golem, snow golem
- ❌ Bosses: Ender Dragon, Wither, Elder Guardian
- ❌ Systems: pathfinding, saved mobs, baby and variant behaviour, mob sounds

## 3. Blocks and items
Per-item ticks live in ITEMS.md (last updated v0.29). Colours and wood sets are largely done.
- ❌ Plants: remaining saplings, leaves, flowers, vines, kelp, seagrass, azalea, dripleaf, moss, mushrooms, cactus growth
- ❌ Stone: remaining stairs, slabs, walls, polished/brick/cracked/chiselled sets, deepslate, blackstone, quartz, prismarine, end stone
- ❌ Copper stages and waxing, coral sets
- ❌ Utility: ladder, scaffolding, chain, lantern, barrel, ender chest, shulker box behaviour, beacon, conduit, jukebox, lectern, cauldron, bell, lodestone, respawn anchor, TNT, item frame, painting, armour stand, flower pot, heads
- ❌ Job blocks: cartography, fletching and smithing tables, loom, grindstone, stonecutter, composter, blast furnace, smoker, campfire, brewing stand
- 🟡 Tools and armour: tiers, durability, bow, shield. ❌ netherite, crossbow, trident, elytra, shears, flint and steel, compass, clock, spyglass, lead, name tag, horse armour, firework rocket, ender pearl, eye of ender
- ❌ Food: carrot, potato, beetroot, melon, pumpkin pie, cake, cookie, stews, cooked fish, golden apple, golden carrot, berries, honey
- ❌ Materials: mob drops, ingots and nuggets, shards, shells, crystals, rods
- ❌ Potions, tipped arrows, enchanted books, spawn eggs, music discs, banner patterns

## 4. Gameplay
- 🟡 Crafting and smelting (timed). ❌ full recipes, fuels, stonecutting, smithing, repair
- 🟡 Farming, breeding, fishing. ❌ other crops, bone meal, tree growth variety, loot tables
- 🟡 Health, hunger, experience, drowning. ❌ status effects, fall-damage modifiers, critical hits, attack cooldown, knockback checks
- ❌ Enchanting, anvil, brewing, villager trading, raids, advancements
- ❌ Redstone: dust, torch, repeater, comparator, lever, working buttons and plates, piston, observer, hopper, dropper, dispenser, lamp, note block, target, daylight sensor, sculk sensor, doors driven by power
- 🟡 Boats (held over water). ❌ sitting in boats, all rails and minecarts, mounts
- 🟡 Survival, creative, difficulty, commands. ❌ adventure, spectator, hardcore, game rules, world border
- ❌ Two-block beds that set spawn

## 5. Interface
- 🟡 Title, world list, pause, options, inventory, chest, crafting, furnace, chat, F3, maps, texture packs
- ❌ Drag-splitting and shift-move, tooltips, recipe book, creative tabs and search
- ❌ Screens for enchanting, anvil, brewing, trading, hopper, horse, beacon
- ❌ Boss bar, effect icons, air bubbles and armour bar (verify), advancement tree, statistics, subtitles
- ❌ Key and touch-control rebinding, FOV/render distance/accessibility options (verify), seed and world-type choices, death screen details, credits

## 6. Audio, tech, multiplayer
- 🟡 Synthesised effects. ❌ music, ambience, positional sound
- ❌ Particles and animations for the new content, third-person views (verify)
- ❌ Background-thread chunk building, IndexedDB saves, save versioning and backup export
- ❌ LAN and servers, player skins

## Order of work
| Version | Goal | Done when |
|-|-|-|
| 0.36 🟡 | Terrain generation in a worker and lighting for new chunks in a worker (v0.37, test on phone); meshing still to move | Flying is smooth |
| 0.37 | Chunk sections, safer save format, saved mobs | Old worlds load |
| 0.38 🟡 | Noise caves, aquifers, deepslate transition & variants, height-based ores, copper veins, amethyst geodes (done); full -64..320 height & remaining biomes next | 1.18-style terrain runs well on your phone |
| 0.43-0.47 | Items, food, farming, smelting blocks | Survival start needs no commands |
| 0.48-0.55 | Pathfinding and all overworld mobs | Each behaves distinctly |
| 0.56-0.62 | Structures, villages, trading, raids | Exploring pays off |
| 0.63-0.68 | Enchanting, brewing, effects, advancements | XP has a use |
| 0.69-0.76 | Redstone, rails, vehicles | Farms can be automated |
| 0.77-0.86 | Nether, End, bosses | Game can be finished |
| 0.87-1.0 | Interface, audio, modes, multiplayer | Release |

Rule for every version: `node tests/check.js` passes, an old save loads, ITEMS.md and this file are updated.
If you share the game publicly, use your own names, art, sounds and creature designs.
