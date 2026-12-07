// นิทานลูกเต๋า — หน้าตาตายตัวของ NPC และสถานที่ (อังกฤษ) ใช้ทั้งใน prompt ของ GM และภาพสด
// NPC: เขียนให้ตรงกับการ์ดรูป public/rpg/n_{แมพ}_{id}.webp (เพศ อายุ ผม ชุด ของเด่น) → ภาพ/คำเล่าไม่สลับเพศ
// สถานที่: ในร่ม/กลางแจ้ง แสง สี วัสดุ ของสำคัญ — ตรงกับภาพมินิแมพ map_{แมพ}.webp
export const NPC_LOOK = {
  temple: {
    headman: 'a plump middle-aged Thai man with a broad smile and thin moustache, wearing a small gold crown-like headdress and an orange silk sash over his shoulder',
    hermit: 'a very old blind Thai hermit man with a long white beard and white hair, small round dark glasses, wearing a rust-orange robe over a rough khaki shirt',
    nymph: 'a slender young tree-nymph woman with long tangled dark-green hair, pointed ears, faintly greenish skin, a bleeding scratch on her shoulder, wrapped in a ragged ochre cloth',
  },
  sky: {
    guild: 'a well-fed middle-aged Thai man with a neat black topknot and thin moustache, wearing an ornate red-and-gold embroidered silk jacket',
    seer: 'an old woman fortune teller with grey hair and a wrinkled kind face, wearing a wide brown felt hat and a maroon wrap dress with a gold sash',
    deckhand: 'a twelve-year-old boy with short brown hair under a black tricorn hat, wearing an oversized grey uniform jacket with brass buttons and a leather belt',
  },
  mine: {
    foreman: 'a weathered grey-haired man in his fifties with stubble, a dented brown fedora, a worn brown leather coat and a satchel strap',
    priest: 'an old dwarf woman priestess with long grey braids, tattooed runes on her bare forearms, a plum-coloured dress, holding a small glowing stone',
    miner: 'a cheerful young dwarf lad of about fifteen with short black hair and rosy cheeks, a brown leather miner hat, green shirt and suspenders, carrying a pickaxe handle',
  },
  ship: {
    captain: 'a stern dark-haired man in his forties with a short beard, a navy captain cap with a gold badge and a heavy navy pea coat',
    widow: 'a pale young woman with long black hair, wearing a black hooded cloak tied at the throat, calm unreadable eyes',
    doctor: 'a lean man in his thirties with shoulder-length brown hair and stubble, wearing a stained white doctor coat over a dark shirt',
  },
  sunken: {
    turtle: 'a huge ancient sea turtle with a mossy olive-green shell, wrinkled wise face and heavy-lidded sleepy eyes',
    mermaid: 'an elderly mermaid woman with long white hair, wrinkled stern face, a gold-and-emerald necklace and a green scaly fish tail',
    rebel: 'a muscular fish-man soldier with blue-grey skin, fin-shaped ears, wearing a golden pointed Thai helmet and ornate golden armour',
  },
  fair: {
    girl: 'a ghostly teenage Thai girl with straight black hair parted in the middle, pale bluish translucent skin and no shadow, wearing a dark blue blouse with a gold sash',
    vendor: 'a gaunt old man with grey-tinged skin, long greasy black hair and a sly grin, wearing a dark vest and holding a glowing marble of memory',
    boy: 'a small pale ghost boy of about seven with a black bowl haircut and pale bluish skin, wearing a faded red robe, tear-streaked face',
  },
  frost: {
    jarl: 'a big broad-shouldered viking man in his fifties with a thick braided grey-brown beard, a leather headband, fur mantle and leather straps',
    witch: 'a young woman rune-witch with long wavy brown hair under a wide dark-blue pointed hat, a green scarf, and a tunic marked with a glowing orange rune',
    eirik: 'a teenage viking boy of about sixteen with messy light-brown hair and worried eyes, wearing a brown fur-trimmed leather coat, clutching a glowing ice-blue crystal',
  },
  vamp: {
    butler: 'a nervous thin pale man in his forties with slicked-back dark hair and dark circles under his eyes, wearing a black butler tailcoat and a white cravat',
    gardener: 'a young woman gardener named Lily, about twenty, with short dark-brown bob hair and a green headband, wearing a green work jacket with a red collar and blue trousers, kneeling with a small trowel',
    guest: 'a young noblewoman with dark hair pinned up with a silver hairpin, very pale skin, wearing a lilac evening gown',
  },
  desert: {
    guide: 'a cheerful young Arab man with a short beard and big smile, wearing a cream headwrap and loose cream desert robes, leading a camel',
    priestess: 'a young woman priestess with olive skin and dark hair under a sand-gold hooded shawl, wearing a long ochre dress with a gold amulet',
    rival: 'a tanned muscular man in his thirties with long dark hair and a beard, bare-chested with a gold-and-turquoise Egyptian collar necklace and gold armbands',
  },
  tower: {
    cat: 'a ginger tabby cat with green eyes, standing upright, wearing a dark-blue wizard hat, a blue coat with brass buttons and a red cravat',
    apprentice: 'a clumsy girl apprentice of about thirteen with long brown hair, a red scarf, brown leather jacket and blue trousers',
    door: 'a big arched oak wooden door with an angry grumpy carved face, bushy wooden eyebrows, iron hinges and a brass keyhole',
  },
  mushroom: {
    mother: 'a young village mother with long dark hair, a gentle worried face, wearing a light-blue dress, a plum cardigan and a brown belt',
    frog: 'a small bright-green frog fairy with big round golden eyes and tiny translucent wings, sitting upright',
    knight: 'a stocky bearded knight in dented steel armour with a giant red spotted mushroom cap growing over his head, half asleep',
  },
  dino: {
    scientist: 'a woman scientist in her thirties with long dark hair, wearing a white lab coat over an olive shirt, pens in her pocket',
    shaman: 'an old lizardfolk shaman with green scales and a frill of feathers and spikes around his head, wearing a brown fringed robe and a red stone amulet',
    pilot: 'a small grey-skinned alien with a large bald head and big glowing orange eyes, wearing a dented white-and-silver space suit',
  },
  clock: {
    inspector: 'a tired young police inspector in his thirties with short dark hair, wearing a navy peaked police cap, navy uniform coat and tie',
    girl: 'a clever orphan girl of about fourteen with dark hair tied back and freckles, wearing a dark brown leather jacket with brass buttons',
    inventor: 'an old inventor man with wild white hair, brass goggles on his forehead and a soot-stained dark-green coat',
  },
};

export const NODE_LOOK = {
  temple: {
    a: 'Outdoors at dawn: misty jungle edge with giant old trees, a small wooden village shrine with flower garlands and incense, a dirt path leading into the dark forest.',
    b: 'Outdoors in a shady glade: a small moss-covered thatched hut on stilts beside a clear stream, herb bundles hanging, incense smoke drifting in green light.',
    c: 'Outdoors in a sunny clearing: crumbling grey stone stupas overgrown with vines, fresh axe-cut stumps, hidden poacher tents and wooden crates of pale sacred wood.',
    d: 'Outdoors at dusk: a still round pond of black water covered with lily pads and white lotus flowers, mist over the surface, dark trees all around.',
    e: 'Outdoors in deep forest gloom: a colossal banyan tree whose roots wrap an old stone shrine, golden sap glowing and dripping from cracks in the trunk.',
  },
  sky: {
    a: 'Outdoors at night: a wooden pier floating among clouds, crowded with longtail boats and market stalls, hundreds of glowing paper lanterns in the sky.',
    b: 'Outdoors on calm clouds: a small covered tea boat with cushions and steaming teapots, wind chimes and a brass star-telescope, warm lantern light.',
    c: 'Outdoors high in the wind: frayed rope bridges swaying between small tilting floating islands above a sea of white clouds, tiny swirling wind sprites.',
    d: 'Outdoors at a ruined dock: a broken wooden airship hangar on a cloud island, patched balloons, smugglers\' crates and coiled ropes, grey overcast light.',
    e: 'Outdoors inside a storm cloud: a huge black-sailed pirate airship lit by lightning, a glowing blue crystal fixed on its main mast.',
  },
  mine: {
    a: 'Outdoors in a mountain hollow: an empty stone dwarf town square, doors left open, tables with cold meals, lanterns still burning, crystal veins in the cliffs.',
    b: 'Indoors: a tall stone hall with carved dwarf ancestor statues and rune tablets on the walls, a single fire burning in a round stone hearth.',
    c: 'Indoors underground: narrow mine-cart tunnels with wooden beams and rails, fresh deep claw marks in the rock, dropped helmets and lamps on the floor.',
    d: 'Indoors underground: a dim round cave where grey stone cocoons hold trapped miners, faint lamplight, dust in the air.',
    e: 'Indoors deep underground: a vast cavern full of huge glowing blue crystals, giant pale eggs glowing in a nest of rubble.',
  },
  ship: {
    a: 'Outdoors on the open deck of a wooden merchant ship at night in a violent storm, rain and lightning, huge waves crashing over the rail, swaying lanterns.',
    b: 'Indoors on the ship: cramped first-class cabins with dark wood panels, velvet seats, swinging oil lamps and rain streaming down the portholes.',
    c: 'Indoors below deck: a dark flooding cargo hold with knee-deep seawater, stacked crates and barrels, a strange sealed black coffin with seaweed on it.',
    d: 'Indoors on the ship: a small cramped doctor\'s cabin with jars, salt and silver tools on a desk, seaweed-stained notes pinned up, a lamp swaying.',
    e: 'Outdoors at the very top of the ship\'s main mast, in the calm eye of a giant swirling storm, lightning all around and the sea far below.',
  },
  sunken: {
    a: 'Underwater on the sea floor: a colourful coral reef around old broken wooden shipwrecks, shafts of sunlight from above, schools of fish.',
    b: 'Underwater: a small stone temple overgrown with coral and anemones, shell tablets on shelves, soft green glow inside.',
    c: 'Underwater: tall ornate golden city gates in Thai style on the sea floor, guarded by fish-men soldiers with spears, blue water and bubbles.',
    d: 'Underwater: a busy market of stalls under sailcloth on ruined stone streets, fish-men traders, glowing jellyfish lanterns.',
    e: 'Underwater: a grand ruined palace of the naga king, huge serpent statues, a pale silver moon-glow shining in the middle of the throne hall.',
  },
  fair: {
    a: 'Outdoors at 3 a.m.: an old Thai temple-fair entrance arch strung with flickering coloured bulbs, a small wooden ticket booth, fog on the ground.',
    b: 'Outdoors at night: a cluttered wooden market stall full of old toys and shelves of glass jars holding glowing memories, a single hanging bulb.',
    c: 'Indoors: a small dim puppet theatre with a red curtain and wooden benches, traditional Thai puppets moving on their own on the stage.',
    d: 'Outdoors at night: a creaking old ferris wheel lit with coloured lights turning by itself above empty stalls, fog and a full moon.',
    e: 'Outdoors at night: a grand gaudy likay stage with painted backdrops, red and gold curtains and footlights, rows of empty chairs.',
  },
  frost: {
    a: 'Outdoors in a blizzard: a snowed-in viking village of wooden longhouses with turf roofs, torches, snowdrifts and pine trees.',
    b: 'Indoors: a cosy wooden hut with a warm crackling fire, hanging bones and carved rune stones, herbs drying, a black raven on a perch.',
    c: 'Outdoors: a giant frozen waterfall of blue ice in a snowy gorge, huge footprints in the snow, a dark cave behind the ice.',
    d: 'Outdoors at dusk: a hunters\' camp of hide tents in the snow around a campfire, spears and nets, a glowing ice-blue crystal.',
    e: 'Indoors: a vast cathedral-like cave of blue ice with tall icicle pillars, frozen light and frost mist.',
  },
  vamp: {
    a: 'Indoors at night: a grand gothic ballroom with marble pillars, crystal chandeliers and candles, parquet floor, masked guests in black evening clothes.',
    b: 'Outdoors at night under a huge blood-red moon: a walled garden of thorny red roses, one old stone grave in the middle with candles, gothic mansion behind.',
    c: 'Indoors: a hidden library with tall dark bookshelves, a fireplace, gilt-framed family portraits and an old leather diary on a desk.',
    d: 'Indoors underground: a cold stone crypt with vaulted ceilings, rows of open wooden coffins, candles and cobwebs, pale sleepers inside.',
    e: 'Outdoors on a gothic tower top under a giant blood-red full moon, stone balustrade, ritual candles and red light over the cliffs.',
  },
  desert: {
    a: 'Outdoors in hot sun: a desert camp of canvas tents and camels at the foot of a great sandstone pyramid, crates of digging tools.',
    b: 'Outdoors: a small green oasis with palm trees around a clear pool, a little stone shrine with star charts carved in it.',
    c: 'Indoors: narrow torch-lit sandstone corridors covered with painted hieroglyphs, pressure-plate floor tiles and dart holes in the walls.',
    d: 'Indoors: a stone treasure room piled with fake gold coins and statues, sand on the floor, torches, digging marks in a wall.',
    e: 'Indoors: a huge burial chamber with a golden sarcophagus, painted walls and pillars, a whirling storm of sand inside the room.',
  },
  tower: {
    a: 'Indoors: an upside-down stone entrance hall, stairs and furniture on the ceiling, potion bottles falling upward, a big wooden door.',
    b: 'Indoors: a cosy cluttered wizard kitchen with copper pots, a bubbling cauldron, floating bowls of soup and herbs hanging.',
    c: 'Indoors: a tall library with towering bookshelves, books flying and snapping like mouths, ladders and candles.',
    d: 'Indoors: a messy potion laboratory with colourful bubbling flasks, smoke, spilled potions and glass tubes everywhere.',
    e: 'Indoors: a dark round room lined with tall magic mirrors in stone frames, purple light, one great cracked mirror in the middle.',
  },
  mushroom: {
    a: 'Outdoors at night: the edge of a forest of giant glowing pink and blue mushrooms, fireflies, a line of sleepwalking villagers on the path.',
    b: 'Outdoors at night: a small clear spring among mossy roots and glowing mushrooms, a lily pad stall with riddle scrolls.',
    c: 'Outdoors at night: a tiny fairy village built inside mushroom caps, little doors and windows, glowing lanterns, a fairy ring.',
    d: 'Outdoors at night: a misty garden where sleeping people lie half covered in growing mushrooms, spores drifting like snow.',
    e: 'Outdoors at night: a giant red-capped mushroom palace with glowing windows, swirling golden spores, roots like stairs.',
  },
  dino: {
    a: 'Outdoors on a sunny tropical beach: a wrecked wooden ship on the sand, palm trees, a small camp with a radio and crates, jungle behind.',
    b: 'Outdoors: steaming turquoise hot-spring pools among ferns and rocks, a baby triceratops tangled in a rope net.',
    c: 'Outdoors in the jungle: a village of reed huts on stilts with totem poles, lizardfolk, smoking volcano in the distance.',
    d: 'Outdoors: a field of tall giant ferns littered with broken silver alien drones, a cracked escape pod giving off sparks.',
    e: 'Outdoors beside an erupting volcano: a crashed silver alien spaceship half buried in black rock, glowing lava rivers.',
  },
  clock: {
    a: 'Outdoors at night: a foggy cobblestone alley with gas lamps outside a rowdy smoky pub, thugs in flat caps, brick walls.',
    b: 'Indoors: a tiny cluttered clock repair shop full of ticking clocks on every wall, gears and tools on a workbench, warm lamp light.',
    c: 'Indoors underground: dark brick sewer tunnels with rusty pipes, dripping water, rats, a faint glow from a far door.',
    d: 'Indoors: a hidden underground factory with huge brass gears, conveyor belts, steam and chained workers at benches.',
    e: 'Indoors: inside a giant clock tower among enormous turning brass gears and a huge glowing clock face seen from behind.',
  },
};
export const npcLook = (seed, id) => NPC_LOOK[seed]?.[id] || '';
export const nodeLook = (seed, x) => NODE_LOOK[seed]?.[x] || '';
