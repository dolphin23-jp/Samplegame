# Generated art assets (walk sprites, trainers, buildings, props, ground textures, battle backgrounds, battle effects, monster sprites, portraits)

Everything below is original: prompts describe the game's own characters/places and never name existing games, franchises or characters; no text in images. Raw AI images are archived as lossless WebP (`exact=True`) under `art/<area>/raw/`; every game PNG can be rebuilt from them with

```
tools/pixelize/build_more_assets.sh [chars|trainers|buildings|props|tex|battle|all]
```

(verified: a full `all` rebuild reproduces all 176 PNGs byte-for-byte; the 3 battle-facility PNGs added later — `battle/facility`, `trainers/mikaze`, `field/chars/mikaze` — were re-checked with the `battle` and `trainers` sections; the facility building `buildings/kazashirube` added with the doubles mode was re-checked with the `buildings` section, which left every other building PNG byte-identical). Full prompt texts: `art/chars/prompts_walk.json`, `art/trainers/prompts_trainers.json`, `art/buildings/prompts_buildings.json`, `art/props/prompts_props.json`, `art/tex/prompts_tex.json`, `art/battle/prompts_battle.json`. Contact sheets: `art/preview/{chars_walk,trainers,buildings,props,textures,battle_bgs}.png`.

## Spend

| Category | Model | Jobs | Cost |
|---|---|---|---|
| Walk sheets (45 + 2 redraws) | Higgsfield `gpt_image_2_6` 1k medium, transparent | 47 | 47 credits |
| Trainer portraits (12 sheets of 3 + player_back; 1 retry) | `gpt_image_2_6` 3:2 1k medium, walk-sheet jobs as image references | 13 (+1 safety-blocked, refunded) | 13 credits |
| Buildings (7 sheets + 2 redraws) | `gpt_image_2_6` 3:2 1k medium, style ref = `house_red.png` | 9 | 9 credits |
| Props (6 sheets + 1 redraw) | `gpt_image_2_6` 3:2 1k medium | 7 | 7 credits |
| Battle backgrounds | Gemini `gemini-nano-banana-2.1` 16:9 (tools/gen/gemini_image.py) | 16 | $2.41 |
| Ground textures | Gemini `gemini-nano-banana-2.1` 1:1 | 14 | $2.09 |
| Battle effects (41 families + 5 recipe tests / redraws) | `gpt_image_2_6` native animated GIF 288×288 (1 test with `nano_banana_2_1`) | 46 (+2 failed, not charged) | 46.5 credits |
| Postgame battle facility: battle bg `facility` | Higgsfield `nano_banana_2_1` 16:9 1k | 1 | 1.5 credits |
| Postgame battle facility: master `mikaze` walk sheet + portrait | `gpt_image_2_6` 1k medium (walk: transparent; portrait: 2:3, walk-sheet job as image reference) | 2 | 2 credits |
| Postgame battle facility: building `kazashirube` (sheet b10, 2 designs) | `gpt_image_2_6` 3:2 1k medium, transparent, style ref = house_red + trial + heal | 1 | 1 credit |
| **Total** | | | **127 Higgsfield credits, ≈ $4.49 Gemini** |

Per-asset cost = sheet cost ÷ objects on the sheet (walk sheet 1 credit; portrait 1/3 credit; building 1/2–1/3; prop 1/8–1/2; Gemini ≈ $0.15 each).

## Walk sheets → `public/sprites/field/chars/<name>.png` (384×48, 12 frames 32×48: rows down/left/right/up × left-step/stand/right-step)

Source `art/chars/raw/<name>_gpt.webp` (one character per sheet), `gpt_image_2_6`, 1 credit each. Pipeline: regrid (re-lay the 12 figures on an even 3×4 grid) → `sheet.py --grid 3x4 --fit-h <h> --colors 24 --dark-bias 1.15`.

| name | source | prompt summary |
|---|---|---|
| kai | kai_gpt.webp | A confident 12-year-old boy rival with spiky dark teal hair, an orange hoodie, a… |
| tsukumo | tsukumo_gpt.webp | A friendly professor in his 40s with messy grey hair tied back in a short ponytail,… |
| mama | mama_gpt.webp | A kind young mother with a long brown ponytail, a white apron over a pale yellow dress,… |
| kai_mama | kai_mama_gpt.webp | A cheerful mother with short dark hair, a lavender cardigan over a white blouse, a long… |
| hayate | hayate_gpt.webp | A young woman pilot with short silver hair, aviator goggles resting on top of her head,… |
| hotaru | hotaru_gpt.webp | A gentle 14-year-old girl with a wide straw hat, a green rain poncho, shoulder-length… |
| tetsuji | tetsuji_v2_gpt.webp | A burly miner with a big bushy black beard, a yellow mining helmet with a headlamp, blue… |
| raika | raika_gpt.webp | An energetic engineer girl with short yellow-blonde twin tails, a yellow-and-black… |
| nagisa | nagisa_gpt.webp | A calm woman with long wavy aqua hair, a navy wetsuit with a flowing turquoise sarong… |
| kagari | kagari_gpt.webp | A hot-blooded blacksmith man with spiky red-brown hair, a red headband, a red happi coat… |
| miko | miko_gpt.webp | A mysterious girl with very long straight black hair, a white kimono top with pale… |
| ryuzen | ryuzen_gpt.webp | An old dragon master with a long white beard and white hair, a dark blue robe, a deep… |
| e_hyoka | e_hyoka_gpt.webp | An elegant woman with long pale blue hair, an icy blue long coat with white fur trim, a… |
| e_gouki | e_gouki_gpt.webp | A bald muscular martial artist with a black gi, a red belt, wrapped ankles and bare… |
| e_yami | e_yami_gpt.webp | A sly young man with a black hood, a dark mask covering his mouth, a black long coat… |
| e_hime | e_hime_gpt.webp | A graceful lady with long wavy pink hair, a pastel pink dress with ribbons, holding a… |
| champion | champion_gpt.webp | A tall young woman champion with wind-swept long light blonde hair, a white long coat… |
| yunagi | yunagi_gpt.webp | A tall villain leader man with sleek dark hair, a dusk-purple long coat with a golden… |
| shigure | shigure_gpt.webp | A villain admin woman with a dark indigo bob cut, an indigo uniform with a silver… |
| tsumuji | tsumuji_gpt.webp | A wiry villain admin man with wild spiky green hair, goggles on his forehead, a purple… |
| grunt_m | grunt_m_gpt.webp | A male villain grunt in a dusk-purple hooded uniform with a yellow crescent moon emblem… |
| grunt_f | grunt_f_gpt.webp | A female villain grunt in a dusk-purple uniform with a short skirt, a purple cap with a… |
| boy | boy_gpt.webp | A cheerful young boy with short black hair, a green t-shirt, blue shorts, white sneakers |
| girl | girl_gpt.webp | A cheerful young girl with brown pigtails, a pink dress, red shoes |
| man | man_gpt.webp | An ordinary adult man with short brown hair, a beige shirt with rolled sleeves, dark… |
| woman | woman_gpt.webp | An ordinary adult woman with shoulder-length chestnut hair, a light blue blouse, a long… |
| oldman | oldman_gpt.webp | A kind old man, bald with white hair on the sides and a white mustache, a brown vest… |
| oldwoman | oldwoman_gpt.webp | A kind old woman with grey hair in a bun, small glasses, a purple cardigan, a long dark… |
| hiker | hiker_gpt.webp | A sturdy hiker man with a brown beard, a green bucket hat, an orange outdoor jacket,… |
| swimmer_m | swimmer_m_gpt.webp | A sporty young man swimmer with short black hair, swim goggles on his forehead, a… |
| swimmer_f | swimmer_f_gpt.webp | A sporty young woman swimmer with an orange ponytail, swim goggles on her head, a blue… |
| fisher | fisher_gpt.webp | A fisherman with a bucket hat, an olive fishing vest over a white shirt, rolled-up brown… |
| scientist | scientist_gpt.webp | A young scientist with short messy hair, large round glasses, a white lab coat, holding… |
| worker | worker_gpt.webp | A construction worker with an orange hard hat, an orange high-visibility vest over a… |
| sailor | sailor_gpt.webp | A sailor with a white sailor cap, a blue-and-white striped shirt, navy trousers, a short… |
| bugkid | bugkid_v2_gpt.webp | A young kid with messy light brown hair, a wide straw hat with a green band, a light… |
| lass | lass_gpt.webp | A stylish girl with long straight blonde hair and a red hairband, a white blouse with a… |
| ace_m | ace_m_gpt.webp | An elite-looking young male trainer with neat blue hair, a sharp white-and-navy jacket,… |
| ace_f | ace_f_gpt.webp | An elite-looking young female trainer with a long dark red ponytail, a sharp… |
| shrine | shrine_gpt.webp | A middle-aged shrine keeper man with a white robe, light blue hakama trousers, a small… |
| nurse | nurse_gpt.webp | A heal-house attendant young woman with pink hair in a bun, a white cap with a small… |
| clerk | clerk_gpt.webp | A friendly shop clerk young man with short brown hair, a green apron over a white shirt,… |
| guard | guard_gpt.webp | A town guard with a navy blue uniform, a peaked cap, white gloves, black boots |
| mystic | mystic_gpt.webp | A fortune teller woman with long silver hair, a dark purple hooded shawl, golden… |
| skier | skier_gpt.webp | A skier with a red ski jacket, a knit beanie with a pompom, ski goggles on the forehead,… |
| mikaze | mikaze_gpt.webp | A tall calm man in his thirties who is the master of a battle hall in the sky: swept-back… (battle-facility master) |

Rejected (kept only as raw): `tetsuji_v1_gpt.webp` (red shirt + blue overalls + moustache looked like a famous plumber), `bugkid_v1_gpt.webp` (straw hat with red band looked like a famous manga hero).

## Trainer portraits → `public/sprites/trainers/<name>.png` (full body, front, transparent, tallest ≈156 px)

Three characters per sheet (`art/trainers/raw/sheet_pN_gpt.webp`), the characters' walk-sheet jobs as references; `cutfit --fit-h 156 --colors 28 --gap 3` (one scale per sheet, palette per character). 1 credit per sheet.

| name | source | prompt summary |
|---|---|---|
| kai | sheet_p1_gpt.webp | a confident 12-year-old boy with spiky dark teal hair, an orange hoodie, a sky-blue… |
| hayate | sheet_p1_gpt.webp | a young woman aviator with short silver hair, aviator goggles on her head, a brown… |
| hotaru | sheet_p1_gpt.webp | a gentle 14-year-old girl with a wide straw hat, a green rain poncho, shoulder-length… |
| raika | sheet_p2_gpt.webp | an energetic engineer girl with yellow-blonde twin tails, a lightning-bolt hairpin,… |
| nagisa | sheet_p2_gpt.webp | a calm woman with long wavy aqua hair, a navy wetsuit with a flowing turquoise sarong… |
| kagari | sheet_p2_gpt.webp | a hot-blooded blacksmith man with spiky red-brown hair, a red headband, a red happi coat… |
| miko | sheet_p3_gpt.webp | a mysterious girl with very long straight black hair, a white kimono top with pale… |
| ryuzen | sheet_p3_gpt.webp | an old dragon master with a long white beard and long white hair tied up, a dark blue… |
| tetsuji | sheet_p3_gpt.webp | a burly miner with a big bushy black beard, a yellow mining helmet with a headlamp, blue… |
| e_hyoka | sheet_p4_gpt.webp | an elegant woman with long pale blue hair, a snowflake hair ornament, an icy blue long… |
| e_gouki | sheet_p4_gpt.webp | a bald muscular martial artist in a black gi with a red belt, bare feet, in a fighting… |
| e_yami | sheet_p4_gpt.webp | a sly young man in a black hood with a dark mask over his mouth, a black long coat with… |
| e_hime | sheet_p5_gpt.webp | a graceful lady with long wavy pink hair with a white rose ornament, a pastel pink… |
| champion | sheet_p5_gpt.webp | a tall young woman champion with wind-swept long light blonde hair, a white long coat… |
| yunagi | sheet_p5_gpt.webp | a tall villain leader man with sleek dark hair, a dusk-purple long coat with a golden… |
| shigure | sheet_p6_gpt.webp | a villain admin woman with a dark indigo bob cut, an indigo uniform with a silver… |
| tsumuji | sheet_p6_gpt.webp | a wiry villain admin man with wild spiky green hair, goggles on his forehead, a purple… |
| grunt_m | sheet_p6_gpt.webp | a male villain grunt in a dusk-purple hooded uniform with a yellow crescent moon emblem… |
| grunt_f | sheet_p7_gpt.webp | a female villain grunt in a dusk-purple uniform with a short skirt, a purple cap with a… |
| scientist | sheet_p7_gpt.webp | a young scientist with short messy brown hair, large round glasses, a white lab coat,… |
| worker | sheet_p7_gpt.webp | a construction worker with an orange hard hat, an orange high-visibility vest over a… |
| boy | sheet_p8_gpt.webp | a cheerful young boy with short black hair, a green t-shirt, blue shorts, white… |
| girl | sheet_p8_gpt.webp | a cheerful young girl with brown pigtails with pink bows, a pink dress, red shoes, waving |
| bugkid | sheet_p8_gpt.webp | a young kid with messy light brown hair, a wide straw hat with a green band, a light… |
| hiker | sheet_p9_gpt.webp | a sturdy hiker man with a brown beard, a green bucket hat, an orange outdoor jacket,… |
| swimmer_m | sheet_p9_gpt.webp | sporty adult male swimmer, black hair, goggles on forehead, blue sleeveless rash guard,… |
| swimmer_f | sheet_p9_gpt.webp | sporty adult female swimmer, orange ponytail, goggles, blue short-sleeved rash guard… |
| fisher | sheet_p10_gpt.webp | a fisherman with a bucket hat, an olive fishing vest over a white shirt, rolled-up brown… |
| sailor | sheet_p10_gpt.webp | a sailor with a white sailor cap, a blue-and-white striped shirt, navy trousers, a short… |
| oldman | sheet_p10_gpt.webp | a kind old man, bald with white hair on the sides and a white mustache, a brown vest… |
| lass | sheet_p11_gpt.webp | a stylish girl with long straight blonde hair and a red hairband, a white blouse with a… |
| ace_m | sheet_p11_gpt.webp | an elite-looking young male trainer with neat blue hair, a sharp white-and-navy jacket,… |
| ace_f | sheet_p11_gpt.webp | an elite-looking young female trainer with a long dark red ponytail, a sharp… |
| shrine | sheet_p12_gpt.webp | a middle-aged shrine keeper man with a white robe, light blue hakama trousers, a small… |
| mystic | sheet_p12_gpt.webp | a fortune teller woman with long silver hair, a dark purple hooded shawl, golden… |
| skier | sheet_p12_gpt.webp | a young woman skier with brown hair, a red ski jacket, a knit beanie with a pompom, ski… |
| mikaze | mikaze_gpt.webp | (one character, 2:3, ref = his walk sheet) a tall composed man in his thirties with tousled silver-grey hair and a single teal streak… (battle-facility master) |
| player_back | player_back_gpt.webp | hero from behind (red cap, short brown hair, blue zip jacket, yellow backpack), cropped at the knees, arm forward; ref = player walk sheet |

p9 note: the first p9 request (swimsuits, three references) was blocked by the provider's safety filter and refunded; the retry dresses the swimmers in rash guards and knee-length swim shorts and only references the hiker's walk sheet. The swimmer walk sprites still wear classic swimsuits (blue), so portrait and field outfits differ slightly.

## Buildings → `public/sprites/field/buildings/<name>.png` (front view, slight top-down; width ≈ tiles×32, height ≤ tiles×32+56; entrance at bottom centre)

`gpt_image_2_6` with `house_red.png` (×3 on magenta) as style reference; `cutfit` box fit, 32 colours.

| name | footprint (door) | size | source | prompt summary |
|---|---|---|---|---|
| lab | 7×5 (3,4) | 224×185 | sheet_b1_gpt.webp | a modern research laboratory, about 1.2 times wider than tall: white walls with teal… |
| heal | 6×5 (3,4) | 189×216 | sheet_b1_gpt.webp | a friendly monster care center, about as wide as tall: cream walls, a warm orange tiled… |
| shop | 5×4 (2,3) | 160×174 | sheet_b9_gpt.webp | a small item shop, about as wide as tall: beige walls, a blue tiled roof, a… |
| trial | 8×6 (4,5) | 256×186 | sheet_b3_gpt.webp | a grand trial hall for monster battles, slightly wider than tall: white stone walls with… |
| city_a | 6×6 (3,5) | 192×228 | sheet_b8_gpt.webp | a wide three-story city apartment building, clearly wider than tall like a wide box:… |
| city_b | 6×6 (2,5) | 192×245 | sheet_b8_gpt.webp | a wide three-story modern office building, about as wide as tall: grey concrete frame… |
| harbor | 8×4 (4,3) | 256×141 | sheet_b5_gpt.webp | a harbor warehouse and ferry office, about 1.6 times wider than tall: corrugated… |
| lighthouse | 3×7 (1,6) | 96×272 | sheet_b5_gpt.webp | a lighthouse, about three times taller than wide: a round tower with white and red… |
| shrine | 6×5 (3,4) | 192×198 | sheet_b6_gpt.webp | a traditional wooden shrine hall, about as wide as tall: a dark grey curved roof with… |
| cabin | 4×4 (2,3) | 123×184 | sheet_b2_gpt.webp | a small log cabin, a bit taller than wide: log walls, a steep green roof, a stone… |
| hut_snow | 5×4 (2,3) | 151×184 | sheet_b2_gpt.webp | a cozy mountain hut in winter, about as wide as tall: wooden walls, a steep roof covered… |
| tent | 4×3 (2,2) | 128×83 | sheet_b7_gpt.webp | a camping dome tent, a bit wider than tall: orange fabric with grey poles, the front… |
| gate | 4×3 (2,2) | 128×109 | sheet_b7_gpt.webp | a small checkpoint gatehouse, a bit wider than tall: beige plaster walls, a red tiled… |
| ruin_gate | 6×5 (3,4) | 192×193 | sheet_b6_gpt.webp | an ancient ruined stone gate, about as wide as tall: two massive weathered stone pillars… |
| tower | 6×8 (3,7) | 192×285 | sheet_b9_gpt.webp | a stout sacred temple tower that is only a little taller than wide (height about 1.4… |
| cave_mouth | 3×3 (1,2) | 96×78 | sheet_b7_gpt.webp | a cave entrance, about as wide as tall: a rounded mound of grey-brown boulders and rock… |
| kazashirube | 8×6 (4,5) | 247×248 | sheet_b10_gpt.webp | another design of the same kind of hall (a grand hall for monster battles on a windy sky island): pale cream walls with teal pillars, deep blue roof with upturned eaves, round lookout tower with a golden wind-vane arrow and a pinwheel, blue feather banners… |
| market | 8×4 (4,3) | 256×162 | sheet_b11_gpt.webp | a covered market hall of a highland stone town: a huge striped saffron-and-cream canvas roof on timber posts, a fieldstone base, produce stalls, paper lanterns (Mihate, Yotsutsuji; the hole behind the open entrance is filled by `fillholes.py`) |
| cave_house_a | 5×5 (2,4) | 158×168 | sheet_b12.webp | a small cozy cave dwelling of dark blue-grey rock, round lit windows, teal crystals on top (Mihate, Sokozora) |
| cave_house_b | 5×5 (2,4) | 158×164 | sheet_b12.webp | the same kind of dwelling in slate-violet stone blocks, lilac crystals, round door, clay pots (Mihate, Sokozora) |
| star_hall | 7×6 (3,5) | 228×196 | sheet_b12.webp | a star-reading observatory hall carved into rock: big round star window, carved constellations, brass telescope (Mihate, Sokozora trial) |

b12 came back with an opaque dark background → background removed with the remove-background tool (job 93798b8d-2a35-4e04-bc83-0dcf89326f30), alpha thresholded, then the sheet was upscaled ×2 before `cutfit.py` (at a scale under ~2 the block coverage test leaves a grid of holes).

b10 (postgame battle facility) used `house_red.png`, `trial.png` and `heal.png` side by side on magenta as the style reference (media 948919fe-966d-4b29-8d13-991ac283198e) and asked for two designs; only the right one is used — the left design's winged round emblem and white stone looked too close to the trial hall (`kazashirube_a`, not exported). The tower overhang uses the full 56 px allowance, so standing right at the door the camera cuts the vane; the whole building shows from the island's upper half.

Not used: shop from b2 (display window held a red-and-white ball resembling an existing franchise item), tower from b3 and both city buildings from b4 (far too tall for their footprints). b1 came back with an opaque white background → removed with `--flood 70`.

## Props → `public/sprites/field/props/<name>.png`

`gpt_image_2_6`, 6–8 props per sheet (`art/props/raw/sheet_{o1,o2,o3,i1,i2,i3,o4}_gpt.webp`); `cutfit` with a target width/height per prop, 18 colours. rug and window are flat (top view / wall window).

| name | size | source | prompt summary |
|---|---|---|---|
| crate | 23×28 | sheet_o1_gpt.webp | a wooden crate |
| lamp | 15×48 | sheet_o1_gpt.webp | an iron street lamp post with a glowing lamp |
| bench | 44×30 | sheet_o1_gpt.webp | a wooden park bench |
| mailbox | 17×30 | sheet_o1_gpt.webp | a red mailbox on a short wooden post |
| flowerbed | 40×28 | sheet_o1_gpt.webp | a low rectangular brick flowerbed full of colorful flowers |
| well | 40×48 | sheet_o1_gpt.webp | a stone water well with a small wooden roof and a bucket |
| boat | 56×25 | sheet_o2_gpt.webp | a small wooden rowboat seen from the side |
| buoy | 17×32 | sheet_o4_gpt.webp | navigation buoy: short floating cylinder with red and white stripes, small cage tower… |
| anchor | 29×32 | sheet_o2_gpt.webp | a heavy dark iron ship anchor |
| statue | 28×48 | sheet_o4_gpt.webp | stone statue of a small round owl-like creature with a leaf crest, on a square pedestal |
| torii | 64×62 | sheet_o2_gpt.webp | a vermilion red shrine gate with two pillars and two black-topped crossbeams |
| lantern | 24×40 | sheet_o2_gpt.webp | a traditional stone garden lantern |
| snowman | 28×34 | sheet_o3_gpt.webp | a cute snowman with a red scarf and a bucket hat |
| cart | 44×41 | sheet_o3_gpt.webp | a wooden mine cart on small iron wheels holding some ore |
| pickaxe_rack | 50×36 | sheet_o3_gpt.webp | a wooden rack holding pickaxes and shovels |
| rune_stone | 33×40 | sheet_o3_gpt.webp | an upright standing stone carved with glowing blue rune lines |
| boulder | 36×33 | sheet_o3_gpt.webp | a large round grey boulder |
| cactus | 35×36 | sheet_o3_gpt.webp | a green desert cactus with two arms |
| shell | 20×21 | sheet_o2_gpt.webp | a pink spiral seashell |
| fountain | 64×60 | sheet_o2_gpt.webp | a round stone fountain with splashing water, seen from the front and slightly above |
| sign_board | 36×33 | sheet_o1_gpt.webp | a wooden notice board on two posts with blank paper notes pinned on it |
| pc_terminal | 31×40 | sheet_o1_gpt.webp | an outdoor computer terminal kiosk with a glowing blue screen |
| bed | 32×48 | sheet_i1_gpt.webp | a single bed with a blue blanket and a white pillow, seen from the front and above |
| table | 48×41 | sheet_i1_gpt.webp | a small wooden dining table |
| chair | 19×30 | sheet_i1_gpt.webp | a wooden chair |
| bookshelf | 32×48 | sheet_i1_gpt.webp | a tall wooden bookshelf full of colorful books |
| tv | 32×30 | sheet_i1_gpt.webp | a flat-screen TV on a low wooden stand |
| plant | 27×36 | sheet_i1_gpt.webp | a potted leafy houseplant |
| stove | 32×40 | sheet_i1_gpt.webp | a kitchen stove with an oven and a pot |
| fridge | 28×48 | sheet_i1_gpt.webp | a tall white refrigerator |
| sofa | 56×40 | sheet_i2_gpt.webp | a comfy red sofa |
| desk | 48×44 | sheet_i2_gpt.webp | a wooden study desk with a small lamp |
| pc | 28×26 | sheet_i2_gpt.webp | a desktop computer with a monitor and a keyboard |
| heal_machine | 48×50 | sheet_i2_gpt.webp | a teal monster healing machine: a counter-height console with a curved glass hood and a… |
| shelf_goods | 46×48 | sheet_i2_gpt.webp | a store shelf stocked with colorful goods, boxes and bottles |
| counter_top | 64×23 | sheet_i2_gpt.webp | a long wooden shop counter, about three times wider than tall |
| rug | 59×40 | sheet_i3_gpt.webp | a rectangular woven rug with a pattern, seen flat from directly above |
| window | 32×24 | sheet_i3_gpt.webp | a wall window with a wooden frame, light blue glass panes and short curtains, seen… |
| clock | 19×32 | sheet_i2_gpt.webp | a wooden pendulum wall clock |
| vase | 19×26 | sheet_i2_gpt.webp | a blue ceramic vase with flowers |
| machine | 49×44 | sheet_i3_gpt.webp | a big laboratory machine with screens, buttons and blinking lights |
| cushion | 26×23 | sheet_i3_gpt.webp | a square floor cushion |
| kotatsu | 48×33 | sheet_i3_gpt.webp | a low square kotatsu table with a quilted blanket |
| altar | 48×44 | sheet_i3_gpt.webp | a small wooden shrine altar with offerings |

Not used: buoy and statue from o2 (the buoy looked like an existing franchise ball; statue replaced to be safe).

## Ground textures → `public/sprites/field/tex_<kind>.png` (256×256, seamless)

Gemini `gemini-nano-banana-2.1`, 1024² → 256² (factor 4). Grid/stripe textures were drawn exactly periodic (128 px) by the model, so they are pixelized without the half-shift blend (`gridtex`), keeping grout lines on the 32 px map grid; the others go through `texture.py`. 2×2 tiling checks: `art/field/preview/tex_*_2x2.png`, overview `art/preview/textures.png`.

| name | source | method | prompt summary |
|---|---|---|---|
| tex_pave | tex_pave_gnb21.webp | gridtex 12c | light grey square stone paving slabs laid in a perfectly regular grid of exactly 8 by 8… |
| tex_sand | tex_sand_gnb21.webp | texture.py 10c | smooth warm pale beach sand with fine grains, faint wind ripples and a few tiny pebbles |
| tex_snow | tex_snow_gnb21.webp | texture.py 8c | fresh soft snow, white with very soft pale blue shading, small gentle bumps and tiny… |
| tex_cave | tex_cave_gnb21.webp | texture.py 10c gain 1.8 | cave floor of dark grey-brown packed earth with small pebbles, faint cracks and a few… |
| tex_dirt | tex_dirt_gnb21.webp | texture.py 10c gain 2.5 | dark brown soil with small pebbles, faint cracks and tiny roots |
| tex_ash | tex_ash_gnb21.webp | texture.py 7c gain 2.0 | volcanic ash ground, dark charcoal grey with fine black and grey grit, small cinders and… |
| tex_floor | tex_floor_gnb21.webp | gridtex 10c, x blend | warm honey-brown wooden floor planks running horizontally, exactly 8 rows of planks of… |
| tex_tilef | tex_tilef_gnb21.webp | gridtex 8c | clean indoor floor of cream-white square ceramic tiles in a perfectly regular grid of… |
| tex_rock | tex_rock_gnb21.webp | texture.py 12c | rough cliff rock face, grey-brown layered stone with cracks, small ledges and horizontal… |
| tex_iwall | tex_iwall_gnb21.webp | gridtex 8c | indoor wallpaper seen flat from the front, soft cream and pale mint vertical stripes,… |
| tex_ice | tex_ice_gnb21.webp | texture.py 10c | smooth pale cyan-blue ice surface with faint white cracks, frosty patches and glossy… |
| tex_lava | tex_lava_gnb21.webp | texture.py 12c no flatten | molten lava, glowing bright orange and yellow flowing streams between dark red-black… |
| tex_cloud | tex_cloud_gnb21.webp | texture.py 10c | a walkable surface of soft fluffy clouds seen from above, puffy white and very pale blue… |
| tex_ruinfloor | tex_ruinfloor_gnb21.webp | gridtex 12c | ancient temple floor of large weathered sandy-grey stone slabs in a regular grid of… |

## Battle backgrounds → `public/sprites/battle/<name>.png` (640×360)

Gemini `gemini-nano-banana-2.1` 16:9 (1376×768) → centre crop 16:9 → 1280×720 → 48-colour k-means → 2×2 majority → 640×360. Horizon ≈ 40 %, empty ground in the lower half, no characters/platforms/text (the game draws its own ground ovals). ≈ $0.15 each.

| name | source | prompt summary |
|---|---|---|
| field | field_gnb21.webp | a sunny grassy meadow with gentle rolling green hills, small scattered flowers, a few… |
| forest | forest_gnb21.webp | a clearing deep in a lush green forest, tall tree trunks and leafy canopy framing the… |
| cave | cave_gnb21.webp | inside a dim rocky cave, brown-grey rock walls and hanging stalactites in the… |
| mountain | mountain_gnb21.webp | a high rocky mountain plateau, jagged grey-brown peaks in the distance under a clear… |
| city | city_gnb21.webp | a bright modern city plaza, colorful buildings with many windows and a few street lamps… |
| beach | beach_gnb21.webp | a sunny sandy beach, a turquoise sea with gentle white waves on the horizon, a couple of… |
| sea | sea_gnb21.webp | the open ocean on a clear day, deep blue water with sparkling small waves stretching to… |
| volcano | volcano_gnb21.webp | a volcanic crater area, dark basalt rocks, glowing orange lava flows and smoke in the… |
| snow | snow_gnb21.webp | a snowy field, snow-covered pine trees and white mountains in the background, a pale… |
| ruins | ruins_gnb21.webp | ancient stone ruins, crumbling pillars and arches with faint glowing blue rune lines in… |
| sky | sky_gnb21.webp | high above a sea of clouds, floating grassy islands with small waterfalls in the… |
| shrine | shrine_gnb21.webp | a quiet mountain shrine courtyard, a wooden shrine hall with a curved roof and stone… |
| indoor | indoor_gnb21.webp | inside a cozy house, wooden walls with a bookshelf, a window and a potted plant in the… |
| trial | trial_gnb21.webp | inside a grand arena hall, tall white marble pillars, plain hanging banners without any… |
| tower | tower_gnb21.webp | the top of a tall white-and-gold sky tower, open bright sky with clouds far below, a low… |
| night | night_gnb21.webp | a grassy meadow at night, a starry sky with a large bright moon, dark blue hills in the… |
| facility | facility_hnb21.webp | (Higgsfield `nano_banana_2_1`, 1.5 credits) inside a grand open-air battle hall on a floating island, white pillars with teal and gold trim, weathervane ornaments, blank sky-blue banners… |
| desert | desert_hnb21.webp | (Higgsfield `nano_banana_2_1`, 1.5 credits) a vast golden sand desert, rippled dunes, a far-off slender clock tower and oasis palms, a half-buried stone pillar… |

## Battle effects → `public/sprites/fx/<family>.png` + `public/sprites/fx/manifest.json`

41 move-effect animations for a data-driven move-effect system. Each file is one horizontal strip, frames left → right, every frame a square of `frame` px. Pixel scale matches the monsters: 1 art pixel = 2 screen pixels (a 64-dot effect is stored as 128×128 per frame, nearest-neighbour ×2), so draw them at 1:1 on the 640×360 screen. Review sheets: `art/fx/contact.png` (all families, all frames, dark background, `add` families composited additively) and `art/fx/preview/<family>.gif` (each effect over the field background and a monster at the enemy position, real size and fps).

### Manifest format

```json
{ "<family>": { "frame": 128, "frames": 8, "fps": 15, "blend": "add", "anchor": "center", "tint": true,
                "peak": 3, "dir": "right", "loop": true } }
```

| key | meaning |
|---|---|
| `frame` | stored frame size in px (square). Strip width = `frame × frames`. Art size = `frame / 2` |
| `frames` | number of frames (6–10 here: 8 for quick hits, 10 for longer ones) |
| `fps` | suggested playback speed (12, 15 for fast melee hits, 20 for the beam scroll) |
| `blend` | `add`: glowing effect, opaque strip with a pure black `#000` background — draw with `globalCompositeOperation = 'lighter'` (black adds nothing). `normal`: real transparency (1-bit alpha), draw with normal `source-over` |
| `anchor` | `center`: centre of the frame on the target's body centre. `bottom`: bottom-centre of the frame on the target's feet / ground point (pillars, splashes, quake, rising auras) |
| `tint` | `true`: the art is pure greyscale (white core → grey) so the engine can colour it by move type (multiply by `TYPE_COLORS[type]`; for `normal` families keep the alpha). `false`: the effect has its own colours |
| `peak` | (hint) index of the strongest frame (most light / most opaque pixels) — a good moment for the hit flash, shake and damage number |
| `dir` | (only on directional effects) horizontal direction of motion in the art. Drawn as-is when the attacker is on the left (player → enemy); flip horizontally when the enemy attacks the player |
| `loop` | (only `beam`) seamless loop: the 32-dot frame also tiles horizontally, frames scroll 4 dots each to the right |

### Families

| family | frame px (art) | frames | fps | blend | anchor | tint | dir | peak | source | use for |
|---|---|---|---|---|---|---|---|---|---|---|
| slash | 128 (64) | 8 | 15 | add | center | yes | left | 3 | slash_gif.webp | cutting / slashing moves (any type) |
| claw | 128 (64) | 8 | 15 | add | center | yes | right | 3 | claw_gif.webp | scratch / claw moves |
| punch | 128 (64) | 8 | 15 | add | center | yes |  | 3 | punch_gif.webp | punches, generic hit (fighting, normal) |
| kick | 128 (64) | 8 | 15 | add | center | yes | right | 3 | kick_gif.webp | kicks, sweeping hits |
| bite | 128 (64) | 8 | 15 | normal | center | yes |  | 4 | bite_gif.webp | bites (dark, normal) |
| drill | 128 (64) | 8 | 15 | add | center | yes | right | 4 | drill_gif.webp | horn / drill / pierce moves |
| needles | 128 (64) | 8 | 15 | add | center | yes | right | 4 | needles_gif.webp | stings, pins, needle volleys (bug, poison) |
| beam | 64 (32) | 8 | 20 | add | center | yes | right | 0 | beam_gif.webp | beams and rays: repeat the tile along the beam path (loop) |
| orb | 96 (48) | 8 | 12 | add | center | yes |  | 4 | orb_gif.webp | energy ball, charge-up, beam muzzle |
| explosion | 192 (96) | 8 | 12 | add | center |  |  | 3 | explosion_gif.webp | explosions, big fire impact |
| wave | 192 (96) | 10 | 12 | normal | bottom |  | right | 6 | wave_gif.webp | big water moves (wave, surf) |
| splash | 128 (64) | 8 | 12 | normal | bottom |  |  | 3 | splash_gif.webp | water hit, water jet impact |
| bubbles | 128 (64) | 8 | 12 | normal | center |  |  | 3 | bubbles_gif.webp | bubble moves (water) |
| flame | 128 (64) | 8 | 12 | add | center |  |  | 3 | flame_gif.webp | fire hit |
| fire_pillar | 192 (96) | 10 | 12 | add | bottom |  |  | 5 | fire_pillar_gif.webp | fire column / eruption on the target |
| embers | 128 (64) | 8 | 12 | add | center |  |  | 3 | embers_gif.webp | burn status, small fire moves |
| lightning | 192 (96) | 8 | 15 | add | bottom |  |  | 3 | lightning_gif.webp | lightning strike from above |
| sparks | 128 (64) | 8 | 15 | add | center |  |  | 2 | sparks_gif.webp | electric hit, paralysis status |
| ice_shards | 128 (64) | 8 | 12 | normal | bottom |  |  | 3 | ice_shards_gif.webp | ice hit / ice spikes |
| blizzard | 192 (96) | 10 | 12 | normal | center |  | right | 5 | blizzard_gif.webp | snow and wind ice moves, hail |
| leaves | 128 (64) | 8 | 12 | normal | center |  |  | 4 | leaves_gif.webp | leaf storms (grass) |
| vine | 128 (64) | 8 | 12 | normal | center |  | right | 3 | vine_gif.webp | vine whip, binding moves |
| rocks | 128 (64) | 8 | 12 | normal | bottom |  |  | 3 | rocks_gif.webp | rock throw / rock slide |
| dust | 128 (64) | 8 | 12 | normal | bottom |  |  | 3 | dust_gif.webp | sand, mud, dust kick-up |
| quake | 192 (96) | 10 | 12 | normal | bottom |  |  | 5 | quake_gif.webp | earthquake, ground hit |
| wind | 192 (96) | 10 | 12 | normal | bottom | yes |  | 5 | wind_gif.webp | wind, gust, tornado (flying) |
| smoke | 128 (64) | 8 | 12 | normal | center | yes |  | 3 | smoke_gif.webp | smoke, haze, gas, steam |
| poison | 128 (64) | 8 | 12 | normal | bottom |  |  | 3 | poison_gif.webp | poison hit, poison status |
| psychic | 128 (64) | 8 | 12 | add | center | yes |  | 4 | psychic_gif.webp | psychic / mental moves, confusion |
| ghost | 128 (64) | 8 | 12 | add | center |  |  | 3 | ghost_gif.webp | ghost moves, curses |
| dark | 128 (64) | 8 | 12 | normal | bottom |  |  | 3 | dark_gif.webp | dark / shadow moves (shadow claw rising from the ground) |
| steel | 128 (64) | 8 | 12 | normal | center |  |  | 2 | steel_gif.webp | metal / steel hits |
| dragon | 192 (96) | 10 | 12 | add | bottom |  |  | 5 | dragon_gif.webp | dragon moves, dragon aura |
| fairy | 128 (64) | 8 | 12 | add | center |  |  | 3 | fairy_gif.webp | fairy / charm moves (hearts and stars) |
| sound | 128 (64) | 8 | 12 | add | center | yes | right | 4 | sound_gif.webp | sound / voice moves (arcs and music notes) |
| sparkle | 96 (48) | 8 | 12 | add | center | yes |  | 3 | sparkle_gif.webp | shine, light moves, shiny flash, item use |
| heal | 128 (64) | 9 | 12 | add | bottom |  |  | 4 | heal_gif.webp | healing, recovery |
| barrier | 192 (96) | 10 | 12 | add | center | yes |  | 5 | barrier_gif.webp | protect, shields, screens (hexagon dome) |
| drain | 128 (64) | 8 | 12 | add | center | yes |  | 3 | drain_gif.webp | absorb / drain: orbs spiral in — play on the user |
| stat_up | 128 (64) | 8 | 12 | add | bottom |  |  | 3 | stat_up_gif.webp | stat raised (red-orange chevrons) |
| stat_down | 128 (64) | 7 | 12 | add | bottom |  |  | 3 | stat_down_gif.webp | stat lowered (blue chevrons) |

Type coverage: own-colour families exist for fire, water, grass, electric, ice, poison, ground, rock, ghost, dragon, dark, steel and fairy; normal, fighting, flying, psychic and bug use the 16 `tint` families (slash, claw, punch, kick, bite, drill, needles, beam, orb, wind, smoke, psychic, sound, sparkle, barrier, drain) coloured by type (e.g. fighting = punch/kick, bug = needles/claw tinted green, psychic = psychic rings tinted pink, steel beams = beam tinted silver).

### How they were made

- **Recipe**: Higgsfield `gpt_image_2_6` with `output_format: "gif"`, `size: "288x288"`, `frame_count` 8 or 10 — the model returns a real animation (consistent frames, real pixel-art clusters) for 1 credit. Glowing families ask for a pure black background; the others pass `background: "transparent"` (1-bit GIF alpha). Prompts: `art/fx/prompts.json` (keyed by raw file); job ids and credits: `art/fx/raw/jobs_log.json`. Raw animations are kept as lossless animated WebP in `art/fx/raw/`.
- **Recipe tests** (kept as raw, not used): a nano_banana_2_1 21:9 "8 frames in a row" strip (good, but needs cutting and costs 1.5), a gpt_image_2_6 3:2 "2 rows of 4" PNG strip (good frames but a red glow haze over the whole background), a 4×4 key-image particle sheet (for a procedural approach that was not needed), and a magenta-key GIF (semi-transparent dust took on the key colour → use `background: "transparent"`). Non-square GIF sizes (384×128, 192×384) fail on the provider side and are not charged, so the beam tile is cut from a square GIF.
- **Pixelizer**: `tools/pixelize/fx_sheet.py` reads `tools/pixelize/fx_families.json` and per family: keys out black (`add`) or uses the alpha (`normal`; optional key colour) → drops the 2-px GIF border and, if set, tiny transparent-GIF dither specks (`despeckle`) → `tint` families become luminance only, stretched so the brightest grey is 255 → one k-means palette for all frames (5–12 colours) → one square crop around the union of all frames (centre, or bottom-aligned for `anchor: bottom`), so motion across the frame is kept → block majority vote down to the art size (background votes weigh 0.45 for `add` / 0.7 for `normal` so thin sparks survive; dark outline colours get a small bonus) → ×2 nearest → strip. `beam` uses one frame, flattens its 2 edge columns to the per-row mode (seamless tile) and scrolls it 4 dots per frame. Rebuild everything (strips, manifest, contact sheet, previews; deterministic):

```
python3 tools/pixelize/fx_sheet.py                       # all
python3 tools/pixelize/fx_sheet.py --only heal,beam --no-preview
```

### Known gaps / notes for the engine

- `add` effects over the bright daytime backgrounds (field, sky, snow) wash towards white — that is what additive light does; on dark backgrounds (cave, night) they glow as intended. If they read too pale, draw them at reduced alpha or with `screen`.
- The `tint` families are greyscale; colouring is up to the engine (multiply, then for `normal` families restore the alpha with `destination-in`).
- `beam` is only the body tile; use `orb` (muzzle) and `punch`/`explosion` (impact) at the ends. `drain`/`heal` are meant for the user's side.
- `heal` (raw frame 0) and `stat_down` (raw frame 7) drop a fully black raw frame; their faint glow halo is cut with a higher black threshold. `rocks` and `splash` use only the lower part of their frame (bottom anchor).
- Not covered (could be added for ≈1 credit each): status-condition loops (sleep, confusion), a web/string effect, a petal (pink) swirl, a beam end cap.

## Monster battle sprites → `public/sprites/monsters/<id>_{front,back,front_big}.png` (size classes)

Source: one raw sheet per evolution line, `art/monsters/raw/mon_<first id>.webp` (front+back of every stage on magenta; prompts in `tools/gen/monster_art.py`, log in `art/monsters/raw/jobs_log.json`). shiokaze and runemask still come from the pilot raws (`art/pilot/raw/`).

Pixel density is the same for every species (1 art pixel = 2 screen px, nearest-neighbour); only the canvas grows with the species' **size class** (`src/data/sizes.ts`: XS 48, S 60, M 72, L 84, XL 96, XXL 104 art px; default from dex height, hand overrides for serpents, wide/flat bodies, floating blobs; evolutions never shrink).

| file | canvas (art px, ×2 on disk) | used for |
|---|---|---|
| `<id>_front.png` | class grid wide × min(grid, 88) high | enemy side, party/summary/dex/box/evolution/credits |
| `<id>_back.png` | one class larger × min(grid, 108) high | own side (bottom ~10 % hidden behind the message box) |
| `<id>_front_big.png` | one class larger than front (XXL → 112), height ≤ 88 | only the 14 overworld-symbol / legend species (`BIG_FRONT`) in symbol and legend battles |

Rebuild (≈80 s for all 150; pass ids to redo only those lines):

```
tools/pixelize/build_monsters.sh [id,id,...]
```

It exports species + `MONSTER_SIZES` to `tmp/*.json`, runs `monster_art.py slice` (→ `tools/pixelize/monster_sheet.py`: split figures, 15-colour k-means, mode downscale into the class canvas, outline, 2× upscale) and then `tools/pixelize/monster_contact.py`, which redraws the review sheets: `art/monsters/contact_01..05.png` (dex order, front/back/big with class labels), `contact_size_<CLS>.png` (one sheet per class), `contact_size_lines.png` (evolution lines side by side) and `contact_size_lineup.png` (all fronts sorted by class and height). After changing a class, look at the lines/lineup sheets, then check battles with `node tools/dev/sizeshot.mjs` (screenshots in `tmp/sizes/`, `--ui` adds party/dex/box/evolution/field shots). `tests/sizes.test.ts` checks PNG sizes against `sizes.ts`. On the overworld, strong-individual symbols draw `<id>_front.png` at ½ (1 art px = 1 screen px); the old pilot file `runemask_field.png` is not touched by this pipeline.

## Follower sprites → `public/sprites/follow/<id>.png`

The lead party member walks one tile behind the player on the field. Its small sprite is cut from the **same raw sheets** as the battle sprites (no new generation): `tools/pixelize/follow_sprites.py` reuses `monster_sheet.py`'s figure split, 14-colour k-means, mode downscale and outline, but at the field's density (1 art px = 1 screen px, like the 32×48 walk sheets) and without upscaling. Canvas height by size class: XS 24, S 30, M 36, L 42, XL 48, XXL 54 (1 px margin top/bottom is cropped, so the tallest figure per class is 22…52 px; width may grow to 1.25×). Each PNG is a strip of 6 equal frames: down, down-step, up, up-step, left, left-step (right = left mirrored at draw time). The step frame removes one row ~30 % above the feet (a 1-px squash). The front art is a 3/4 view; species whose front faces right are listed in `FRONT_FACES_RIGHT` (checked by eye) and flipped for the side frames. Feet sit on the bottom row, centred.

```
tools/pixelize/build_follow.sh [id,id,...]   # ≈35 s for all 150; also redraws art/monsters/follow_contact.png
```

## Mihate cast: portraits, walk sheets, trainers

Main-campaign (Mihate) characters. All designs are original and described only by their own looks (see the prompt files); prompts never name existing games or characters. Generated with the Higgsfield image tools (one image model for everything below; model names are kept out of this log on purpose). Raw images are lossless WebP under `art/faces/raw/`, `art/chars/raw/mh_*.webp`, `art/trainers/raw/sheet_mh*.webp`; contact sheets: `art/preview/mihate_{faces,chars_walk,trainers}.png` (first pass) and `art/preview/mihate2_{faces,chars_walk,trainers}.png` (second pass, drawn with `tools/pixelize/mihate_contact.py`).

| What | Settings | Jobs | Cost |
|---|---|---|---|
| Portrait expression sheets, 9 characters × 6 expressions | 3:2, 1k, quality high, transparent | 9 | 11.25 credits |
| Walk-sheet test (`mh_kei`, with the pilot walk sheet as an extra format reference — rejected: the capelet became a long coat) | 1:1, 1k, medium, transparent | 1 | 1 credit |
| Walk sheets, 10 characters (each with its portrait sheet as reference; townsfolk `mh_yohaku_m/f` without) | 1:1, 1k, medium, transparent | 10 | 10 credits |
| Battle trainer sprites, 3 sheets × 3 (walk + portrait jobs of the three as references) | 3:2, 1k, medium, transparent | 3 | 3 credits |
| Mihate protagonist: walk sheet `mh_player` (ref = portrait sheet) + battle back `mh_player_back` (refs = walk + portrait) | 1:1 / 2:3, 1k, medium, transparent | 2 | 2 credits |
| **First pass total** | | **25** | **27.25 credits** |
| Second pass: portrait sheets, 12 characters + ボカシ unmasked (refs: her masked sheet + Kei's sheet, for the family look) + 1 redraw (ウスズミ v1: sheer veil and pale robes came out semi-transparent and washed out at 96 px) | 3:2, 1k, quality high, transparent | 14 | 17.5 credits |
| Second pass: walk sheets, 12 characters (ref = own portrait sheet) + 1 redraw (カスレ v1 came with a fog backdrop) | 1:1, 1k, medium, transparent | 13 | 13 credits |
| Second pass: battle sprites, 4 sheets × 3 (refs = walk + portrait jobs of the three) | 3:2, 1k, medium, transparent | 4 | 4 credits |
| **Second pass total** (balance 313.23 → 278.73) | | **31** | **34.5 credits** |
| Midpoint branch (separate, before the second pass): a first `mh_bokashi` portrait / walk / battle set, superseded by the second-pass sheets above and not shipped | 3:2 high / 1:1 medium / 2:3 medium, 1k, transparent | 3 | 3.25 credits |
| Midpoint branch: Yotsutsuji market hall `market` (sheet b11, 2 designs, left used; style ref = the b10 reference) | 3:2, 1k, medium, transparent | 1 | 1 credit |
| Sokozora branch: cave houses `cave_house_a/b` + observatory `star_hall` (sheet b12; style ref = the b10 reference) + 1 background removal | 3:2, 1k, medium, transparent | 1 | about 1.5 credits |
| Finale branch: the four tower wardens 四方守 (コチ・ヒザカリ・イリヒ・ホクシン): 4 portrait sheets, 4 walk sheets (ref = own portrait sheet), 2 battle sheets (`mh8` = kochi, hizakari, irihi; `mh9` = hokushin) | 3:2 high / 1:1 medium / 3:2 medium, 1k, transparent | 10 | 11 credits |

Job ids are stored next to each prompt in `art/faces/prompts_faces.json` (`jobs`), `art/chars/prompts_walk_mihate.json` and `art/trainers/prompts_trainers_mihate.json`.

### Portraits → `public/sprites/faces/<id>_<expr>.png` (96×96, transparent)

One 3×2 expression sheet per character (same bust, only the face changes). `tools/pixelize/faces.py` cuts the 6 busts, picks **one** scale for the whole sheet (median bust height → 90 % of 96 px), centres on the head (column centroid of the top 45 %), bottom-aligns, mode-downscales and quantizes with one shared 32-colour k-means palette, then outlines — so the 6 expressions of a character match pixel-for-pixel apart from the face.

| id (`CAST.face`) | expressions (file suffix, in sheet order; the first is the default) |
|---|---|
| `mh_player` | normal, smile, surprised, determined, worried, laugh |
| `mh_nagame` | smile, excited, thinking, worried, serious, sheepish (sheet came with a semi-transparent background: `--alpha 200 --min-area 3000`) |
| `mh_kei` | smug, annoyed, determined, shocked, sad, smile |
| `mh_hakobe` | grin, surprised, pout, worried, sparkle, determined |
| `mh_ito` | smile, laugh, serious, nostalgic, worried, surprised |
| `mh_abumi` | normal, laugh, serious, determined, angry, worried |
| `mh_kuga` | stern, smile, pained, angry, regret, proud |
| `mh_fusen` | normal, smile, surprised, worried, serious, laugh |
| `mh_nijimi` | grin, laugh, bored, surprised, wink, serious |
| `mh_hishi` | sleepy, smirk, exasperated, serious, surprised, worried (semi-transparent grey background: `--alpha 240 --min-area 3000`) |
| `mh_hani` | grin, sulk, surprised, bashful, fierce, laugh |
| `mh_yasuri` | serious, flustered, relieved, glint, surprised, smile |
| `mh_zarame` | blank, happy, anxious, sweets, surprised, determined |
| `mh_yumeji` | sleepy, smirk, serious, surprised, laugh, thinking |
| `mh_otogi` | grin, secret, sad, stare, laugh, surprised |
| `mh_touge` | grin, laugh, fired, grumpy, teary, surprised |
| `mh_bokashi` | mask, mask_fight, mask_cold, mask_surprised, mask_touch, mask_sad (hood up, half-mask) |
| `mh_bokashi_bare` | sadsmile, determined, tears, relieved, surprised, serious (unmasked, hood down; files `mh_bokashi_bare_<expr>`, used through `CAST.bokashi` / `CAST.tsuzuri` as `face: 'mh_bokashi'` + `bare_*`) |
| `mh_kasure` | cold, angry, sneer, grief, shocked, grim |
| `mh_usuzumi` | calm, sad, stern, smile, pained, resolved (raw `mh_usuzumi.webp` is the redraw; v1 kept as `mh_usuzumi_v1.webp`) |
| `mh_tabi` | smile, laugh, surprised, worried, determined, sheepish |
| `mh_koma` | normal, smile, teary, surprised, determined, laugh |
| `mh_kochi` | grin, excited, fired, teary, surprised, laugh |
| `mh_hizakari` | smile, proud, fired, wistful, surprised, laugh |
| `mh_irihi` | calm, smile, sad, sharp, surprised, serious |
| `mh_hokushin` | cool, smirk, serious, acknowledge, surprised, laugh |

The Japanese expression names used in scripts (`talk(s, 'kei', 'きりっ', …)`) map to these suffixes in `CAST[*].expr` (`src/world/mihate/cast.ts`).

### Walk sheets → `public/sprites/field/chars/mh_*.png` and trainers → `public/sprites/trainers/mh_*.png`

Same pipeline and numbers as the pilot (`regrid.py` → `sheet.py --grid 3x4 --frame 32x48 --colors 24 --dark-bias 1.15`; trainers `cutfit.py --fit-h 156 --colors 28 --gap 3`). Field heights: player 44 (with `--dark-bias 1.0 --gain 1.2 --sat 1.15 --colors 28`: the hat brim shades the face), kei 44, nagame 46, hakobe 41, ito 41, abumi 47, kuga 48, fusen 45, nijimi 47, yohaku_m 45, yohaku_f 45; second pass: hishi 46, hani 44, yasuri 46, zarame 40, yumeji 48, otogi 40, touge 46, bokashi 45, kasure 48, usuzumi 48, tabi 43, koma 37 (`mh_kasure_v1.webp` is the rejected fog-backdrop sheet). Trainer sheets: `mh1` = kei, abumi, nijimi; `mh2` = hakobe, nagame, ito; `mh3` = yohaku_m, yohaku_f, kuga; `mh4` = hishi, hani, yasuri; `mh5` = zarame, yumeji, otogi; `mh6` = touge, tabi, koma; `mh7` = bokashi, kasure, usuzumi (one scale per sheet, so the children and the tiny storyteller stay smaller than the adults). `mh_player_back` is a single figure (from behind, cropped at the knees, same 156 px height as the pilot `player_back`).

```
tools/pixelize/build_faces.sh                       # portraits (132 PNGs)
tools/pixelize/build_mihate_cast.sh [chars|trainers|all]
```

(verified: both scripts rebuild every committed PNG byte-for-byte.) In-game check: `node tools/dev/faceshot.mjs` (a dialogue with each portrait, a no-portrait dialogue, six cut-ins, the three settings pages). The second pass was also checked in a real leader battle (ヒシ and ハニ intros with their battle sprites and cut-in faces).

### Notes / gaps

- The protagonist's look depends on the save's campaign (`src/game/playerLook.ts`): the pilot (ソラツギ) keeps `player` / `player_back` (red cap), Mihate uses `mh_player` / `mh_player_back`. Field walking, riding, gliding, battle and tag-battle intros and the trainer card all go through it; check with `node tools/dev/playershot.mjs`.
- `mh_nijimi` (trainer): the juggling balls float apart from the body and are dropped by `cutfit` (a larger gap merges the three figures).
- `mh_abumi` (field): the red bandana is only a few pixels at 32×48.
- Second pass prompt notes: each character is described only by age, role, hair, face, clothes and props taken from docs/v2/STORY.md §3.8–§3.10 and §4 (e.g. ヒシ: black single braid, reed hat on her back, green apron with potion vials; ハニ: short high ponytail, red pigment on the cheeks, chalky bare hands; ボカシ: ash-grey hooded cloak and a white paper half-mask with a blurred ink-wash gradient, unmasked with Kei's dark-blue hair in a long ponytail). Full prompts and job ids are in the three prompt files.
- `mh_zarame` (field): white hat and coat are very light; the outline keeps her readable on snow.
- `mh_bokashi` (battle): at 1× the half-mask is a pale band over the eyes; it reads better in the portrait.
- `fusen` has no battle sprite (she does not battle; `CAST.fusen.trainer` is a stand-in). `tabi` and `koma` now have their own portraits, walk sheets and battle sprites (they do not battle yet).

### Road-trainer classes (walk + battle, no portraits)

Ten Mihate trainer classes from docs/v2/WORLD.md §7.2 that had been borrowing pilot sprites (`ace_m/f`, `worker`, `mystic`, `swimmer_f`, `lass`, `hiker`) now have their own walk sheet and battle sprite, drawn as the same person so the field NPC and the battle intro agree (`tests/mihateMaps.test.ts` checks every map trainer against its battle sprite). Designs are original and described only by age, job, hair, clothes and props (prompts and job ids in `art/chars/prompts_walk_mihate.json` and `art/trainers/prompts_trainers_mihate.json`, sheets `m10`–`m12`).

| id | class (cls) | used by |
|---|---|---|
| `mh_apprentice_m` / `mh_apprentice_f` | みならい そくずし | road trainers in Acts 1–3, the dojos |
| `mh_merchant` | たびの しょうにん・よみせの あるじ | roads, Yotsutsuji dojo |
| `mh_miner` | べにほり・ほりびと・いせきほり | Benigara, Sokozora, Isago ruins |
| `mh_farmer` | のうふ・はたけの ふうふ | あぜみち |
| `mh_rider` | のりて・のりての なかま | Hatenashi plain, postgame |
| `mh_reedcutter` | あしかり・はたけの ふうふ（2 人め） | Ashinami marsh, あぜみち |
| `mh_clamdigger` | しおひがり・しおひがりの ふたご | tidal flats, Motoi dojo |
| `mh_starreader` | ほしよみ・ほしよみの でし・ほしよみの ふたご | Isago observatory, Sokozora |
| `mh_glider` | かざうけ | Act 3 cliffs, Amanofuchi, Noroshi dojo |

| What | Settings | Jobs | Cost |
|---|---|---|---|
| Walk sheets, 10 classes (no reference) + 1 redraw (`mh_merchant` v1: the backpack frame was wider than a 32-px frame) | 1:1, 1k, medium, transparent | 11 | 11 credits |
| Battle sprites: `mh10` (4 figures, 16:9), `mh11`, `mh12` (3 figures, 3:2); references = the walk-sheet jobs | 1k, medium, transparent | 3 | 3 credits |
| **Total** (balance 72.44 → 58.44) | | **14** | **14 credits** |

Pixelized with the same numbers as the cast (`tools/pixelize/build_mihate_cast.sh road`), plus `sheet.py --fit-frame`: hats, packs and tools that would stick out of the 32-px frame are kept whole instead of being cut (side-facing rows may shift up to 2 px; whatever still sticks out is squeezed horizontally outside a 7-px body core; every frame keeps its left and right column empty, which `tests/mihateMaps.test.ts` checks). With that the adults are back to cast height: field heights apprentice_m 43, apprentice_f 44, merchant 46, miner 46, farmer 46, clamdigger 40 (regrid dilate 2: the rake is thin), starreader 45, glider 44, rider 44, reedcutter 45 (the first pass had merchant, miner, farmer and reed-cutter at 42–43 and still clipped a few pixels of hat, pack or pickaxe in some side frames); battle `cutfit --fit-h 156 --colors 28 --gap 3`, except `mh12`, which uses per-figure heights so the child clam-digger stays smaller (`--sizes mh_clamdigger=h132,mh_starreader=h154,mh_glider=h156`). Contact sheets: `art/preview/mihate_road_{chars_walk,trainers}.png`.

#### Wave 2 (the classes that were still on pilot art)

| id | class (cls) | used by |
|---|---|---|
| `mh_climber` | がけのぼり・しるべの でし（ベニガラの 試練） | Benigara canyon, Hani's trial |
| `mh_nomad` | すなわたり・すなわたりの ふたり | Isago roads and sand sea |
| `mh_herder` | むれかい・しるべの でし（わだちの 試練） | Hatenashi plain, Abumi's trial |
| `mh_islander` | しまびと（the two men; アサギ and ヨイ keep `lass` / `mystic`） | Mishirazu isles |
| `mh_apothecary` | くすりし | Takayuka trial (Hishi's disciples) |
| `mh_smith` | かじや | Fuigo trial (Yasuri's disciples) |
| `mh_flowergirl` | くさばなずき | Hatenashi, Ashinami, かわぞいみち |
| `mh_runner` | いわはしり | Amanofuchi |
| `mh_musician` | がくし・たびの がくだん（タイコ） | Yotsutsuji dojo, だんだんざか |
| `mh_glider_m` | かざうけ（ハヤセ） | Amanofuchi |
| `mh_boatman` | せんどう | ヒトスジがわ |

| What | Settings | Jobs | Cost |
|---|---|---|---|
| Walk sheets, 11 classes (no reference; one batch) | 1:1, 1k, medium, transparent | 11 | 11 credits |
| Battle sprites: `mh13`, `mh14` (4 figures, 16:9), `mh15` (3 figures, 3:2); references = the walk-sheet jobs | 1k, medium, transparent | 3 | 3 credits |
| **Total** (balance 58.44 → 44.44) | | **14** | **14 credits** |

Field heights climber 44, nomad 45, herder 45, islander 46, apothecary 44, smith 45, flowergirl 43, runner 46, musician 42 (14-year-old), glider_m 45, boatman 46, all with `--fit-frame`. `mh_flowergirl` and `mh_runner` came back with an opaque off-white backdrop despite the transparent setting; `tools/pixelize/keybg.py` removes it (flood fill from the border, stopped by the dark outline) before regrid. Battle `mh15` uses per-figure heights (`--sizes mh_musician=h140,mh_glider_m=h156,mh_boatman=h154`). Prompts and job ids: `art/chars/prompts_walk_mihate.json`, `art/trainers/prompts_trainers_mihate.json` (sheets `m13`–`m15`). Contact sheets: `art/preview/mihate_road2_{chars_walk,trainers}.png`.

Text changes so the speakers match the art: the female nomad replaced ジン（すなわたり, renamed ヒサゴ）and カザ, and the female smith replaced カナメ, so their lines no longer use おれ. The trial disciples (しるべの でし) borrow the class of their trial's land (WORLD.md §7.2: わだち → むれかい, ベニガラ → がけのぼり); the しらかば disciples (ice fishing, ski, ice cave) are still on pilot art. Also `mh_am_race_3`（かざうけの こ ナギ）used the adult `ace_m` and is now `girl`. Still on pilot art on purpose: the generic pilot classes (やまあるき, むしあつめ, げんきっこ, おしゃまさん, つりびと, ふなのり, エリートトレーナー …).

### Finale: drawn in code (no image generation)

The finale maps (`toomi`, `toomi_base_*`, `tensoku_*`) use no generated images apart from the four wardens above:

- Buildings `public/sprites/field/buildings/toomidai.png` (192×300, the old survey watch-house that is the Yohaku base) and `tensoku_tower.png` (192×492, the observation tower; 6×8 tiles, door at the bottom centre) are painted by `tools/pixelize/toomi_buildings.py` (pure Python + Pillow; rerun to rebuild them byte-for-byte).
- Tower floor textures `public/sprites/field/tex_tower_{dawn,sun,dusk,star,brass,wall}.png` (256×256, seamless; dawn light, sunlit, sunset stained-glass, star chart, brass and the wall) come from `tools/pixelize/tower_tex.py`.
- Props (banner, telescope, tent, signal lanterns, iron shutter, sun baskets, big pot, memorial bells, floor light patches, star chart, astrolabe, the last waystone and the cloud road) are drawn at run time by `src/overworld/mihateArtToomi.ts`.
- The ending (`src/scenes/mihateCredits.ts`) draws its vignettes from the existing walk sheets and code-drawn backdrops.

### Postgame part A (cloud road and Soratsugi years later)

- Props `cloud_veil` (the cloud curtain on the tower top), `sky_gate` (the gate pillars and arch) and `sky_ship` (the balloon airship at the sky port) are drawn at run time by `src/overworld/mihateArtPostgame.ts`. The maps reuse the existing tilesets, walk sheets and battle backgrounds.
- One battle sprite was generated: `public/sprites/trainers/sora_ouja.png` (87×156), the "sky champion", i.e. the pilot's hero a few years older (red cap, blue zip jacket, a pale sky-blue cape). Higgsfield image tool, 2:3, 1k, medium, **1 credit**; job `02696fcd-c85c-4341-a65f-2b7b85d82c5c`. A first try that passed the old player walk sheet as a reference was safety-blocked (no image), so the kept one uses the text prompt only. Raw image `art/trainers/raw/sora_ouja_gpt.webp`; prompt in `art/trainers/prompts_trainers.json` (`sora_ouja`); pixelized with `cutfit --names sora_ouja --fit-h 156 --colors 28 --gap 3` (the `trainers` step of `tools/pixelize/build_more_assets.sh`).

## Quality notes

- Walk sheets: a few wide poses (ryuzen's cape, raika's twin tails) touch the 32 px frame edge in side views; frames are aligned by head and feet so walking does not jitter.
- Trainer kids (boy, girl, bugkid) are scaled like adults (tallest on their sheet = 156 px), as the brief asks for one scale per sheet.
- Even-width buildings (heal, trial, city_a/b, harbor, shrine, ruin_gate, tower, cabin, tent, gate) have their door drawn at the image centre, i.e. straddling the door tile and its left neighbour (city_b: right neighbour); the door tile is always covered by the drawn door.
- tent/gate/cave_mouth are shorter than their 3-tile footprint (bottom-aligned, as the game draws them).
- cave/dirt/ash raw textures were very dark and are brightened in the build; ash is intentionally gritty.
