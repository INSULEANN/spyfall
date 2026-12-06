// นิทานลูกเต๋า — เนื้อเรื่องลับของแต่ละแมพ (ผู้เล่นไม่เห็นแผนผัง ต้องสำรวจเอง)
// แผนผัง 5 จุด: a = จุดเริ่ม (ฉาก 1), b = จุดข้าง (ฉาก 1), c/d = ทางแยก (ฉาก 2), e = รังบอส (ฉาก 3)
// เบาะแส 5 แบบ (+ map = ได้แผนที่ทั้งแมพ) (โค้ดคุมผล): truth = รู้ความจริงของบอส (คุยกับบอสได้ผล ×2) • weak = จุดอ่อนบอส (บอสเลือด −20%)
//   ally = NPC มาช่วยตีบอสทุกรอบ • key = ของ/ความลับสำคัญ (เปลี่ยนฉากจบ)
// d (ใน nodes/npcs/clues/boss) = ภาษาอังกฤษให้ GM • n/th = ภาษาไทยให้ผู้เล่นเห็น
export const LINKS = { a: ['b', 'c'], b: ['a', 'd'], c: ['d', 'e'], d: ['c', 'e'], e: [] };
export const NODE_SCENE = { a: 1, b: 1, c: 2, d: 2, e: 3 };
export const CLUE_FX = { truth: 'คุยกับบอสได้ผลแรงขึ้น', weak: 'บอสอ่อนแอลง', ally: 'มีพันธมิตรช่วยสู้บอส', key: 'อาจเปลี่ยนตอนจบ', map: 'เห็นแผนที่ทั้งหมด' };
// ความสัมพันธ์กับ NPC (−3..+3): เบาะแสจาก NPC ต้องได้ความไว้ใจ ≥ 1 • ≤ −2 = เป็นศัตรู ไม่ให้อะไรอีก
export const REL = { '-3': ['😡', 'เกลียดพวกเรา'], '-2': ['😠', 'เป็นศัตรู'], '-1': ['😒', 'ไม่ไว้ใจ'], '0': ['😐', 'เฉย ๆ'], '1': ['🙂', 'ไว้ใจ'], '2': ['😊', 'สนิทใจ'], '3': ['🤝', 'พวกเดียวกัน'] };
export const relOf = (v, dead) => dead ? ['💀', 'ถูกพวกเราฆ่า'] : REL[String(Math.max(-3, Math.min(3, v | 0)))];
// ตำแหน่งจุดบนแผนที่ (SVG)
export const MAP_XY = { a: [60, 55], b: [60, 165], c: [210, 55], d: [210, 165], e: [345, 110] };

export const STORY = {
  temple: {
    nodes: {
      a: { n: 'ประตูป่าหิมพานต์', d: 'Misty forest edge beside a small village shrine; the headman waits with offerings and nervous villagers.' },
      b: { n: 'กระท่อมฤๅษีเฒ่า', d: 'A moss-covered hermit hut by a stream, smelling of herbs and incense.' },
      c: { n: 'ลานเจดีย์พัง', d: 'Broken stupas in a clearing; fresh axe marks, a hidden poacher camp with crates of sacred wood.' },
      d: { n: 'สระบัวต้องสาป', d: 'A black lotus pond where the water whispers; a wounded tree-nymph hides under the leaves.' },
      e: { n: 'ศาลชั้นในใต้ต้นไทรยักษ์', d: 'The inner shrine under a colossal banyan whose trunk bleeds golden sap — the mad guardian\'s lair.' },
    },
    npcs: {
      headman: { n: 'ผู้ใหญ่มั่น', pub: 'ผู้ใหญ่บ้านที่จ้างพวกเรา', at: 'a', d: 'Village headman, friendly and generous. SECRET: he secretly sold the banyan\'s sacred heartwood to poachers; that wound drove the guardian mad. He lies if asked directly.' },
      hermit: { n: 'ฤๅษีตาบอด', pub: 'ฤๅษีชราผู้รู้เรื่องป่า', at: 'b', d: 'Blind old hermit, once the guardian\'s friend. Knows the guardian is in pain, not evil, and can bless holy water that weakens its rage.' },
      nymph: { n: 'นางไม้บัวขาว', pub: 'นางไม้ลึกลับในสระบัว', at: 'd', d: 'A wounded tree-nymph, servant of the guardian. Shy and scared; if helped (healed, protected, spoken to kindly) she joins the heroes.' },
    },
    clues: {
      truth: { th: 'สมุดบัญชีพรานป่า: ผู้ใหญ่มั่นขายแก่นไม้ศักดิ์สิทธิ์', at: 'c', d: 'Searching the poacher camp reveals a ledger proving the headman sold the sacred heartwood.' },
      weak: { th: 'น้ำมนต์ของฤๅษี', at: 'hermit', d: 'The hermit blesses holy water if the heroes earn his trust; it calms and weakens the guardian.' },
      ally: { th: 'นางไม้บัวขาวมาเป็นพวก', at: 'nymph', d: 'Helping the nymph makes her an ally who fights beside the heroes.' },
      key: { th: 'ได้แก่นไม้ศักดิ์สิทธิ์คืนมา', at: 'c', d: 'Recovering the stolen heartwood from the poacher crates (hard to carry, guarded).' },
      map: { th: 'แผนที่ป่าเก่าในหีบเครื่องเซ่นหน้าหมู่บ้าน', at: 'a', d: 'Searching the offering chest at the village shrine finds an old map of the whole forest.' },
    },
    boss: { d: 'The guardian of the forest. Its sacred heartwood was cut and sold; the pain drove it mad. It still loves the forest.', sway: 'apologise for the village, return the heartwood, promise to protect the forest, speak of the hermit', taunt: 'it failed to protect its own forest; it is now the monster it guarded against' },
    twist: 'The friendly headman who hired the party is the real cause of the curse.',
    end: {
      mercyKey: ['ป่าฟื้นคืนชีวิต', 'The heartwood is returned; the guardian heals, the forest blooms and blesses the heroes and village.'],
      mercy: ['คำสัญญาใต้ต้นไทร', 'The guardian calms but remains wounded; the heroes promise to guard the forest until it heals.'],
      broken: ['เทวดาผู้สิ้นหวัง', 'The guardian loses its will and fades into the old tree; the forest is safe but silent and grey.'],
      slainTruth: ['ความยุติธรรมของป่า', 'The guardian falls; the heroes expose the headman, who is punished. The forest mourns but is avenged.'],
      slain: ['ป่าที่ไร้ผู้เฝ้า', 'The guardian falls; the curse ends, but without a guardian, the poachers will return.'],
    },
  },
  sky: {
    nodes: {
      a: { n: 'ท่าเรือตลาดน้ำลอยฟ้า', d: 'The busy floating market pier at the lantern festival; the theft just happened and a merchant guild master shouts orders.' },
      b: { n: 'ร้านน้ำชาของยายหมอดู', d: 'A tea boat where an old fortune teller watches the sky currents.' },
      c: { n: 'สะพานเชือกเหนือทะเลเมฆ', d: 'Swaying rope bridges between sinking islands; wind sprites snatch things.' },
      d: { n: 'อู่เรือเหาะร้าง', d: 'An abandoned airship dock full of smugglers and a young deckhand who saw everything.' },
      e: { n: 'เรือธงราชันย์โจรเมฆา', d: 'The cloud-pirate king\'s flagship inside a storm cloud, the stolen crystal glowing on the mast.' },
    },
    npcs: {
      guild: { n: 'นายห้างทองคำ', pub: 'นายกสมาคมพ่อค้า ผู้จ้างพวกเรา', at: 'a', d: 'Rich guild master. SECRET: years ago he cheated the pirate king\'s family out of their island; the theft is revenge.' },
      seer: { n: 'ยายจันทร์หมอดู', pub: 'ยายหมอดูอ่านลมฟ้า', at: 'b', d: 'Old fortune teller; can read the storm and tell where the flagship\'s weak hull is.' },
      deckhand: { n: 'เจ้าแป้น', pub: 'เด็กเรือที่เห็นเหตุการณ์', at: 'd', d: 'A young deckhand, the pirate king\'s little brother in hiding. If befriended he helps; he wants his brother to stop before someone dies.' },
    },
    clues: {
      truth: { th: 'ความจริง: นายห้างโกงเกาะของครอบครัวโจรเมฆา', at: 'deckhand', d: 'The deckhand tells the pirate king\'s sad story.' },
      weak: { th: 'จุดเปราะของเรือธงที่ยายหมอดูเห็น', at: 'seer', d: 'The seer reveals the flagship\'s weak hull plank.' },
      ally: { th: 'เจ้าแป้นขอไปด้วย', at: 'deckhand', d: 'The deckhand joins and helps in the fight.' },
      key: { th: 'โฉนดเกาะเก่าในตู้นายห้าง', at: 'a', d: 'Sneaking into the guild master\'s office finds the original island deed.' },
      map: { th: 'ยายจันทร์วาดแผนที่กระแสลมให้', at: 'seer', d: 'The seer draws a map of the wind currents between all the islands.' },
    },
    boss: { d: 'The cloud-pirate king, robbed of his family island as a child; he steals the crystal to make the city feel what he lost.', sway: 'show the island deed, promise justice against the guild master, mention his little brother', taunt: 'he became a thief exactly like the man he hates' },
    twist: 'The guild master who hired the party cheated the pirate king\'s family long ago.',
    end: {
      mercyKey: ['เกาะคืนเจ้าของ', 'The deed is returned; the pirate king gives back the crystal, the brothers reunite, the guild master is shamed.'],
      mercy: ['สงบศึกกลางเมฆ', 'The pirate king returns the crystal and sails away; the city is saved but the old wrong is unpaid.'],
      broken: ['ราชันย์ผู้หมดเรือ', 'Humiliated, the pirate king drops the crystal and his crew deserts him.'],
      slainTruth: ['ความจริงหลังพายุ', 'The pirate king falls; the heroes expose the guild master in front of the whole market.'],
      slain: ['คริสตัลคืนเมือง', 'The crystal returns and the islands rise again; the festival continues as if nothing happened.'],
    },
  },
  mine: {
    nodes: {
      a: { n: 'จัตุรัสเมืองเหมืองร้าง', d: 'An empty dwarf town square, doors open, warm meals left on tables; a lone foreman sits drunk.' },
      b: { n: 'วิหารบรรพชนคนแคระ', d: 'A stone hall of ancestor statues and rune tablets; an old priestess tends the fire.' },
      c: { n: 'อุโมงค์รางรถเข็น', d: 'Deep cart tunnels with fresh claw marks and dropped helmets; digging sounds echo.' },
      d: { n: 'ห้องขังคนงานใต้ดิน', d: 'A cave where missing miners are trapped in stone cocoons, still alive; a young miner is awake.' },
      e: { n: 'โพรงยักษ์ใต้โลก', d: 'A vast cavern of crystals — the rock worm\'s nest, its eggs glowing.' },
    },
    npcs: {
      foreman: { n: 'หัวหน้าคนงานบรอก', pub: 'หัวหน้าคนงานที่รอดมาคนเดียว', at: 'a', d: 'Drunk foreman. SECRET: he ordered the miners to dig into the worm\'s egg chamber for crystals despite warnings.' },
      priest: { n: 'แม่เฒ่าฮิลดา', pub: 'นักบวชเฒ่าแห่งวิหารบรรพชน', at: 'b', d: 'Old priestess; rune tablets say the worm is a mother guardian of the deep, and that a deep-song soothes stone.' },
      miner: { n: 'ทิมน้อย', pub: 'คนงานหนุ่มที่ติดอยู่ข้างล่าง', at: 'd', d: 'A young trapped miner; if freed he guides the heroes and fights with his pick.' },
    },
    clues: {
      truth: { th: 'แผ่นจารึก: หนอนหินคือแม่ผู้ปกป้องไข่', at: 'priest', d: 'The priestess reveals the worm is only protecting its eggs.' },
      weak: { th: 'จุดอ่อนใต้เกล็ดหิน (จากแผนที่เหมือง)', at: 'c', d: 'An old mining map shows a soft crack in the worm\'s shell.' },
      ally: { th: 'ทิมน้อยร่วมทีม', at: 'miner', d: 'Freeing the young miner makes him an ally.' },
      key: { th: 'คำสั่งขุดที่บรอกเซ็นไว้', at: 'a', d: 'Searching the foreman\'s office finds the signed order to dig into the egg chamber.' },
      map: { th: 'แผนที่อุโมงค์ที่สลักบนกำแพงวิหาร', at: 'b', d: 'Studying the temple wall carvings reveals a map of all the tunnels.' },
    },
    boss: { d: 'A colossal rock worm, a mother protecting her eggs after miners broke into her nest.', sway: 'promise to seal the tunnel and leave her eggs alone, show respect for the deep', taunt: 'her eggs are exposed and she is too slow to protect them' },
    twist: 'The surviving foreman caused the disaster by greed.',
    end: {
      mercyKey: ['สัญญาแห่งหินลึก', 'The worm returns to her eggs; the dwarves seal the nest and the foreman is judged. Peace with the deep.'],
      mercy: ['ทางที่ถูกปิด', 'The worm lets the miners go; the tunnels are sealed forever and the town must find new work.'],
      broken: ['แม่ที่ถอยหนี', 'The worm flees deeper with her eggs; the mine is free but rumbles at night.'],
      slainTruth: ['บาปของคนขุดลึก', 'The worm dies; the miners are saved, but everyone knows whose greed caused it.'],
      slain: ['เหมืองกลับมาคึกคัก', 'The worm dies, the miners return home and the mine reopens, rich with crystals.'],
    },
  },
  ship: {
    nodes: {
      a: { n: 'ดาดฟ้ากลางพายุ', d: 'The storm-lashed deck; the captain shouts, sailors pray, a drowned sailor climbs over the rail.' },
      b: { n: 'ห้องโดยสารชั้นหนึ่ง', d: 'Luxury cabins with nervous passengers: a noblewoman, a scholar and a quiet widow.' },
      c: { n: 'ห้องเก็บสินค้าใต้ท้องเรือ', d: 'The flooding cargo hold with a strange sealed coffin among the crates.' },
      d: { n: 'ห้องหมอประจำเรือ', d: 'The ship doctor\'s cabin, full of seaweed-stained notes and a captured drowned sailor in chains.' },
      e: { n: 'เสากระโดงกลางพายุ', d: 'The top of the main mast in the eye of the storm, where the sea-witch reveals herself.' },
    },
    npcs: {
      captain: { n: 'กัปตันเหล็กไหล', pub: 'กัปตันเรือ', at: 'a', d: 'Stern captain. SECRET: the coffin in the hold holds the sea-witch\'s drowned daughter, stolen from a sea shrine to sell.' },
      widow: { n: 'แม่ม่ายเงียบ', pub: 'ผู้โดยสารหญิงที่เงียบผิดปกติ', at: 'b', d: 'A quiet widow — actually the sea-witch in disguise. She drops hints about the coffin and judges how the heroes treat the dead.' },
      doctor: { n: 'หมอเกลือ', pub: 'หมอประจำเรือ', at: 'd', d: 'Ship doctor studying the drowned sailors; knows a salt-and-silver mixture that burns sea magic. Will help if protected.' },
    },
    clues: {
      truth: { th: 'โลงศพในท้องเรือคือลูกสาวของแม่มดทะเล', at: 'c', d: 'Opening the sealed coffin reveals a drowned girl wearing a sea-shrine crown.' },
      weak: { th: 'ผงเกลือเงินของหมอ', at: 'doctor', d: 'The doctor gives salt-silver powder that weakens sea magic.' },
      ally: { th: 'หมอเกลือมาช่วยรบ', at: 'doctor', d: 'The doctor joins the fight with alchemical bombs.' },
      key: { th: 'จับได้ว่าแม่ม่ายคือแม่มด', at: 'widow', d: 'Seeing through the widow\'s disguise before the final scene.' },
      map: { th: 'แผนผังเรือจากกัปตัน', at: 'captain', d: 'The captain hands over the ship\'s deck plan if he trusts the heroes.' },
    },
    boss: { d: 'The sea-witch, whose drowned daughter was stolen from a sea shrine by the captain. She raised the storm to take her child home.', sway: 'promise to return the daughter\'s body to the sea, condemn the captain', taunt: 'she is drowning innocent sailors exactly as her daughter was drowned' },
    twist: 'The captain stole the witch\'s daughter\'s body to sell; the witch is a grieving mother.',
    end: {
      mercyKey: ['ลูกสาวคืนสู่ทะเล', 'The heroes return the daughter to the sea; the storm ends and the witch blesses the ship forever.'],
      mercy: ['พายุสงบ', 'The witch calms the storm and leaves with a warning; the ship limps home.'],
      broken: ['แม่มดจมหาย', 'The witch breaks down and sinks into the waves; the storm fades, sad and quiet.'],
      slainTruth: ['กัปตันต้องชดใช้', 'The witch falls; the heroes expose the captain, who is arrested in port.'],
      slain: ['รอดจากพายุ', 'The witch falls and the storm clears; the cargo arrives on time.'],
    },
  },
  sunken: {
    nodes: {
      a: { n: 'แนวปะการังกับซากเรือ', d: 'A coral reef around old shipwrecks; a talkative old turtle sleeps on a mast.' },
      b: { n: 'วัดใต้น้ำของเงือกเฒ่า', d: 'A small underwater temple where an elderly mermaid keeps legends on shell tablets.' },
      c: { n: 'ประตูเมืองทองคำ', d: 'Golden city gates guarded by fish-men soldiers, half of them unhappy with their king.' },
      d: { n: 'ตลาดมนุษย์ปลา', d: 'An underwater market where a rebel fish-man captain secretly gathers allies.' },
      e: { n: 'วังพญานาคราช', d: 'The naga king\'s palace, the stolen moon-shadow shining in his coils.' },
    },
    npcs: {
      turtle: { n: 'ปู่เต่าพันปี', pub: 'เต่าเฒ่าช่างพูด', at: 'a', d: 'Thousand-year turtle; gossip; knows the naga king loved the moon goddess, who left him.' },
      mermaid: { n: 'ยายเงือกมุก', pub: 'เงือกเฒ่าผู้รักษาตำนาน', at: 'b', d: 'Elderly mermaid; knows the naga\'s heart-scale is cracked from grief.' },
      rebel: { n: 'ขุนครีบเงิน', pub: 'นายทหารมนุษย์ปลา', at: 'd', d: 'Fish-man captain plotting rebellion; wants the naga stopped, not killed. Joins if trusted.' },
    },
    clues: {
      truth: { th: 'พญานาคขโมยเงาจันทร์เพราะเทพีจันทร์ทิ้งไป', at: 'turtle', d: 'The turtle tells the love story.' },
      weak: { th: 'เกล็ดหัวใจที่ร้าวของพญานาค', at: 'mermaid', d: 'The mermaid reveals the cracked heart-scale.' },
      ally: { th: 'ขุนครีบเงินกับทหารกบฏมาช่วย', at: 'rebel', d: 'The rebel captain joins the heroes.' },
      key: { th: 'จดหมายรักของเทพีจันทร์', at: 'c', d: 'Found in the city archive near the gates: the moon goddess\'s last letter saying she will return each full moon.' },
      map: { th: 'ปู่เต่าเล่าเส้นทางทั้งเมืองใต้น้ำ', at: 'turtle', d: 'The turtle describes every route through the sunken city.' },
    },
    boss: { d: 'The naga king, heartbroken when the moon goddess left; he stole the moon-shadow to keep a piece of her.', sway: 'tell him she still loves him, show the letter, remind him his people suffer', taunt: 'he is a pathetic thief clinging to a shadow because no one stays with him' },
    twist: 'The fearsome naga king is a heartbroken lover, not a tyrant.',
    end: {
      mercyKey: ['จันทร์เต็มดวงใต้สมุทร', 'The letter moves the naga; he releases the moon-shadow and waits for the full moon. Tides heal.'],
      mercy: ['ราชาที่ปล่อยวาง', 'The naga releases the moon-shadow and closes himself in his palace forever.'],
      broken: ['นาคผู้สิ้นศรัทธา', 'The naga crumbles in grief; the fish-men crown a new ruler.'],
      slainTruth: ['บัลลังก์ใหม่ใต้ทะเล', 'The naga falls; the rebel captain becomes king and promises fairness.'],
      slain: ['เงาจันทร์กลับฟ้า', 'The naga falls and the moon-shadow rises home; the tides return to normal.'],
    },
  },
  fair: {
    nodes: {
      a: { n: 'ซุ้มประตูงานวัด', d: 'The fair entrance at 3 a.m., lights flickering, a ticket booth run by a smiling girl with no shadow.' },
      b: { n: 'ร้านแลกความทรงจำ', d: 'A stall where an old vendor trades toys for memories; jars of glowing memories line the shelves.' },
      c: { n: 'โรงหุ่นกระบอก', d: 'A puppet theatre where puppets perform the fair\'s tragic history by themselves.' },
      d: { n: 'ชิงช้าสวรรค์ผีสิง', d: 'A haunted ferris wheel; a lost boy rides it forever, crying.' },
      e: { n: 'เวทีลิเกของนายโรงผี', d: 'The grand stage where the ghost ringmaster performs his endless final show.' },
    },
    npcs: {
      girl: { n: 'หนูแดง', pub: 'เด็กขายตั๋วไม่มีเงา', at: 'a', d: 'Ticket girl, a ghost; the ringmaster\'s daughter. SECRET: she wants her father to rest but is afraid to say it.' },
      vendor: { n: 'ตาเหม่ง', pub: 'พ่อค้าแลกความทรงจำ', at: 'b', d: 'Creepy vendor who serves the ringmaster; will trade a heroes\' memory for a powerful charm. Untrustworthy.' },
      boy: { n: 'เด็กบนชิงช้า', pub: 'เด็กผีที่ร้องไห้บนชิงช้า', at: 'd', d: 'A ghost boy; if comforted, he leads the heroes behind the stage.' },
    },
    clues: {
      truth: { th: 'ละครหุ่น: นายโรงตายในไฟไหม้งานวัดคืนแสดงสุดท้าย', at: 'c', d: 'The puppet show reveals the ringmaster died in a fire during his last show and never finished it.' },
      weak: { th: 'เครื่องรางที่แลกมาด้วยความทรงจำ', at: 'vendor', d: 'Trading a memory to the vendor (a real cost the GM should narrate) gives a charm that weakens the ringmaster.' },
      ally: { th: 'เด็กบนชิงช้าพาไปหลังเวที', at: 'boy', d: 'The ghost boy guides and distracts the ringmaster.' },
      key: { th: 'หนูแดงยอมเผยว่าเป็นลูกสาวนายโรง', at: 'girl', d: 'Earning the ticket girl\'s trust; she will join her father on stage.' },
      map: { th: 'ผังงานวัดในโหลความทรงจำ', at: 'b', d: 'Opening one glowing memory jar shows the whole fair layout from above.' },
    },
    boss: { d: 'The ghost ringmaster who died in a fire during his final show; he traps visitors to finish the show forever.', sway: 'help him finish the show with an applause, bring his daughter, tell him the show was wonderful', taunt: 'his show was a failure and the fire was his fault' },
    twist: 'The ghost ticket girl is the ringmaster\'s daughter.',
    end: {
      mercyKey: ['การแสดงรอบสุดท้าย', 'Father and daughter take a final bow together; the fair fades at dawn and everyone wakes free.'],
      mercy: ['เสียงปรบมือก่อนฟ้าสาง', 'The heroes give the ringmaster his applause; he rests, and the loop ends.'],
      broken: ['ม่านที่ไม่มีวันเปิด', 'The ringmaster collapses in shame; the fair crumbles to ash and the heroes run out at dawn.'],
      slainTruth: ['ไฟที่ดับลง', 'The ringmaster is destroyed; the heroes know the truth and light incense for the dead of the fire.'],
      slain: ['หนีออกจากวงวน', 'The ringmaster is destroyed; the heroes wake in an empty field at dawn, unsure it was real.'],
    },
  },
  frost: {
    nodes: {
      a: { n: 'หมู่บ้านไวกิ้งกลางพายุหิมะ', d: 'A snowed-in longhouse village; the jarl rallies warriors, frost goblins raid at the edges.' },
      b: { n: 'กระท่อมหมอผีเกาะหิมะ', d: 'A rune-witch\'s hut with bones and runes, warm fire, and a talking raven.' },
      c: { n: 'น้ำตกเยือกแข็ง', d: 'A frozen waterfall with giant footprints and a yeti cave behind the ice.' },
      d: { n: 'ค่ายพรานล่ามังกร', d: 'A camp of dragon hunters arguing about a glowing crystal they carry.' },
      e: { n: 'ถ้ำน้ำแข็งของมังกรโบราณ', d: 'A cathedral of ice where the ancient frost dragon has awoken in fury.' },
    },
    npcs: {
      jarl: { n: 'จาร์ลบียอร์น', pub: 'หัวหน้าหมู่บ้านไวกิ้ง', at: 'a', d: 'Proud jarl. SECRET: his son Eirik stole the dragon\'s heart-crystal to win glory; the jarl suspects and hides it.' },
      witch: { n: 'แม่มดรูนซิกริด', pub: 'แม่มดอักษรรูน', at: 'b', d: 'Rune-witch; knows the dragon keeps winter in balance and sleeps only with its heart-crystal; can carve a fire rune that weakens it.' },
      eirik: { n: 'เอียริก', pub: 'นักล่าหนุ่มในค่ายพราน', at: 'd', d: 'The jarl\'s son, carrying the stolen crystal with the hunters; regrets it and fears his father. Can join the heroes.' },
    },
    clues: {
      truth: { th: 'มังกรรักษาสมดุลฤดูหนาว มันตื่นเพราะผลึกหัวใจถูกขโมย', at: 'witch', d: 'The witch explains the dragon\'s role.' },
      weak: { th: 'อักษรรูนไฟของแม่มดซิกริด', at: 'witch', d: 'The witch carves a fire rune on a weapon.' },
      ally: { th: 'เอียริกร่วมทีม', at: 'eirik', d: 'Eirik joins the heroes with his spear.' },
      key: { th: 'ได้ผลึกหัวใจมังกรคืน', at: 'd', d: 'Taking the heart-crystal from the hunters (persuade, trick or steal).' },
      map: { th: 'แผนที่หนังกวางของจาร์ล', at: 'jarl', d: 'The jarl lends his deer-hide map of the valley.' },
    },
    boss: { d: 'An ancient frost dragon who keeps the winter in balance; woken in rage when its heart-crystal was stolen.', sway: 'return its heart-crystal, apologise for the thief, ask it to sleep again', taunt: 'a mighty dragon fooled and robbed by a single boy' },
    twist: 'The jarl\'s own son stole the crystal.',
    end: {
      mercyKey: ['ฤดูใบไม้ผลิมาเยือน', 'The crystal returns; the dragon sleeps, the winter breaks and the first flowers bloom.'],
      mercy: ['ข้อตกลงกับมังกร', 'The dragon sleeps but demands a yearly offering; the village survives.'],
      broken: ['มังกรบินจากไป', 'Shamed, the dragon flies north forever; winter fades slowly, the land a little emptier.'],
      slainTruth: ['บทเพลงของวีรชน', 'The dragon falls; Eirik confesses and the saga is sung of brave and foolish men alike.'],
      slain: ['หัวใจมังกรในโถงจาร์ล', 'The dragon falls; the crystal hangs in the jarl\'s hall and winters grow strange.'],
    },
  },
  vamp: {
    nodes: {
      a: { n: 'ห้องบอลรูมงานสวมหน้ากาก', d: 'A candlelit ballroom of masked guests dancing too perfectly; a nervous butler serves wine.' },
      b: { n: 'สวนกุหลาบหนาม', d: 'A moonlit rose garden with a gardener who hums sad songs at a grave.' },
      c: { n: 'ห้องสมุดลับ', d: 'A hidden library with family portraits and the count\'s century-old diary.' },
      d: { n: 'สุสานใต้คฤหาสน์', d: 'Crypts below the mansion where missing guests sleep in coffins, alive but pale.' },
      e: { n: 'หอคอยจันทร์สีเลือด', d: 'The tower top under the red moon where the count performs the ritual to choose his heir.' },
    },
    npcs: {
      butler: { n: 'พ่อบ้านเกรฟส์', pub: 'พ่อบ้านขี้กังวล', at: 'a', d: 'Nervous butler, secretly a half-turned servant desperate to be freed; knows the count\'s routines.' },
      gardener: { n: 'คนสวนลิลี่', pub: 'คนสวนที่ร้องเพลงเศร้า', at: 'b', d: 'The gardener tends the grave of the count\'s human wife, who died centuries ago. Knows garlic and holy roses hurt him.' },
      guest: { n: 'คุณหญิงมาร์โกต์', pub: 'แขกสาวที่หายตัวไป', at: 'd', d: 'A missing guest asleep in a coffin; if woken and protected, she fights beside the heroes with a silver hairpin.' },
    },
    clues: {
      truth: { th: 'บันทึกท่านเคานต์: เขาตามหาคนแทนภรรยาที่ตายไป', at: 'c', d: 'The diary reveals the count only seeks someone to end his loneliness since his wife died.' },
      weak: { th: 'กุหลาบศักดิ์สิทธิ์จากหลุมศพภรรยา', at: 'gardener', d: 'The gardener gives a holy rose that burns the count.' },
      ally: { th: 'คุณหญิงมาร์โกต์ตื่นมาช่วยสู้', at: 'guest', d: 'Waking the missing guest gains an ally.' },
      key: { th: 'จดหมายฉบับสุดท้ายของภรรยาท่านเคานต์', at: 'b', d: 'Found buried by the grave: the wife asked him to let go and live gently.' },
      map: { th: 'พ่อบ้านแอบวาดผังคฤหาสน์ให้', at: 'butler', d: 'The butler secretly sketches the mansion\'s floor plan.' },
    },
    boss: { d: 'An ancient vampire count who lost his human wife centuries ago and seeks an heir to share eternity.', sway: 'read his wife\'s letter, remind him of her wish, offer him peace at dawn', taunt: 'his wife would be disgusted by what he became; he is a lonely old leech' },
    twist: 'The count is not hunting food but a companion; his loneliness is the true curse.',
    end: {
      mercyKey: ['รุ่งอรุณครั้งสุดท้าย', 'The count reads her letter and walks into the sunrise to join his wife in peace.'],
      mercy: ['ท่านเคานต์ปล่อยแขก', 'The count frees all guests and seals himself in his crypt to sleep for a century.'],
      broken: ['ค้างคาวตัวสุดท้าย', 'Shamed, the count turns into a bat and flees; the mansion falls silent.'],
      slainTruth: ['ความเหงาที่จบลง', 'The count falls; the heroes bury him beside his wife.'],
      slain: ['คฤหาสน์ที่ว่างเปล่า', 'The count falls to dust; the guests are free and the mansion is sold.'],
    },
  },
  desert: {
    nodes: {
      a: { n: 'ค่ายกลางทะเลทราย', d: 'A desert camp at the pyramid\'s foot; a camel guide argues with rival treasure hunters.' },
      b: { n: 'โอเอซิสของนักบวชทราย', d: 'An oasis shrine where a desert priestess reads star charts.' },
      c: { n: 'ทางเดินกับดักอักษรภาพ', d: 'Trapped corridors with hieroglyph puzzles and a wounded rival hunter.' },
      d: { n: 'ห้องสมบัติปลอม', d: 'A treasure room of fake gold; the rival leader digs for the pharaoh\'s seal.' },
      e: { n: 'ห้องเก็บพระศพฟาโรห์', d: 'The burial chamber where the pharaoh has risen in a storm of sand.' },
    },
    npcs: {
      guide: { n: 'ซาลิมผู้นำทาง', pub: 'คนนำทางอูฐขี้เล่น', at: 'a', d: 'Funny camel guide, descendant of the pyramid\'s guardians; knows the pharaoh was a kind king betrayed by his priests.' },
      priestess: { n: 'นักบวชนาเฟรา', pub: 'นักบวชแห่งโอเอซิส', at: 'b', d: 'Desert priestess; knows the burial prayer that weakens the risen pharaoh.' },
      rival: { n: 'คาร์เตอร์จอมโลภ', pub: 'หัวหน้านักล่าสมบัติคู่แข่ง', at: 'd', d: 'Greedy rival leader who stole the pharaoh\'s seal and woke him. Can be persuaded to help or to give back the seal.' },
    },
    clues: {
      truth: { th: 'ฟาโรห์เคยเป็นกษัตริย์ใจดีที่ถูกนักบวชทรยศ', at: 'guide', d: 'The guide tells the true history.' },
      weak: { th: 'บทสวดฝังพระศพของนาเฟรา', at: 'priestess', d: 'The priestess teaches the burial prayer.' },
      ally: { th: 'คาร์เตอร์กลับใจมาช่วย', at: 'rival', d: 'The rival joins the heroes (reluctantly).' },
      key: { th: 'ได้ตราฟาโรห์คืน', at: 'd', d: 'Recovering the pharaoh\'s seal from the rival.' },
      map: { th: 'แผนที่พีระมิดในเป้นักล่าสมบัติคู่แข่ง', at: 'a', d: 'Searching the rival hunters\' tents at the camp finds a map of the pyramid.' },
    },
    boss: { d: 'A once-kind pharaoh, betrayed and cursed by his priests; woken by thieves who stole his seal.', sway: 'return his seal, honour him as a good king, promise to protect his tomb', taunt: 'his own priests laughed as they buried him; he is a forgotten king of dust' },
    twist: 'The guide is a descendant of the tomb guardians.',
    end: {
      mercyKey: ['ราชาผู้หลับใหลอย่างสงบ', 'The seal returns; the pharaoh blesses the heroes and sleeps; the pyramid sinks into the sand.'],
      mercy: ['คำสาบานต่อฟาโรห์', 'The pharaoh sleeps on the heroes\' oath to guard his tomb.'],
      broken: ['ผงธุลีแห่งอดีต', 'The pharaoh crumbles into sand, his story forgotten.'],
      slainTruth: ['ประวัติศาสตร์ที่ถูกต้อง', 'The pharaoh falls; the heroes tell the world the truth about the betrayal.'],
      slain: ['สมบัติกลางทะเลทราย', 'The pharaoh falls; the heroes leave rich, and the sand covers the pyramid again.'],
    },
  },
  tower: {
    nodes: {
      a: { n: 'ห้องโถงกลับหัว', d: 'An upside-down entrance hall: stairs on the ceiling, a grumpy talking door, falling potions.' },
      b: { n: 'ห้องครัวของแมวพ่อมด', d: 'The wizard\'s kitchen where his talking cat cooks soup that floats.' },
      c: { n: 'ห้องสมุดเวทกัดได้', d: 'A library of biting books; one book contains the wizard\'s guilty journal.' },
      d: { n: 'ห้องทดลองยาวุ่นวาย', d: 'A chaotic potion lab; the wizard\'s apprentice is stuck to the ceiling.' },
      e: { n: 'ห้องกระจกวิเศษ', d: 'The mirror room at the bottom (top) of the tower where the evil reflection rules.' },
    },
    npcs: {
      cat: { n: 'ท่านเหมียวมอร์ติเมอร์', pub: 'แมวพ่อมดพูดได้', at: 'b', d: 'The wizard\'s talking cat; sarcastic, knows the reflection is the wizard\'s rejected feelings (anger, jealousy) cast out by a spell.' },
      apprentice: { n: 'ลูกศิษย์ปิ๊ป', pub: 'ลูกศิษย์ซุ่มซ่าม', at: 'd', d: 'Clumsy apprentice stuck to the ceiling; if freed, joins with wild spells.' },
      door: { n: 'ประตูขี้บ่น', pub: 'ประตูพูดได้จอมบ่น', at: 'a', d: 'A grumpy talking door; if flattered, reveals the mirror\'s crack spell.' },
    },
    clues: {
      truth: { th: 'บันทึกพ่อมด: เงาคือความรู้สึกที่เขาไล่ทิ้ง', at: 'c', d: 'The journal shows the wizard cast out his own bad feelings; the reflection just wants to be accepted.' },
      weak: { th: 'คาถาร้าวกระจกจากประตูขี้บ่น', at: 'door', d: 'The flattered door teaches the crack spell.' },
      ally: { th: 'ลูกศิษย์ปิ๊ปมาช่วย', at: 'apprentice', d: 'Freed apprentice joins.' },
      key: { th: 'ตัวจริงของพ่อมดติดอยู่ในโหลแก้ว', at: 'cat', d: 'The cat reveals the real wizard is shrunk inside a jar in the kitchen.' },
      map: { th: 'ท่านเหมียวชี้ทางในหอคอยทั้งหมด', at: 'cat', d: 'The cat explains the whole upside-down tower layout.' },
    },
    boss: { d: 'The wizard\'s evil reflection, made of the feelings he cast out; it flipped the tower and wants to replace him.', sway: 'tell it everyone has bad feelings, bring the real wizard to accept it back, offer a hug', taunt: 'it is just a cheap copy, a leftover feeling nobody wanted' },
    twist: 'The villain is part of the wizard himself.',
    end: {
      mercyKey: ['พ่อมดที่ครบถ้วน', 'The wizard hugs his reflection; they merge, the tower flips right side up and throws a party.'],
      mercy: ['เงาที่ได้บ้าน', 'The reflection calms and lives in the mirror as the tower\'s new caretaker.'],
      broken: ['กระจกแตกเป็นพันชิ้น', 'The reflection shatters in tears; the tower drops back down with a huge thud.'],
      slainTruth: ['บทเรียนของพ่อมด', 'The reflection is destroyed; the wizard learns to face his feelings.'],
      slain: ['หอคอยกลับหัวกลับหาง', 'The reflection is destroyed; the tower flips back — mostly. The toilets stay on the ceiling.'],
    },
  },
  mushroom: {
    nodes: {
      a: { n: 'ชายป่าเห็ดยามค่ำ', d: 'The glowing forest edge where sleepwalking villagers walk in a line; a worried mother searches for her son.' },
      b: { n: 'บ่อน้ำพุของภูตกบ', d: 'A spring where a frog-fairy merchant sells riddles and favours.' },
      c: { n: 'หมู่บ้านภูตจิ๋ว', d: 'A tiny fairy village in mushroom caps, offering tricky bargains.' },
      d: { n: 'สวนคนหลับ', d: 'A garden where sleepers grow into mushrooms; a half-awake knight struggles.' },
      e: { n: 'วังเห็ดยักษ์ของราชินีสปอร์', d: 'The giant mushroom palace where the Spore Queen sings her lullaby.' },
    },
    npcs: {
      mother: { n: 'แม่มาลี', pub: 'แม่ที่ตามหาลูกชาย', at: 'a', d: 'A mother searching for her son. SECRET: her son is the Spore Queen\'s chosen prince; she once picked the queen\'s sacred mushroom to cure him, which started everything.' },
      frog: { n: 'ภูตกบพ่อค้า', pub: 'ภูตกบขายปริศนา', at: 'b', d: 'A frog-fairy who answers questions for riddles; knows a waking-bell song hurts the queen.' },
      knight: { n: 'อัศวินเซอร์ฮอว์ก', pub: 'อัศวินที่กำลังจะหลับ', at: 'd', d: 'A sleepy knight half-turned into mushroom; if woken (loud, cold water, a song) he fights for the heroes.' },
    },
    clues: {
      truth: { th: 'ราชินีสปอร์เศร้าเพราะเห็ดศักดิ์สิทธิ์ถูกเด็ดไป', at: 'c', d: 'Fairies reveal the queen lost her sacred mushroom child and takes sleepers to fill her empty kingdom.' },
      weak: { th: 'เพลงระฆังปลุกจากภูตกบ', at: 'frog', d: 'Solving the frog\'s riddle teaches the waking song.' },
      ally: { th: 'เซอร์ฮอว์กตื่นมาช่วย', at: 'knight', d: 'Waking the knight.' },
      key: { th: 'แม่มาลียอมสารภาพเรื่องเห็ดที่เด็ดไป', at: 'mother', d: 'Gaining the mother\'s confession and her promise to apologise.' },
      map: { th: 'ภูตกบแลกแผนที่ป่ากับปริศนา', at: 'frog', d: 'The frog-fairy trades a forest map for a solved riddle.' },
    },
    boss: { d: 'The Spore Queen, a gentle fae whose sacred mushroom child was picked by a human; in grief she builds a kingdom of sleepers.', sway: 'bring the mother\'s apology, offer to plant a new sacred mushroom, promise villagers will respect the forest', taunt: 'she is a sad old fungus ruling over sleeping strangers who will never love her' },
    twist: 'The worried mother started the whole curse.',
    end: {
      mercyKey: ['การให้อภัยแห่งป่า', 'The mother apologises; the queen forgives, everyone wakes, and a new sacred mushroom is planted together.'],
      mercy: ['เพลงกล่อมที่จบลง', 'The queen releases the sleepers and the forest closes its paths to humans.'],
      broken: ['ราชินีที่ร่วงโรย', 'The queen wilts in sorrow; the sleepers wake confused, the forest darkens.'],
      slainTruth: ['บทเรียนของหมู่บ้าน', 'The queen falls; the village learns why and protects the forest.'],
      slain: ['ทุกคนตื่นแล้ว', 'The queen falls, the spores fade and everyone wakes in the morning sun.'],
    },
  },
  dino: {
    nodes: {
      a: { n: 'ชายหาดซากเรือ', d: 'A beach with the party\'s wrecked ship; a stranded scientist lady sets up a camp.' },
      b: { n: 'ลากูนน้ำพุร้อน', d: 'Hot springs where a friendly baby triceratops is trapped in a net.' },
      c: { n: 'หมู่บ้านมนุษย์กิ้งก่า', d: 'A lizardfolk village whose shaman fights alien drones.' },
      d: { n: 'ทุ่งเฟิร์นกับซากหุ่นต่างดาว', d: 'A fern field full of broken alien drones; a damaged alien pilot hides in a pod.' },
      e: { n: 'ซากยานอวกาศข้างภูเขาไฟ', d: 'The crashed alien ship beside the volcano, where the cyborg tyrannosaurus guards the launch.' },
    },
    npcs: {
      scientist: { n: 'ดร.อีวา', pub: 'นักวิทยาศาสตร์ที่ติดเกาะ', at: 'a', d: 'Stranded scientist. SECRET: she sent the radio signal that attracted the aliens, hoping to meet them.' },
      shaman: { n: 'ผู้เฒ่าเกล็ดทอง', pub: 'หมอผีมนุษย์กิ้งก่า', at: 'c', d: 'Lizardfolk shaman; the rex was the tribe\'s sacred guardian before the aliens rebuilt it; knows a volcanic poison for its implant.' },
      pilot: { n: 'ซีร์-9', pub: 'นักบินต่างดาวบาดเจ็บ', at: 'd', d: 'An injured alien pilot who disagrees with the experiment; can shut down implants if protected.' },
    },
    clues: {
      truth: { th: 'ทีเร็กซ์เคยเป็นผู้พิทักษ์เผ่า ถูกฝังชิปควบคุม', at: 'shaman', d: 'The shaman explains the rex is a controlled guardian.' },
      weak: { th: 'พิษภูเขาไฟทำลายชิป', at: 'shaman', d: 'The shaman gives volcanic poison.' },
      ally: { th: 'ซีร์-9 ช่วยปิดระบบ', at: 'pilot', d: 'The alien pilot joins.' },
      key: { th: 'ช่วยลูกไทรเซราท็อปส์ออกจากตาข่าย', at: 'b', d: 'Freeing the baby triceratops; its mother will remember.' },
      map: { th: 'แผนที่เกาะที่ดร.อีวาสำรวจไว้', at: 'scientist', d: 'Dr Eva shares her survey map of the island.' },
    },
    boss: { d: 'A tyrannosaurus, the lizardfolk\'s sacred guardian, turned into a cyborg by aliens; inside it still remembers the tribe.', sway: 'call it by its tribe name, remind it of the island, try to reach the animal under the machine', taunt: 'it is a slave of tiny aliens, a puppet with metal strings' },
    twist: 'The friendly scientist called the aliens to the island.',
    end: {
      mercyKey: ['ราชาแห่งเกาะกลับคืน', 'The rex breaks free of the implant; dinosaurs, lizardfolk and the triceratops herd chase the aliens away.'],
      mercy: ['ผู้พิทักษ์ที่ตื่นขึ้น', 'The rex rips out its implant and returns to the jungle; the aliens flee.'],
      broken: ['เครื่องจักรหมดพลัง', 'The rex\'s machine parts fail and it collapses, alive but broken.'],
      slainTruth: ['ความจริงของดร.อีวา', 'The rex falls; the heroes confront Dr Eva, who swears never to call the stars again.'],
      slain: ['หนีออกจากเกาะ', 'The rex falls; the heroes fix an alien shuttle and fly home in style.'],
    },
  },
  clock: {
    nodes: {
      a: { n: 'ตรอกหมอกกับผับนักเลง', d: 'A foggy alley pub full of thugs; an inspector from the police drinks alone.' },
      b: { n: 'ร้านซ่อมนาฬิกาของเด็กสาว', d: 'A tiny clock repair shop run by a clever orphan girl.' },
      c: { n: 'ท่อระบายน้ำใต้เมือง', d: 'Sewers with rats and pipes, leading to a secret factory.' },
      d: { n: 'โรงงานลับใต้ดิน', d: 'A hidden factory where kidnapped inventors are forced to build gears.' },
      e: { n: 'ภายในหอนาฬิกายักษ์', d: 'Inside the great clock tower, where Doctor Gear pilots his giant clockwork spider.' },
    },
    npcs: {
      inspector: { n: 'สารวัตรเกรย์', pub: 'สารวัตรตำรวจขี้เมา', at: 'a', d: 'Police inspector. SECRET: he is paid by the city council to ignore the kidnappings, because the council wants Doctor Gear\'s machines.' },
      girl: { n: 'ทิกกี้', pub: 'เด็กสาวช่างซ่อมนาฬิกา', at: 'b', d: 'Orphan clock-maker; Doctor Gear is her lost father. She knows the spider\'s mainspring weakness.' },
      inventor: { n: 'ศาสตราจารย์บอลต์', pub: 'นักประดิษฐ์ที่ถูกจับ', at: 'd', d: 'Kidnapped inventor; if freed, rallies the others and sabotages the tower.' },
    },
    clues: {
      truth: { th: 'ด็อกเตอร์เฟืองคือพ่อที่หายไปของทิกกี้ เขาบ้าเพราะสภาเมืองขโมยผลงาน', at: 'girl', d: 'Tikki recognises her father\'s design; the council stole his inventions and drove him mad.' },
      weak: { th: 'จุดอ่อนลานสปริงหลักของแมงมุมจักรกล', at: 'girl', d: 'Tikki explains the mainspring weakness.' },
      ally: { th: 'ศาสตราจารย์บอลต์กับนักประดิษฐ์ช่วยก่อวินาศกรรม', at: 'inventor', d: 'Freeing the inventors.' },
      key: { th: 'หลักฐานสภาเมืองจ่ายเงินสารวัตร', at: 'a', d: 'Catching the inspector\'s bribe letters.' },
      map: { th: 'ทิกกี้มีแผนผังท่อระบายน้ำและหอนาฬิกา', at: 'girl', d: 'Tikki unrolls blueprints of the sewers and the clock tower.' },
    },
    boss: { d: 'Doctor Gear, a brilliant inventor whose work was stolen by the city council; he kidnaps inventors to build a machine to stop time on the day his wife died.', sway: 'tell him Tikki is alive and waiting, show proof the council will be exposed', taunt: 'his machines are copies, the council was right to steal from a madman' },
    twist: 'The police inspector and city council are the real villains behind Doctor Gear.',
    end: {
      mercyKey: ['นาฬิกาเดินอีกครั้ง', 'Doctor Gear hugs Tikki; the council is exposed and the clock tower strikes a new hour.'],
      mercy: ['พ่อที่กลับบ้าน', 'Doctor Gear stops his machine and leaves with his daughter.'],
      broken: ['เฟืองที่หยุดหมุน', 'Doctor Gear breaks down; his spider freezes and he is taken away in silence.'],
      slainTruth: ['หมอกจางลง', 'Doctor Gear is defeated; the heroes expose the council and the inspector.'],
      slain: ['คดีปิด', 'Doctor Gear is defeated and the inventors go home; the case is closed, the fog stays.'],
    },
  },
};
export const LOSE_TH = 'ปาร์ตี้พ่ายแพ้';

// ฮีโร่สีเทา: ฆ่า NPC ≥ 1 หรือได้เบาะแสด้วยการข่มขู่/กำลัง ≥ 2 ครั้ง
export const GREY_TH = 'ฮีโร่สีเทา — ผู้คนจดจำพวกเราด้วยความกลัวมากกว่าความรัก';
export const cruelOf = r => Object.keys(r?.dead || {}).filter(k => r.dead[k]).length >= 1 || Object.values(r?.how || {}).filter(h => h === 'fear' || h === 'force').length >= 2;
// เลือกฉากจบ: out = mercy | broken | slain | lose • ST = เรื่องของรอบนี้ (storyOf) หรือชื่อแมพ
export function endingOf(ST, out, flags = {}, cruel = false) {
  const E = (typeof ST === 'string' ? STORY[ST] : ST)?.end; if (!E || out === 'lose') return { id: 'lose', th: LOSE_TH, d: 'The heroes fall; the villain wins this time.' };
  const id = out === 'mercy' ? (flags.key ? 'mercyKey' : 'mercy') : out === 'broken' ? 'broken' : flags.truth ? 'slainTruth' : 'slain';
  if (cruel) return { id, th: E[id][0], d: E[id][1] + ' Yet the heroes won through threats and blood: people whisper their names in fear, not love — grey heroes.', grey: true };
  return { id, th: E[id][0], d: E[id][1] };
}

// ---------- ความอันตรายของแต่ละจุด: 0 ปลอดภัย (ไม่มีศัตรูโผล่) • 1 เล็กน้อย (≤ 2 ตัว 1 ระลอก) • 2 สูง ----------
export const DANGER = [['🟢', 'ปลอดภัย'], ['🟡', 'อันตรายเล็กน้อย'], ['🔴', 'อันตรายสูง']];
const DG0 = { a: 0, b: 1, c: 2, d: 1, e: 2 };
// ---------- นาฬิกาหายนะ: +1 ทุกรอบ (+1 เมื่อค้างฉากนาน) ถึงขั้นไหน บอสแข็งขึ้นตอนโผล่ ----------
export const DOOM_AT = [10, 17, 24];
export const DOOM_FX = [{ hp: 0, will: 0 }, { hp: 0.05, will: 0 }, { hp: 0.1, will: 1 }, { hp: 0.15, will: 2 }];
export const doomStage = v => DOOM_AT.filter(x => (v | 0) >= x).length;

// ---------- รูปแบบเรื่อง (สุ่มต่อเกม): alt = ตัวการ/ปมหักมุมอีกแบบ • spots = ที่ซ่อนเบาะแสอีกแบบ (สุ่มแยกกันทีละอัน) ----------
export const VARS = {
  temple: { dg: { b: 0 }, doom: ['🍂', 'ป่ายังพอหายใจได้', 'ใบไม้ทั่วป่าเริ่มเหี่ยวเป็นสีเทา', 'ยางทองของต้นไทรไหลเป็นสาย', 'เทวดาอารักษ์คลั่งสุดขีด ป่ากำลังตาย'],
    alt: { twist: 'The kind blind hermit cut the sacred heartwood himself to cure his eyes, then blamed poachers.',
      npcs: { headman: { d: 'Village headman, friendly and generous, honestly worried; he has noticed the hermit acting strangely since the curse began.' },
        hermit: { d: 'Blind old hermit, once the guardian\'s friend. SECRET: he cut the sacred heartwood himself to brew an elixir for his blindness; the wound drove the guardian mad. Ashamed, he lies and blames poachers. If he trusts the heroes he still blesses holy water that weakens its rage.' } },
      clues: { truth: { th: 'หม้อยาในกระท่อมฤๅษี: ฤๅษีตัดแก่นไม้ไปทำยารักษาตา', at: 'b', d: 'Searching the hermit\'s hut finds a pot of golden-sap elixir and fresh heartwood shavings: the hermit cut the heartwood.' },
        key: { d: 'Recovering the leftover heartwood the hermit traded to poachers, from their crates (hard to carry, guarded).' } },
      boss: { sway: 'bring the hermit to confess, return the heartwood, promise to protect the forest' },
      end: { slainTruth: ['ความลับของฤๅษี', 'The guardian falls; the hermit confesses and spends his last years replanting the forest.'] } },
    spots: { map: { at: 'headman', th: 'แผนที่ป่าเก่าที่ผู้ใหญ่มั่นเก็บไว้', d: 'The headman keeps an old map of the whole forest at home; he shares it if he trusts the heroes (or is forced).' } } },
  sky: { dg: { b: 0 }, doom: ['🏝️', 'เกาะลอยฟ้ายังอยู่ครบ', 'เกาะเล็ก ๆ เริ่มจมลงทะเลเมฆ', 'ตลาดน้ำเอียงวูบ ผู้คนหนีตาย', 'เกาะใหญ่ทยอยจมหาย'],
    alt: { twist: 'The kindly old fortune teller forged the deed that ruined the pirate king\'s family.',
      npcs: { guild: { d: 'Rich guild master, pompous but honest; he bought the pirate family\'s island legally and has no idea the deed was forged.' },
        seer: { d: 'Old fortune teller; can read the storm and tell where the flagship\'s weak hull is. SECRET: decades ago she forged the deed that took the pirate king\'s family island and sold it to the guild; she lies about it.' } },
      clues: { truth: { th: 'ความจริง: ยายจันทร์ปลอมโฉนดจนครอบครัวโจรเมฆาเสียเกาะ', d: 'The deckhand tells his family\'s story: the old seer forged the deed that took their island.' } },
      boss: { sway: 'show the original island deed, make the seer confess, mention his little brother' },
      end: { mercyKey: ['เกาะคืนเจ้าของ', 'The deed is returned; the pirate king gives back the crystal, the brothers reunite, the seer confesses her forgery.'], slainTruth: ['ความจริงหลังพายุ', 'The pirate king falls; the heroes expose the old seer\'s forgery in front of the whole market.'] } },
    spots: { map: { at: 'd', th: 'แผนที่กระแสลมในอู่เรือร้าง', d: 'Searching the smugglers\' charts in the abandoned dock finds a map of the wind currents between all islands.' } } },
  mine: { dg: { b: 0 }, doom: ['⛏️', 'คนงานในรังหินยังหายใจ', 'รังหินเริ่มแข็งตัว', 'อุโมงค์ถล่มทีละช่วง', 'ไข่หนอนใกล้ฟักแล้ว'],
    alt: { twist: 'The holy priestess urged the miners into the worm\'s egg chamber to take its crystals.',
      npcs: { foreman: { d: 'Drunk foreman, guilt-ridden; he signed the dig order only because the priestess swore the runes allowed it.' },
        priest: { d: 'Old priestess; knows a deep-song soothes stone. SECRET: she read in the runes that the worm\'s eggs hold sacred crystals and pushed the foreman to dig, hoping to rebuild her temple; she hides the tablet that warned against it.' } },
      clues: { truth: { th: 'บรอกสารภาพ: แม่เฒ่าฮิลดายุให้ขุดเอาผลึกจากรังไข่', at: 'foreman', d: 'The foreman confesses the priestess urged the dig into the egg chamber, and that the worm only protects its eggs.' } },
      boss: { sway: 'promise to seal the tunnel and leave her eggs alone, make the priestess confess, show respect for the deep' },
      end: { mercyKey: ['สัญญาแห่งหินลึก', 'The worm returns to her eggs; the dwarves seal the nest and the priestess is judged. Peace with the deep.'], slainTruth: ['บาปของคนขุดลึก', 'The worm dies; the miners are saved, but the priestess\' greed is revealed to all.'] } },
    spots: { weak: { at: 'miner', th: 'ทิมน้อยเห็นรอยร้าวใต้เกล็ดหิน', d: 'The young miner saw the worm up close and knows the soft crack in its shell.' } } },
  ship: { dg: { a: 1, b: 0 }, doom: ['⛈️', 'เรือยังฝ่าพายุไหว', 'น้ำทะลักเข้าท้องเรือ', 'เสากระโดงร้าว ลูกเรือหายไปทีละคน', 'เรือกำลังจะจม'],
    alt: { twist: 'The kind ship doctor bought the sea-witch\'s drowned daughter for his experiments; the witch is a grieving mother.',
      npcs: { captain: { d: 'Stern captain, honest but stubborn; he carries the sealed coffin as paid cargo without knowing what is inside.' },
        doctor: { d: 'Ship doctor studying the drowned sailors; knows a salt-and-silver mixture that burns sea magic. SECRET: he bought the sea-witch\'s drowned daughter from grave robbers for his experiments and hid her in the hold. Will help if protected, guiltily.' } },
      clues: { truth: { th: 'โลงในท้องเรือคือลูกแม่มดทะเล พร้อมใบซื้อของหมอเกลือ', d: 'Opening the sealed coffin reveals a drowned girl wearing a sea-shrine crown and the doctor\'s purchase receipt.' } },
      boss: { d: 'The sea-witch, whose drowned daughter was stolen from a sea shrine and sold to the ship doctor. She raised the storm to take her child home.', sway: 'promise to return the daughter\'s body to the sea, make the doctor confess' },
      end: { slainTruth: ['หมอต้องชดใช้', 'The witch falls; the heroes expose the doctor, who is arrested in port.'] } },
    spots: { map: { at: 'b', th: 'แผนผังเรือในห้องโดยสารชั้นหนึ่ง', d: 'A framed deck plan hangs in the first-class lounge; studying it shows every part of the ship.' } } },
  sunken: { dg: { b: 0 }, doom: ['🌊', 'กระแสน้ำยังนิ่ง', 'น้ำขึ้นลงผิดเวลา เมืองชายฝั่งเริ่มท่วม', 'เงาจันทร์จางลงเรื่อย ๆ', 'ทะเลปั่นป่วนทั้งมหาสมุทร'],
    alt: { twist: 'The wise old mermaid hid the letter that would have kept the naga king sane.',
      npcs: { mermaid: { d: 'Elderly mermaid; knows the naga\'s heart-scale is cracked from grief. SECRET: out of jealousy she hid the moon goddess\'s farewell letter from the naga, so he believed he was abandoned; she lies about it.' } },
      clues: { truth: { th: 'ปู่เต่าเม้าท์: ยายเงือกมุกซ่อนจดหมายของเทพีจันทร์ไว้', d: 'The turtle gossips that the old mermaid hid the moon goddess\'s letter from the naga out of jealousy.' },
        key: { th: 'จดหมายรักของเทพีจันทร์ที่ซ่อนในวัดใต้น้ำ', at: 'b', d: 'Hidden among the shell tablets in the mermaid\'s temple: the moon goddess\'s last letter saying she will return each full moon.' } },
      boss: { sway: 'tell him she still loves him, show the hidden letter, remind him his people suffer' },
      end: { slainTruth: ['บัลลังก์ใหม่ใต้ทะเล', 'The naga falls; the mermaid\'s lie comes out and the rebel captain becomes a fair king.'] } },
    spots: { map: { at: 'd', th: 'แผนที่เมืองใต้น้ำจากตลาดมนุษย์ปลา', d: 'A smuggler\'s chart sold secretly in the fish-man market shows every route.' } } },
  fair: { dg: { a: 1, d: 2, c: 1 }, doom: ['🕒', 'ยังเหลือเวลาก่อนฟ้าสาง', 'ความทรงจำของพวกเราเริ่มเลือนราง', 'นาฬิกางานวัดเดินถอยหลัง', 'อีกนิดเดียวจะติดอยู่ในงานวัดตลอดไป'],
    alt: { twist: 'The memory vendor knocked over the lantern that started the fire and killed the ringmaster.',
      npcs: { vendor: { d: 'Creepy vendor who serves the ringmaster; will trade a hero\'s memory for a powerful charm. SECRET: he knocked over the lantern that started the deadly fire and serves the ghost out of guilt; he lies about it.' } },
      clues: { truth: { th: 'ละครหุ่น: ตาเหม่งทำตะเกียงล้มจนไฟไหม้งานวัด', d: 'The puppet show reveals the ringmaster died in the fire the vendor started by accident, and never finished his show.' } },
      boss: { sway: 'help him finish the show with an applause, bring his daughter, make the vendor confess' },
      end: { slainTruth: ['ไฟที่ดับลง', 'The ringmaster is destroyed; the vendor finally confesses to the fire and the heroes light incense for the dead.'] } },
    spots: { map: { at: 'boy', th: 'เด็กบนชิงช้าชี้ผังงานวัดจากข้างบน', d: 'From the top of the ferris wheel the ghost boy shows the whole fair layout.' } } },
  frost: { dg: { a: 1, b: 0 }, doom: ['❄️', 'พายุหิมะยังพอทน', 'หิมะท่วมถึงหลังคา', 'ทะเลสาบแข็งเป็นน้ำแข็งทั้งผืน', 'ฤดูหนาวนิรันดร์กำลังกลืนหุบเขา'],
    alt: { twist: 'The helpful rune-witch tricked the jarl\'s son into stealing the crystal.',
      npcs: { jarl: { d: 'Proud jarl, worried sick about his missing son Eirik; furious at whoever led him astray.' },
        witch: { d: 'Rune-witch; can carve a fire rune that weakens the dragon. SECRET: she tricked Eirik into stealing the dragon\'s heart-crystal to take its power for herself; she hides this.' } },
      clues: { truth: { th: 'เอียริกสารภาพ: แม่มดซิกริดหลอกให้ขโมยผลึก', at: 'eirik', d: 'Eirik confesses the rune-witch talked him into the theft, and that the dragon keeps winter in balance.' } },
      boss: { sway: 'return its heart-crystal, expose the witch, ask it to sleep again' },
      end: { slainTruth: ['บทเพลงของวีรชน', 'The dragon falls; the witch\'s scheme is exposed and the saga warns of clever tongues.'] } },
    spots: { map: { at: 'b', th: 'อีกาพูดได้เล่าทางทั้งหุบเขา', d: 'The witch\'s talking raven, if fed or tricked, describes every path in the valley.' } } },
  vamp: { dg: { b: 1, c: 1, d: 2 }, doom: ['🌕', 'พระจันทร์ยังไม่แดง', 'พระจันทร์เริ่มเป็นสีเลือด', 'แขกในโลงซีดลงจนแทบไม่หายใจ', 'พิธีเลือกทายาทใกล้เสร็จสิ้น'],
    alt: { twist: 'The nervous butler lures the victims, hoping to be chosen as the immortal heir himself.',
      npcs: { butler: { d: 'Nervous butler. SECRET: he lures guests to the mansion hoping the count will choose HIM as heir; he only pretends to want freedom. Knows the count\'s routines.' } },
      clues: { truth: { th: 'บันทึกท่านเคานต์: พ่อบ้านเป็นคนล่อแขกมาเอง', d: 'The diary reveals the count only seeks companionship since his wife died, and that his butler lures the guests to become heir.' } },
      end: { slainTruth: ['ความเหงาที่จบลง', 'The count falls; the heroes bury him beside his wife and hand the scheming butler to the village.'] } },
    spots: { map: { at: 'c', th: 'ผังคฤหาสน์ในห้องสมุดลับ', d: 'An old architect\'s plan of the mansion is hidden among the library books.' },
      key: { at: 'gardener', th: 'คนสวนเก็บจดหมายฉบับสุดท้ายของภรรยาไว้', d: 'The gardener keeps the wife\'s last letter: she asked the count to let go and live gently.' } } },
  desert: { dg: { b: 0 }, doom: ['⏳', 'พายุทรายยังอยู่ไกล', 'ทรายไหลลงมาปิดทางเดิน', 'คำสาปฟาโรห์แผ่ไปถึงโอเอซิส', 'พายุทรายกลืนพีระมิดทั้งหลัง'],
    alt: { twist: 'The oasis priestess descends from the traitor priests and paid for the theft of the seal.',
      npcs: { priestess: { d: 'Desert priestess; knows the burial prayer that weakens the risen pharaoh. SECRET: she descends from the priests who betrayed him and paid the rival hunters to steal his seal; she lies.' },
        rival: { d: 'Greedy rival leader who stole the pharaoh\'s seal and woke him — paid by someone he will not name. Can be persuaded to help or to give back the seal.' } },
      clues: { truth: { th: 'คาร์เตอร์คาย: นาเฟราจ้างให้ขโมยตรา เธอสืบเชื้อสายนักบวชผู้ทรยศ', at: 'rival', d: 'The rival admits the oasis priestess paid him to steal the seal; her ancestors betrayed the kind pharaoh.' } },
      boss: { sway: 'return his seal, honour him as a good king, expose the priestess' },
      end: { slainTruth: ['ประวัติศาสตร์ที่ถูกต้อง', 'The pharaoh falls; the heroes expose the priestess and tell the world the truth about the betrayal.'] } },
    spots: { map: { at: 'guide', th: 'ซาลิมวาดแผนที่พีระมิดบนผืนทราย', d: 'The guide draws the pyramid layout in the sand, passed down from his ancestors.' } } },
  tower: { dg: { a: 1, b: 0 }, doom: ['🌀', 'หอคอยยังกลับหัวแค่ครึ่ง', 'แรงโน้มถ่วงสลับไปมาทุกนาที', 'เงาในกระจกเริ่มออกมาข้างนอก', 'เงากำลังจะแทนที่พ่อมดตลอดกาล'],
    alt: { twist: 'The sarcastic cat cast the spell that created the villain.',
      npcs: { cat: { d: 'The wizard\'s talking cat; sarcastic. SECRET: jealous of the wizard\'s attention, the cat meddled with the spell that split off his bad feelings, then lost control of it; it hides this.' } },
      clues: { truth: { th: 'บันทึกพ่อมด: ท่านเหมียวแอบแก้คาถาจนเกิดเงา', d: 'The journal shows the cat meddled with the spell that cast out the wizard\'s feelings; the reflection just wants to be accepted.' } },
      end: { slainTruth: ['บทเรียนของพ่อมด', 'The reflection is destroyed; the cat confesses and the wizard learns to face his feelings.'] } },
    spots: { map: { at: 'door', th: 'ประตูขี้บ่นบอกผังหอคอยทั้งหมด', d: 'The grumpy door, if flattered, describes the whole upside-down layout.' } } },
  mushroom: { dg: { b: 0, c: 1, d: 2 }, doom: ['🍄', 'ชาวบ้านละเมออยู่แค่ไม่กี่คน', 'สปอร์ลอยฟุ้งไปทั่วป่า', 'คนหลับเริ่มกลายเป็นเห็ด', 'ทั้งหมู่บ้านหลับใหลไม่ตื่น'],
    alt: { twist: 'The frog-fairy merchant tricked a worried mother into starting the curse.',
      npcs: { mother: { d: 'A mother searching for her son; she picked a mushroom on the frog-fairy\'s advice to cure him and does not know it was sacred.' },
        frog: { d: 'A frog-fairy who answers questions for riddles; knows a waking-bell song hurts the queen. SECRET: he tricked the mother into picking the sacred mushroom to profit from the chaos.' } },
      clues: { truth: { th: 'ภูตจิ๋วเล่า: ภูตกบหลอกแม่มาลีให้เด็ดเห็ดศักดิ์สิทธิ์', d: 'Fairies reveal the queen lost her sacred mushroom child, and that the frog merchant tricked a human mother into picking it.' } },
      boss: { sway: 'bring the mother\'s apology, expose the frog, offer to plant a new sacred mushroom' },
      end: { slainTruth: ['บทเรียนของหมู่บ้าน', 'The queen falls; the frog\'s trick is exposed and the village protects the forest.'] } },
    spots: { map: { at: 'c', th: 'แผนที่ป่าบนใบไม้จากหมู่บ้านภูตจิ๋ว', d: 'The tiny fairies trade a forest map painted on a leaf.' } } },
  dino: { dg: { b: 1, c: 1, d: 2 }, doom: ['🌋', 'ภูเขาไฟยังสงบ', 'ภูเขาไฟเริ่มพ่นควัน', 'ยานต่างดาวกำลังชาร์จพลัง', 'ยานพร้อมขนทีเร็กซ์ขึ้นฟ้า'],
    alt: { twist: 'The wise lizardfolk shaman sold the sacred rex to the aliens.',
      npcs: { scientist: { d: 'Stranded scientist, curious and kind; her radio recorded everything since the aliens landed.' },
        shaman: { d: 'Lizardfolk shaman; knows a volcanic poison for the rex\'s implant. SECRET: he led the aliens to the sacred rex in exchange for power over rival tribes, and now regrets it; he lies.' } },
      clues: { truth: { th: 'บันทึกวิทยุของดร.อีวา: ผู้เฒ่าเกล็ดทองพาเอเลี่ยนไปหาทีเร็กซ์', at: 'scientist', d: 'Dr Eva\'s radio logs show the rex was the tribe\'s sacred guardian and that the shaman led the aliens to it.' } },
      end: { slainTruth: ['ความจริงของผู้เฒ่า', 'The rex falls; the shaman confesses to his tribe and is exiled.'] } },
    spots: { map: { at: 'pilot', th: 'ซีร์-9 ฉายแผนที่เกาะจากยาน', d: 'The alien pilot projects a hologram map of the island.' } } },
  clock: { dg: { a: 1, b: 0 }, doom: ['🕰️', 'เข็มนาฬิกายังเดินปกติ', 'หมอกหนาขึ้นทั่วเมือง', 'นาฬิกาทั้งเมืองเริ่มเดินช้าลง', 'เครื่องหยุดเวลาใกล้เสร็จแล้ว'],
    alt: { twist: 'The kidnapped professor stole Doctor Gear\'s life\'s work long ago.',
      npcs: { inspector: { d: 'Lazy drunk police inspector; ignores the kidnappings because nobody pays him to care.' },
        inventor: { d: 'Kidnapped inventor; if freed, rallies the others and sabotages the tower. SECRET: years ago he stole Doctor Gear\'s designs and sold them to the council; he hides it.' } },
      clues: { truth: { th: 'ทิกกี้จำแบบของพ่อได้: ศาสตราจารย์บอลต์ขโมยผลงานพ่อไปขาย', d: 'Tikki recognises her father\'s design; Professor Bolt stole his inventions and sold them, driving him mad.' },
        key: { th: 'จดหมายขายแบบของศาสตราจารย์บอลต์', at: 'd', d: 'Finding Professor Bolt\'s old sale letters among the factory papers.' } },
      boss: { sway: 'tell him Tikki is alive and waiting, show proof of Bolt\'s theft' },
      end: { mercyKey: ['นาฬิกาเดินอีกครั้ง', 'Doctor Gear hugs Tikki; Bolt\'s theft is exposed and the clock tower strikes a new hour.'], slainTruth: ['หมอกจางลง', 'Doctor Gear is defeated; the heroes expose Professor Bolt\'s theft.'] } },
    spots: { map: { at: 'c', th: 'ผังท่อที่ขีดด้วยชอล์กบนผนังท่อ', d: 'Sewer workers\' chalk maps on the tunnel walls show the whole route to the factory and the tower.' } } },
};
// สุ่มรูปแบบเรื่องตอนเริ่มเกม (เก็บในรอบ: sv = ตัวการแบบไหน, sp = เบาะแสที่ย้ายที่)
export function pickStory(seed, rng = Math.random) {
  const V = VARS[seed]; if (!V) return { sv: 0, sp: {} };
  const sv = V.alt && rng() < 0.5 ? 1 : 0; const sp = {};
  Object.keys(V.spots || {}).forEach(k => { if (!(sv && V.alt?.clues?.[k]) && rng() < 0.5) sp[k] = 1; });
  return { sv, sp };
}
const cache = {};
export function storyOf(r) {
  const seed = r?.seed; const B = STORY[seed]; if (!B) return null;
  const sv = r.sv ? 1 : 0; const sp = r.sp || {}; const key = seed + sv + Object.keys(sp).filter(k => sp[k]).sort().join();
  if (cache[key]) return cache[key];
  const V = VARS[seed] || {}; const A = sv ? V.alt || {} : {};
  const nodes = Object.fromEntries(Object.entries(B.nodes).map(([k, n]) => [k, { ...n, dg: V.dg?.[k] ?? DG0[k] }]));
  const npcs = Object.fromEntries(Object.entries(B.npcs).map(([k, n]) => [k, { ...n, ...(A.npcs?.[k] || {}) }]));
  const clues = Object.fromEntries(Object.entries(B.clues).map(([k, c]) => [k, { ...c, ...(A.clues?.[k] || {}), ...(sp[k] && V.spots?.[k] ? V.spots[k] : {}) }]));
  return (cache[key] = { ...B, nodes, npcs, clues, boss: { ...B.boss, ...(A.boss || {}) }, twist: A.twist || B.twist, end: { ...B.end, ...(A.end || {}) }, doom: V.doom || null, variant: sv });
}
