// นิทานลูกเต๋า — ข้อมูลเกม (อาชีพ มอนสเตอร์ ของ ร่าง GM เรื่องเริ่มต้น)
// กติกาง่าย: d20 + ค่าสถานะ (−1..+3) เทียบความยาก (DC) / AC ของศัตรู

export const STATS = { STR: 'พลัง', DEX: 'ว่องไว', INT: 'ปัญญา', CHA: 'เสน่ห์' };
export const STAT_EN = { STR: 'strength', DEX: 'agility', INT: 'wits/magic', CHA: 'charm' };

// skill: ใช้ได้แล้วติดคูลดาวน์ cd รอบ
export const CLASSES = {
  warrior: { look: 'a tall warrior in full steel plate armor with a red cape and a big two-handed sword', n: 'นักรบ', img: 'warrior', STR: 3, DEX: 1, INT: -1, CHA: 0, hp: 16, ac: 15, atk: 'STR',
    skill: { n: 'ฟันกวาด', d: 'ฟันศัตรูได้ 2 ตัวในทีเดียว', cd: 2 }, blurb: 'ถึกที่สุด ยืนแถวหน้าให้เพื่อน' },
  rogue: { look: 'a slim rogue in a dark green hooded leather outfit with two daggers', n: 'โจร', img: 'rogue', STR: 0, DEX: 3, INT: 1, CHA: 1, hp: 11, ac: 13, atk: 'DEX',
    skill: { n: 'ลอบแทง', d: 'แทงจุดตาย ดาเมจ ×2', cd: 2 }, blurb: 'ว่องไว แอบย่อง ปลดกับดักเก่ง' },
  mage: { look: 'a mage in a long deep-blue robe and pointed hat holding a glowing crystal staff', n: 'นักเวท', img: 'mage', STR: -1, DEX: 1, INT: 3, CHA: 0, hp: 9, ac: 11, atk: 'INT',
    skill: { n: 'ลูกไฟ', d: 'ไฟลุก 2d6 ใส่เป้าหลัก + กระเด็นโดนอีกตัว', cd: 2 }, blurb: 'ตัวบาง แต่เวทแรงที่สุด' },
  cleric: { look: 'a cleric in white and gold robes with a mace and a glowing holy amulet', n: 'นักบวช', img: 'cleric', STR: 1, DEX: 0, INT: 1, CHA: 2, hp: 12, ac: 13, atk: 'STR',
    skill: { n: 'แสงรักษา', d: 'ฟื้น HP เพื่อนที่เจ็บที่สุด 1d8+3 (ปลุกคนสลบได้)', cd: 2 }, blurb: 'คอยรักษา พูดเก่ง' },
};
export const CLASS_IDS = Object.keys(CLASSES);

// ---------- สร้างตัวละครเอง ----------
// สเตต: ย้ายแต้มของอาชีพได้ (ผลรวมเท่าเดิม) ช่วง −1..+3 • เผ่าบวก +1 แต่สุดท้ายไม่เกิน +3 → การต่อสู้ไม่แรงเกินอาชีพเดิม
export const STAT_MIN = -1, STAT_MAX = 3;
// เผ่า: +1 สเตต + ความสามารถเล็ก ๆ (โค้ดคุมใน engine)
export const RACES = {
  human: { n: 'มนุษย์', e: '🧑', st: 'low', d: '+1 สเตตที่ต่ำสุด • ดวงฮีโร่: ทอยได้ 1 ครั้งแรกของแต่ละฉาก ได้ทอยใหม่', look: 'human' },
  elf: { n: 'เอลฟ์', e: '🧝', st: 'INT', d: '+1 ปัญญา • ประสาทไว: ทอยทดสอบ (ไม่ใช่โจมตี) +1', look: 'elf with long pointed ears' },
  dwarf: { n: 'คนแคระ', e: '🧔', st: 'STR', d: '+1 พลัง • ถึกทน: HP +3', look: 'short stocky dwarf with a thick braided beard' },
  yaksha: { n: 'ลูกครึ่งยักษ์', e: '👹', st: 'STR', d: '+1 พลัง • แรงยักษ์: โจมตีโดน ดาเมจ +1', look: 'huge half-giant (yaksha) with greenish skin and small tusks' },
  kinnari: { n: 'กินรี/กินนร', e: '🪽', st: 'DEX', d: '+1 ว่องไว • ปีกหลบ: เกราะ +1', look: 'kinnari, half-bird person with feathered wings and bird legs' },
  naga: { n: 'ลูกครึ่งนาค', e: '🐍', st: 'CHA', d: '+1 เสน่ห์ • เกล็ดนาค: พักระหว่างฉากฟื้นเยอะขึ้น (50%)', look: 'half-naga with shimmering serpent scales on the cheeks and arms' },
};
export const RACE_IDS = Object.keys(RACES);
// ภูมิหลัง: ทอยทดสอบเรื่องที่ตรงความถนัด +2 (AI ผู้ช่วยตัดสินว่าตรงไหม; ปุ่มลัด q ตรง = ได้เลย) + ของเริ่มต้น 1 ชิ้น
export const BG_BONUS = 2;
export const BACKGROUNDS = {
  soldier: { n: 'อดีตทหารหลวง', e: '🎖️', good: 'สั่งการ วางแผนรบ ข่มขู่ อดทน', en: 'tactics, commanding, intimidation, enduring hardship', item: 'potion', q: [] },
  thief: { n: 'หัวขโมยเมืองท่า', e: '🗝️', good: 'สะเดาะกุญแจ ปลดกับดัก ล้วงกระเป๋า ซ่อนตัว', en: 'locks, traps, pickpocketing, hiding, sneaking', item: 'bomb', q: ['explore'] },
  novice: { n: 'ศิษย์สำนักอาคม', e: '📜', good: 'ตำนาน ภูตผี คำสาป อักขระโบราณ', en: 'lore, legends, spirits and ghosts, curses, ancient runes and magic', item: 'charm', q: [] },
  merchant: { n: 'ลูกพ่อค้าใหญ่', e: '💰', good: 'ต่อรอง โน้มน้าว ประเมินของ พูดหลายภาษา', en: 'bargaining, persuasion, appraising items, languages, reading people', item: 'potion', q: ['talk'] },
  hunter: { n: 'พรานป่า', e: '🏹', good: 'แกะรอย สัตว์ ธรรมชาติ เอาตัวรอด', en: 'tracking, animals, nature, survival, spotting danger', item: 'bomb', q: ['explore'] },
  sailor: { n: 'กะลาสีเรือ', e: '⚓', good: 'ปีนป่าย ว่ายน้ำ ผูกเชือก อ่านลมฟ้า', en: 'climbing, swimming, ropes and knots, boats, reading the weather', item: 'potion', q: [] },
};
export const BG_IDS = Object.keys(BACKGROUNDS);
export const BUILD_TXT = 90; // ความยาวข้อความรูปลักษณ์/นิสัย

// ของในกระเป๋า (AI แจกได้แค่จากรายการนี้)
export const ITEMS = {
  potion: { n: 'ยาฟื้นพลัง', e: '🧪', d: 'ฟื้น HP 2d4+2 (ใช้กับเพื่อนที่สลบได้)' },
  bomb: { n: 'ระเบิดเพลิง', e: '💣', d: 'ปาโดนแน่นอน 2d6 ใส่ศัตรู 1 ตัว' },
  charm: { n: 'ตะกรุดกันภัย', e: '📿', d: 'AC +2 ถาวร (ใช้แล้วติดตัว)' },
};

// มอนสเตอร์: hp, ac, atk (โบนัสโจมตี), dmg [จำนวนลูก, หน้า, บวก]
export const MONSTERS = {
  wolf: { n: 'หมาป่าเงา', hp: 7, ac: 11, atk: 3, dmg: [1, 6, 0], d: 'shadow wolf, fast, hunts in packs' },
  wisp: { n: 'ผีโขมด', hp: 5, ac: 13, atk: 4, dmg: [1, 4, 1], d: 'floating green ghost-fire orb with a faint face, luring travellers' },
  bandit: { n: 'โจรป่า', hp: 8, ac: 12, atk: 3, dmg: [1, 6, 1], d: 'jungle bandit with a machete' },
  bat: { n: 'ค้างคาวยักษ์', hp: 5, ac: 12, atk: 3, dmg: [1, 4, 0], d: 'giant cave bat' },
  golem: { n: 'หุ่นดินเหนียว', hp: 12, ac: 10, atk: 2, dmg: [1, 8, 0], d: 'slow clay guardian statue' },
  cobra: { n: 'งูเห่ายักษ์', hp: 6, ac: 12, atk: 4, dmg: [1, 4, 2], d: 'giant venomous cobra' },
  krasue: { n: 'ผีกระสือ', hp: 10, ac: 12, atk: 4, dmg: [1, 6, 1], d: 'floating ghost head with glowing entrails (Thai folklore)' },
  skeleton: { n: 'ทหารโครงกระดูก', hp: 9, ac: 13, atk: 3, dmg: [1, 6, 0], d: 'ancient skeleton soldier with a rusty spear' },
  pirate: { n: 'โจรสลัดผี', hp: 9, ac: 12, atk: 3, dmg: [1, 6, 1], d: 'drowned ghost pirate' },
  crab: { n: 'ปูยักษ์', hp: 11, ac: 14, atk: 2, dmg: [1, 8, 0], d: 'giant armored crab' },
  mole: { n: 'ตุ่นหินยักษ์', hp: 10, ac: 12, atk: 3, dmg: [1, 6, 0], d: 'giant rock-eating mole' },
  windsprite: { n: 'ภูตลมหัวขโมย', hp: 7, ac: 13, atk: 4, dmg: [1, 6, 0], d: 'mischievous wind spirit thief' },
  fishman: { n: 'มนุษย์ปลาถือตรีศูล', hp: 9, ac: 13, atk: 3, dmg: [1, 6, 1], d: 'scaly fish-man warrior with a trident' },
  lantern: { n: 'ผีโคมลอย', hp: 6, ac: 13, atk: 4, dmg: [1, 6, 0], d: 'haunted red paper lantern ghost with one big eye and a long tongue' },
  puppet: { n: 'หุ่นกระบอกผีสิง', hp: 8, ac: 12, atk: 3, dmg: [1, 6, 1], d: 'creepy Thai rod puppet: small wooden doll on a stick with a cracked white painted face, golden costume and pointed crown, moving on its own with glowing eyes' },
  // บอส
  b_tree: { n: 'รุกขเทวดาคลั่ง', hp: 40, ac: 14, atk: 5, dmg: [2, 6, 0], boss: true, d: 'maddened ancient tree guardian spirit' },
  b_witch: { n: 'แม่มดทะเลคลั่ง', hp: 36, ac: 13, atk: 5, dmg: [2, 6, 0], boss: true, d: 'sea-witch who commands storms and drowned sailors' },
  b_worm: { n: 'หนอนหินยักษ์', hp: 45, ac: 13, atk: 4, dmg: [2, 6, 1], boss: true, d: 'colossal rock worm from the deep' },
  b_naga: { n: 'พญานาคราชใต้สมุทร', hp: 42, ac: 14, atk: 5, dmg: [2, 6, 0], boss: true, d: 'colossal multi-headed ancient sea naga king guarding a sunken city' },
  b_ringmaster: { n: 'นายโรงผีแห่งงานวัด', hp: 36, ac: 13, atk: 5, dmg: [2, 6, 1], boss: true, d: 'sinister ghost ringmaster who traps visitors in an endless haunted temple fair' },
  b_sky: { n: 'ราชันย์โจรเมฆา', hp: 38, ac: 14, atk: 5, dmg: [2, 6, 0], boss: true, d: 'sky pirate king riding a storm cloud' },
};

// ร่าง GM: สไตล์การเล่า (ส่งให้ AI เป็นภาษาอังกฤษ)
export const PERSONAS = {
  fun: { n: 'คุณตานักเล่านิทาน', img: 'gm_fun', th: 'ตาแก่ใจดีขี้เล่น เล่าแบบนิทานก่อนนอน มุกเยอะ NPC ฮา ๆ แต่พออันตรายก็เอาจริง • เหมาะกับเล่นชิว ๆ ครั้งแรก', s: 'a playful, witty grandpa storyteller who loves funny NPCs and light jokes, but keeps danger real' },
  dark: { n: 'ผู้คุมเกมสายดาร์ก', img: 'gm_dark', th: 'เล่าแบบโลกโหดดาร์กแฟนตาซี บรรยากาศตึงเครียด ทุกการตัดสินใจมีราคาที่ต้องจ่าย ไม่ค่อยมีมุก • เหมาะกับสายจริงจัง', s: 'a grim dark-fantasy GM; the world is harsh, choices have consequences, tense atmospheric descriptions' },
  horror: { n: 'ผู้เล่าเรื่องสยอง', img: 'gm_horror', th: 'ค่อย ๆ ปั่นให้กลัว ด้วยเสียงแปลก ๆ กลิ่นประหลาด เงาที่เห็นไม่ชัด ไม่ค่อยโชว์ผีตรง ๆ • เปิดไฟเล่นด้วยก็ดี', s: 'a horror GM who builds dread slowly with sounds, smells and things half-seen' },
  auntie: { n: 'ป้าแม่ค้าปากจัด', img: 'gm_auntie', th: 'ป้าปากไวเล่าเหมือนเม้าท์มอยหน้าแผง แซวผู้เล่นทุกตา เปรียบเทียบทุกอย่างเป็นของกิน • ฮาที่สุด', s: 'a loud, sassy Thai market auntie who narrates like gossip, teases the players lovingly, uses market slang and food metaphors, very funny' },
  fox: { n: 'นางพญาจิ้งจอกเก้าหาง', img: 'gm_fox', th: 'เจ้าเล่ห์ ชอบปริศนา NPC สองหน้า และเรื่องหักมุม พูดจาเป็นกลอนนิด ๆ ชอบยั่วให้เลือกทางยาก • เหมาะกับสายคิด', s: 'a sly elegant fox-spirit queen who loves riddles, tricky NPCs, moral dilemmas and plot twists; speaks poetically and teases' },
  epic: { n: 'กวีผจญภัย', img: 'gm_epic', th: 'เล่าแบบหนังฮีโร่ ฉากใหญ่ อลังการ ทุกคนได้มีโมเมนต์เท่ ๆ มีสุนทรพจน์ก่อนสู้บอส • มันส์ เร้าใจ', s: 'an epic heroic bard GM; big set pieces, dramatic cinematic moments, heroic speeches' },
};

// เรื่องเริ่มต้น: pool = มอนสเตอร์ที่ GM เรียกได้ในฉาก 1–2, boss = บอสฉาก 3
export const SEEDS = {
  temple: { n: 'วัดร้างกลางป่าหิมพานต์', img: 's_temple', th: 'วัดเก่ากลางป่าในตำนาน ชาวบ้านลือว่ารุกขเทวดาผู้เฝ้าป่าคลุ้มคลั่ง ใครเข้าป่าไม่ได้กลับออกมา • ภารกิจ: ฝ่าเข้าไปถึงศาลชั้นใน หาสาเหตุ แล้วถอนคำสาป • เจอ: หมาป่าเงา ผีโขมด ผีกระสือ งูยักษ์ • บอส: รุกขเทวดาคลั่ง', pool: ['wolf', 'wisp', 'cobra', 'krasue', 'golem', 'bandit'], boss: 'b_tree', look: 'ruined ancient Thai temple and stupas deep in a misty enchanted Himmapan jungle, giant banyan roots, dusk or night', tone: 'mystical, eerie Thai folklore; misty sacred forest under a curse, reverent and quietly dreadful, almost no jokes',
    s: 'An abandoned temple deep in a mythical Thai-style forest (Himmapan). Villagers say the guardian tree spirit went mad and the forest attacks travellers. Goal: reach the inner shrine, find out why, and end the curse.' },
  sky: { n: 'ตลาดน้ำเมืองลอยฟ้า', img: 's_sky', th: 'เมืองตลาดน้ำบนเกาะลอยฟ้า คริสตัลที่ทำให้เกาะลอยอยู่ถูกขโมยไปกลางงานลอยโคม เกาะเริ่มจมลงทีละเกาะ • ภารกิจ: ไล่ล่าหัวขโมยข้ามเรือข้ามเกาะ ชิงคริสตัลคืน • เจอ: ภูตลมหัวขโมย โจรป่า ค้างคาวยักษ์ • บอส: ราชันย์โจรเมฆา', pool: ['windsprite', 'bandit', 'bat', 'wisp'], boss: 'b_sky', look: 'floating market islands above a sea of clouds, wooden Thai-style boats and stalls, rope bridges, paper lanterns in the sky', tone: 'bright swashbuckling heist adventure; fast chases across boats and floating islands, colourful market characters, light humour welcome',
    s: 'A floating-market city in the sky. During the lantern festival the crystal that keeps the islands afloat was stolen; islands are slowly sinking. The party is hired to chase the thieves across boats and islands.' },
  mine: { n: 'เหมืองคนแคระที่เงียบเกินไป', img: 's_mine', th: 'เมืองเหมืองของคนแคระเงียบผิดปกติ เครื่องมือตกเกลื่อน คนหายหมด และมีเสียงอะไรขุดอยู่ใต้ดินลึก • ภารกิจ: ตามหาคนงานที่หายไป แล้วหยุดสิ่งที่อยู่ข้างล่าง • เจอ: ตุ่นหินยักษ์ ทหารโครงกระดูก หุ่นดินเหนียว • บอส: หนอนหินยักษ์', pool: ['bat', 'mole', 'skeleton', 'golem', 'cobra'], boss: 'b_worm', look: 'dwarven mining town and dark mine tunnels with cart rails, wooden beams, torchlight, glowing crystals', tone: 'tense, claustrophobic mystery; echoes in the dark, clues about the missing miners, slowly growing dread, only rare dry humour',
    s: 'A dwarf mining town has gone silent. The party arrives with supplies and finds the tunnels empty, tools dropped, and something huge digging below.' },
  ship: { n: 'เรือสินค้ากลางพายุ', img: 's_ship', th: 'เรือสินค้าติดพายุเวทมนตร์กลางทะเล ทุกคืนมีลูกเรือที่จมน้ำตายปีนขึ้นมาบนดาดฟ้า และหนึ่งในผู้โดยสารคือแม่มดทะเลปลอมตัว • ภารกิจ: เอาตัวรอดและหาตัวแม่มดก่อนเรือจม • เจอ: โจรสลัดผี ปูยักษ์ • บอส: แม่มดทะเลคลั่ง', pool: ['pirate', 'crab', 'skeleton', 'wisp'], boss: 'b_witch', look: 'old wooden merchant sailing ship caught in a magical storm at sea, lightning, rain, swinging oil lamps', tone: 'stormy suspense whodunit; paranoia, suspicious passengers, red herrings, crashing waves and drowned sailors; no slapstick',
    s: 'A merchant ship caught in a magical storm. One passenger is secretly a sea-witch; each night drowned sailors climb aboard. Survive and find the witch before the ship sinks.' },

  sunken: { n: 'เมืองโบราณใต้สมุทร', img: 's_sunken', th: 'ได้ไข่มุกวิเศษที่ทำให้หายใจใต้น้ำได้ ลงไปสำรวจเมืองโบราณที่จมอยู่ก้นทะเล พญานาคขโมยเงาจันทร์ไปจนน้ำขึ้นน้ำลงผิดเพี้ยน • ภารกิจ: ชิงเงาจันทร์คืน • เจอ: มนุษย์ปลา ปูยักษ์ ผีโขมด • บอส: พญานาคราชใต้สมุทร', pool: ['fishman', 'crab', 'wisp', 'pirate'], boss: 'b_naga', look: 'ancient Thai-style golden city sunk at the bottom of the sea, coral, seaweed, light shafts from above, bubbles', tone: 'wondrous, mythic and epic; awe at ancient sunken ruins and Thai legends, grand cinematic moments, heroic speeches before the boss',
    s: 'A magic pearl lets the party breathe underwater to explore a sunken ancient city. The sea-folk say the naga king guarding the city has stolen the moon reflection, and the tides have gone wrong. Recover it.' },
  fair: { n: 'งานวัดผีสิงตอนตีสาม', img: 's_fair', th: 'ตื่นมาตอนตีสามกลางงานวัดที่ควรปิดไปแล้ว ชิงช้าสวรรค์หมุนเอง ร้านขายของแลกด้วย “ความทรงจำ” เดินออกทางไหนก็วนกลับมาที่เดิม • ภารกิจ: หานายโรงผีแล้วทำลายวงวนก่อนฟ้าสาง • เจอ: ผีโคมลอย หุ่นกระบอกผีสิง ผีกระสือ • บอส: นายโรงผีแห่งงานวัด', pool: ['lantern', 'puppet', 'krasue', 'skeleton', 'wisp'], boss: 'b_ringmaster', look: 'haunted Thai temple fair at 3 a.m., strings of coloured bulbs, empty stalls, ferris wheel, eerie mist', tone: 'creepy uncanny horror; builds dread slowly with sounds, smells and things half-seen in the haunted fair, absolutely no jokes',
    s: 'The party wakes at 3 a.m. inside a village temple fair that should be closed. Rides spin by themselves, stalls sell strange things for "a memory", and the exits loop back. Find the ghost ringmaster and break the loop before sunrise.' },
};

// จุดหักมุมสุ่มต่อเกม — ให้ GM สอดแทรก ทำให้แต่ละรอบไม่ซ้ำ
export const TWISTS = [
  'One friendly NPC the party meets early is secretly helping the villain.',
  'A talking animal companion wants to join the party and has a hidden secret.',
  'The villain was once a hero who had a tragic reason; mercy might be possible in the story (but the boss must still be defeated by dice).',
  'A rival adventuring party is racing to the same goal.',
  'Strange weather (eclipse, red moon or sudden fog) grows stronger each scene.',
  'A cursed item keeps appearing in the bag of one character and whispers advice.',
  'A lost child or spirit needs to be escorted to safety along the way.',
  'The map the party was given is wrong on purpose; someone wanted them lost.',
];
export const SCENES = 3;              // ฉาก 1–2 ทั่วไป, ฉาก 3 บอส
export const ACT_MS = 90000;          // เวลาเลือกแอ็กชันต่อรอบ
export const CREATE_MS = 240000;      // เวลาสร้างตัวละคร (หัวห้องกดเริ่มเลยได้)
export const MIN = 1, MAX = 6;

export const QUICK = [
  { k: 'attack', e: '⚔️', n: 'โจมตี' },
  { k: 'skill', e: '✨', n: 'สกิล' },
  { k: 'defend', e: '🛡️', n: 'ป้องกัน' },
  { k: 'item', e: '🎒', n: 'ใช้ของ' },
  { k: 'explore', e: '🔍', n: 'สำรวจ' },
  { k: 'talk', e: '💬', n: 'คุย' },
];
export const art = img => `/rpg/${img}.webp`;
