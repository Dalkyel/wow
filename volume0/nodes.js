// Volume 0 — not a book. Holds the in-game lore graph: NPCs and locations Orken
// actually encounters while playing, logged via the log-quest skill. Permanently
// excluded from the reading-order axis (TimelineCore.readingPositions treats a falsy
// `volume`, and 0 is falsy, as "no reading-order position") while fully participating
// in the chronology axis via era/chronOrder like everything else.
const nodesVolume0 = [
    {
        id: "cat-questlore", label: "ENCOUNTERED IN-GAME", group: "CAT", type: "Category",
        desc: "NPCs and locations Orken has actually met or visited while playing, as opposed to what he's read about.",
        star: ""
    },
    {
        id: "valley-of-trials", label: "Valley of Trials", group: "LOCATION", type: "Starting Zone — Durotar",
        era: "the-present-day", chronOrder: 0,
        desc: "The Valley of Trials is the starting area for young orcs and trolls in Durotar, where new recruits are tested and guided by figures like Kaltunk and Gornek before venturing further into the world. The Den, a building to the west, is where Gornek hands out early assignments.",
        star: ""
    },
    {
        id: "kaltunk", label: "Kaltunk", group: "NPC", type: "Orc — Recruiter, Valley of Trials",
        era: "the-present-day", chronOrder: 0,
        desc: "Kaltunk is an orc found in the Valley of Trials, Durotar, where he greets new recruits and directs them west to the Den, where Gornek waits to give their first assignment.",
        star: ""
    },
    {
        id: "gornek", label: "Gornek", group: "NPC", type: "Orc — Quartermaster, Valley of Trials",
        era: "the-present-day", chronOrder: 0,
        desc: "Gornek is an orc stationed at the Den in the Valley of Trials, Durotar, who takes over guiding new recruits once Kaltunk has sent them his way — and sets the valley's hunters loose on its mottled boars to prove themselves.",
        star: ""
    },
    {
        id: "jenshan", label: "Jen'shan", group: "NPC", type: "Jungle Troll — Hunter Trainer, Valley of Trials",
        era: "the-present-day", chronOrder: 0,
        desc: "Jen'shan is a jungle troll hunter trainer stationed in the Valley of Trials, Durotar, who takes on young hunters once Gornek has pointed them her way.",
        star: ""
    },
    {
        id: "ukor", label: "Ukor", group: "NPC", type: "Orc Peon — Valley of Trials",
        era: "the-present-day", chronOrder: 0,
        desc: "Ukor is an orc peon who carried a bundle of food from Razor Hill to the Valley of Trials, only to find the recruits there didn't need it — too afraid of the beasts along the road to haul it back himself, he asks passing adventurers to return it to Innkeeper Grosk instead.",
        star: ""
    },
    {
        id: "razor-hill", label: "Razor Hill", group: "LOCATION", type: "Orcish Settlement — Durotar",
        era: "the-present-day", chronOrder: 0,
        desc: "Razor Hill is an orcish settlement built on a crossroads in central Durotar, connecting Orgrimmar to the south and the Northern Barrens to the west. Innkeeper Grosk runs its inn.",
        star: ""
    },
    {
        id: "innkeeper-grosk", label: "Innkeeper Grosk", group: "NPC", type: "Orc — Innkeeper, Razor Hill",
        era: "the-present-day", chronOrder: 0,
        desc: "Innkeeper Grosk is an orc who runs the inn at Razor Hill in Durotar, offering travelers food, drink, and a place to rest.",
        star: ""
    },
    {
        id: "galgar", label: "Galgar", group: "NPC", type: "Orc — Cook, Valley of Trials",
        era: "the-present-day", chronOrder: 0,
        desc: "Galgar is an orc cook stationed in the Valley of Trials, Durotar, who hands young recruits an easy first task — gathering cactus apples for his signature cactus apple surprise — in exchange for a taste of the treat.",
        star: ""
    },
    {
        id: "foreman-thazzril", label: "Foreman Thazz'ril", group: "NPC", type: "Orc — Lumber Foreman, Valley of Trials",
        era: "the-present-day", chronOrder: 0,
        desc: "Foreman Thazz'ril is an orc overseeing lumber-gathering in the Valley of Trials, Durotar, who hands his blackjack to passing recruits to keep the peons under him from napping on the job.",
        star: ""
    },
    {
        id: "kzan-thornslash", label: "Kzan Thornslash", group: "NPC", type: "Weaponsmith, Valley of Trials",
        era: "the-present-day", chronOrder: 0,
        desc: "Kzan Thornslash is a weaponsmith stationed at the Den in the Valley of Trials, Durotar, who repairs training weapons recruits recover from failed trainees so the next wave of recruits can use them.",
        star: ""
    },
    {
        id: "zureetha-fargaze", label: "Zureetha Fargaze", group: "NPC", type: "Watcher, Valley of Trials",
        era: "the-present-day", chronOrder: 0,
        desc: "Zureetha Fargaze is stationed outside the Den in the Valley of Trials, Durotar, watching for trouble from the Burning Blade.",
        star: ""
    },
    {
        id: "burning-blade", label: "Burning Blade", group: "FACTION", type: "Demon-Worshipping Cult",
        era: "the-present-day", chronOrder: 0,
        desc: "The Burning Blade is a demon-worshipping cult. One of its members has camped in a cave near the Valley of Trials, Durotar, and his vile familiars have been spilling out of it to cause havoc.",
        star: ""
    },
    {
        id: "hanazua", label: "Hana'zua", group: "NPC", type: "Troll Hunter — dying, Valley of Trials",
        era: "the-present-day", chronOrder: 0,
        desc: "Hana'zua is a troll hunter found lying mortally wounded beneath a tree in the Valley of Trials, Durotar, after a vicious scorpid he calls Sarkoth tore into his chest with its stinger on the plateau to the south. He asks passing adventurers to finish the scorpid off and bring back its claw as proof.",
        star: ""
    },
    {
        id: "sarkoth", label: "Sarkoth", group: "CREATURE", type: "Scorpid — Plateau south of Valley of Trials",
        era: "the-present-day", chronOrder: 0,
        desc: "Sarkoth is a particularly vicious scorpid that mortally wounded the troll hunter Hana'zua on the plateau south of the Valley of Trials, Durotar, before Orken hunted it down and brought its claw back as proof.",
        star: ""
    },
    {
        id: "yarrog-baneshadow", label: "Yarrog Baneshadow", group: "NPC", type: "Orc — Burning Blade Cultist, Burning Blade Coven",
        era: "the-present-day", chronOrder: 0,
        desc: "Yarrog Baneshadow is the orc cultist camped in the Burning Blade Coven cave near the Valley of Trials, Durotar, whose vile familiars had been spilling out to cause havoc before Orken cleared them and hunted him down, taking his medallion as proof of the cult's rooting-out.",
        star: ""
    },
    {
        id: "durotar", label: "Durotar", group: "LOCATION", type: "Region — Kalimdor",
        era: "the-present-day", chronOrder: 0,
        desc: "Durotar is the dry, rocky homeland of the orcs on the eastern coast of Kalimdor, named for Durotan. Orken has traveled its roads and settlements while completing assignments for the Horde.",
        star: ""
    },
    {
        id: "garthok", label: "Gar'Thok", group: "NPC", type: "Orc — Commander of Razor Hill",
        era: "the-present-day", chronOrder: 0,
        desc: "Gar'Thok commands Razor Hill in Durotar. Concerned with threats to the settlement, he directs recovery of gnomish tools from Proudmoore's wrecked fleet so the Horde can learn from its enemies' machinery.",
        star: ""
    },
    {
        id: "xarti", label: "Xar'Ti", group: "NPC", type: "Jungle Troll — Raptor Trainer",
        era: "the-present-day", chronOrder: 0,
        desc: "Xar'Ti is a raptor trainer in Sen'jin Village. She raises raptors as companions and hopes to preserve the Bloodtalon Matriarch's bloodline by raising her eggs after the adult became too dangerous to capture.",
        star: ""
    },
    {
        id: "senjin-village", label: "Sen'jin Village", group: "LOCATION", type: "Darkspear Settlement — Durotar",
        era: "the-present-day", chronOrder: 0,
        desc: "Sen'jin Village is a coastal Darkspear troll settlement in southern Durotar, named for Sen'jin. Orken has visited its inhabitants while carrying warnings, delivering supplies, and learning wilderness skills.",
        star: ""
    },
    {
        id: "bloodtalon-matriarch", label: "Bloodtalon Matriarch", group: "CREATURE", type: "Raptor — Echo Isles",
        era: "the-present-day", chronOrder: 0,
        desc: "The Bloodtalon Matriarch is a raptor on the Echo Isles whose attacks killed villagers. After Xar'Ti's attempts to capture her failed, Orken defeated her and returned her eggs to the trainer to be raised as companions.",
        star: ""
    },
    {
        id: "korghan", label: "Kor'ghan", group: "NPC", type: "Jungle Troll — Orgrimmar",
        era: "the-present-day", chronOrder: 0,
        desc: "Kor'ghan is a jungle troll in Orgrimmar who prepares a Venomtail Antidote from poison sacs for Rhinag. He urges hunters to study their prey's behavior and treats getting help to the poisoned hunter as the immediate priority.",
        star: ""
    },
    {
        id: "orgrimmar", label: "Orgrimmar", group: "LOCATION", type: "Horde Capital — Northern Durotar",
        era: "the-present-day", chronOrder: 0,
        desc: "Orgrimmar is the orcish capital founded by Thrall in northern Durotar and named for Orgrim Doomhammer. Its valleys and caverns house the Warchief's seat and the people of the new Horde.",
        star: ""
    },
    {
        id: "master-vornal", label: "Master Vornal", group: "NPC", type: "Elder — Sen'jin Village",
        era: "the-present-day", chronOrder: 0,
        desc: "Master Vornal lives in Sen'jin Village. Concerned that sacred loa idols were abandoned during the Darkspear flight from the Echo Isles, he asks Orken to recover them so the tribe can resume its observances.",
        star: ""
    },
    {
        id: "master-gadrin", label: "Master Gadrin", group: "NPC", type: "Witch Doctor — Sen'jin Village",
        era: "the-present-day", chronOrder: 0,
        desc: "Master Gadrin is a Darkspear witch doctor in Sen'jin Village. He receives the recovered loa idols and emphasizes his tribe's reverence for the spirits and the importance of renewing their rituals.",
        star: ""
    },
    {
        id: "echo-isles", label: "Echo Isles", group: "LOCATION", type: "Islands — Southeastern Durotar",
        era: "the-present-day", chronOrder: 0,
        desc: "The Echo Isles lie off Durotar's southeastern coast. The Darkspear fled the islands now occupied by Zalazane and his followers; their abandoned sacred idols remain scattered across the largest isle.",
        star: ""
    },
    {
        id: "rhinag", label: "Rhinag", group: "NPC", type: "Jungle Troll — Durotar",
        era: "the-present-day", chronOrder: 0,
        desc: "Rhinag is a jungle troll in northwestern Durotar who was poisoned by a venomtail scorpid. Orken brought him Kor'ghan's antidote in time; grateful for his life, he expects to return to the training rituals required of him.",
        star: ""
    },
    {
        id: "rezlak", label: "Rezlak", group: "NPC", type: "Goblin — Durotar",
        era: "the-present-day", chronOrder: 0,
        desc: "Rezlak is a goblin working near Orgrimmar, sent by Gazlowe to help the orcs in Durotar. Caravan theft has interrupted his work, and he asks Orken to recover the supplies he needs.",
        star: ""
    },
    {
        id: "razorwind-canyon", label: "Razorwind Canyon", group: "LOCATION", type: "Harpies’ Nesting Grounds — Durotar",
        era: "the-present-day", chronOrder: 0,
        desc: "Razorwind Canyon is a nesting ground for Dustwind harpies in Durotar. Stolen caravan supplies are scattered there, and Orken entered the canyon to recover five sacks for Rezlak.",
        star: ""
    },
    {
        id: "kamari", label: "Kamari", group: "NPC", type: "Orc — Leatherworker, Orgrimmar",
        era: "the-present-day", chronOrder: 0,
        desc: "Kamari is an orc leatherworker in Orgrimmar who supplies hides for the city's expanding buildings. She accepts thick lizard hides and lighter cured hides, reminding Orken that his work contributes to the city's growth.",
        star: ""
    },
    {
        id: "thunder-ridge", label: "Thunder Ridge", group: "LOCATION", type: "Gorge — Northwestern Durotar",
        era: "the-present-day", chronOrder: 0,
        desc: "Thunder Ridge is a gorge in northwestern Durotar inhabited by thunder lizards. Orken gathered rough lizard hides there for Kamari's building supplies.",
        star: ""
    },
    {
        id: "razormane-grounds", label: "Razormane Grounds", group: "LOCATION", type: "Quilboar Camps — Durotar",
        era: "the-present-day", chronOrder: 0,
        desc: "The Razormane Grounds are bramble-covered quilboar encampments in central Durotar, west of Razor Hill. Orken has gathered prickly pears there and fought Razormane forces in the surrounding western camps for Gar'Thok.",
        star: ""
    },
    {
        id: "zalazane", label: "Zalazane", group: "NPC", type: "Troll Witch Doctor — Echo Isles",
        era: "the-present-day", chronOrder: 0,
        desc: "Zalazane is the witch doctor on the Echo Isles whom Gadrin identifies as enslaving former Darkspear trolls through hexes. Orken defeated him and brought his head to Gadrin, who accepted it as proof that the threat to his tribe was ended.",
        star: ""
    },
    {
        id: "thotar", label: "Thotar", group: "NPC", type: "Orc — Hunter Trainer, Razor Hill",
        era: "the-present-day", chronOrder: 0,
        desc: "Thotar is an orc hunter trainer in Razor Hill. Jen'shan sends Orken to him to begin learning how to handle and train a beast companion, and Thotar confirms that he is ready to start.",
        star: ""
    },
    {
        id: "ormak-grimshot", label: "Ormak Grimshot", group: "NPC", type: "Orc — Hunter Trainer, Orgrimmar",
        era: "the-present-day", chronOrder: 0,
        desc: "Ormak Grimshot is an orc hunter trainer in Orgrimmar's Valley of Honor. He teaches Orken Beast Training, Feed Pet, and Revive Pet after Thotar refers him for further instruction in caring for and guiding a companion.",
        star: ""
    },
    {
        id: "misha-torkren", label: "Misha Tor'kren", group: "NPC", type: "Orc — Durotar Farmstead",
        era: "the-present-day", chronOrder: 0,
        desc: "Misha Tor'kren is an orc at a farmstead northwest of Razor Hill whose son Kron disappeared while hunting crocolisks. Receiving his recovered amulet ends her uncertainty and lets her begin mourning him.",
        star: ""
    },
    {
        id: "southfury-river", label: "Southfury River", group: "LOCATION", type: "River — Western Durotar",
        era: "the-present-day", chronOrder: 0,
        desc: "The Southfury River forms Durotar's western boundary with the Barrens. Its banks are home to crocolisks; Orken searched them for evidence of Kron's fate and recovered his amulet.",
        star: ""
    },
    {
        id: "drygulch-ravine", label: "Drygulch Ravine", group: "LOCATION", type: "Harpies’ Nesting Grounds — Durotar",
        era: "the-present-day", chronOrder: 0,
        desc: "Drygulch Ravine is a Dustwind harpy nesting ground in Durotar reached through eastern Razorwind Canyon. Orken fought Dustwind Savages and Storm Witches there to help protect Rezlak's caravan routes.",
        star: ""
    },
    {
        id: "orgnil-soulscar", label: "Orgnil Soulscar", group: "NPC", type: "Orc — Razor Hill",
        era: "the-present-day", chronOrder: 0,
        desc: "Orgnil Soulscar is an orc in Razor Hill who investigates threats to Durotar. When reports from Heglan Shadeeye cease, he sends Orken to find the missing scout, hoping her messages were only delayed.",
        star: ""
    },
    {
        id: "heglan-shadeeye", label: "Heglan Shadeeye", group: "NPC", type: "Shattered Hand Scout — Durotar",
        era: "the-present-day", chronOrder: 0,
        desc: "Heglan Shadeeye was a Shattered Hand scout observing Tiragarde Keep from a distance. After her reports stopped, Orken found her dead in a wrecked hut north of the keep; the attacker is not yet identified.",
        star: ""
    },
    {
        id: "aggor-the-young", label: "Aggor the Young", group: "CREATURE", type: "Sea Giant — Durotar Coast",
        era: "the-present-day", chronOrder: 0,
        desc: "Aggor the Young is a sea giant encountered along Durotar's north coast after following the naga south. Orken killed him and brought his belt to Orgnil Soulscar as proof; whether the naga intentionally brought him is unknown.",
        star: ""
    },
    {
        id: "halikor", label: "Halikor", group: "CREATURE", type: "Thunder Lizard — Thunder Ridge",
        era: "the-present-day", chronOrder: 0,
        desc: "Halikor is a mighty lizard in Thunder Ridge. Orken defeated him and took his enormous hoof to Kamari in Orgrimmar, where she recognized it as an impressive hunting trophy.",
        star: ""
    },
    {
        id: "fizzle-darkstorm", label: "Fizzle Darkstorm", group: "NPC", type: "Goblin — Burning Blade Warlock",
        era: "the-present-day", chronOrder: 0,
        desc: "Fizzle Darkstorm is a Burning Blade goblin warlock who camped with cultists in Thunder Ridge. Orken defeated him and delivered his claw to Orgnil Soulscar as proof.",
        star: ""
    },
    {
        id: "margoz", label: "Margoz", group: "NPC", type: "Orc Shaman — Durotar",
        era: "the-present-day", chronOrder: 0,
        desc: "Margoz is an orc shaman camped between Durotar's coast and Drygulch Ravine. Orgnil values his knowledge of Burning Blade corruption and sends Orken to consult him. Margoz welcomes the hunter and urges him to stay on the pure path.",
        star: ""
    },
    {
        id: "neeru-fireblade", label: "Neeru Fireblade", group: "NPC", type: "Orc Warlock — Orgrimmar",
        era: "the-present-day", chronOrder: 0,
        desc: "An orc warlock in Orgrimmar’s Cleft of Shadow. Neeru says he hunts enemies of the Warchief. When Orken brings him the Eye of Burning Shadow, he finds its message puzzling and keeps the pendant to study it.",
        star: ""
    },
    {
        id: "gazzuz", label: "Gazz'uz", group: "NPC", type: "Orc Warlock — Burning Blade",
        era: "the-present-day", chronOrder: 0,
        desc: "A Burning Blade warlock hiding in Skull Rock. Orken recovers the Eye of Burning Shadow from him; a voice speaking through the pendant demands his report and warns that his hiding place has been discovered.",
        star: ""
    },
    {
        id: "skull-rock", label: "Skull Rock", group: "LOCATION", type: "Cave — Durotar",
        era: "the-present-day", chronOrder: 0,
        desc: "A cave system in northeastern Durotar, near Orgrimmar. Burning Blade cultists shelter within it.",
        star: ""
    },
    {
        id: "akzeloth", label: "Ak'Zeloth", group: "NPC", type: "Orc — Neeru Fireblade’s Assistant",
        era: "the-present-day", chronOrder: 0,
        desc: "Neeru Fireblade's assistant at Far Watch Post. He finds Neeru's request to destroy the Demon Seed strange, but agrees to explain how it can be removed.",
        star: ""
    },
    {
        id: "far-watch-post", label: "Far Watch Post", group: "LOCATION", type: "Horde Outpost — The Barrens",
        era: "the-present-day", chronOrder: 0,
        desc: "A small Horde outpost just west of the bridge from Durotar into the Barrens. Its watchtower stands near the border crossing.",
        star: ""
    },
    {
        id: "barrens", label: "The Barrens", group: "LOCATION", type: "Region — Kalimdor",
        era: "the-present-day", chronOrder: 0,
        desc: "A vast savanna in central Kalimdor, west of Durotar across the Southfury River. Dry grasslands and low hills stretch beyond its eastern border.",
        star: ""
    },
    {
        id: "takrin-pathseeker", label: "Takrin Pathseeker", group: "NPC", type: "Orc Scout — Razor Hill",
        era: "the-present-day", chronOrder: 0,
        desc: "An orc scout in Razor Hill. Takrin recruits adventurers for duty in the Barrens and provides letters of recruitment to take to his friend Kargal Battlescar.",
        star: ""
    },
    {
        id: "kargal-battlescar", label: "Kargal Battlescar", group: "NPC", type: "Orc Warrior — Far Watch Post",
        era: "the-present-day", chronOrder: 0,
        desc: "An orc warrior at Far Watch Post who handles Horde recruitment. He values Takrin’s scouting work and signs Orken’s recruitment letter, explaining that recruits are especially needed at the Crossroads.",
        star: ""
    },
    {
        id: "sergra-darkthorn", label: "Sergra Darkthorn", group: "NPC", type: "Orc Shaman — The Crossroads",
        era: "the-present-day", chronOrder: 0,
        desc: "An orc shaman in charge of the Crossroads. She accepts recruits sent by Kargal Battlescar, expects them to follow orders, and insists that women of the Horde receive the same respect as men.",
        star: ""
    },
    {
        id: "crossroads", label: "The Crossroads", group: "LOCATION", type: "Horde Town — The Barrens",
        era: "the-present-day", chronOrder: 0,
        desc: "A Horde settlement at the meeting of major roads in the Barrens. Its central position makes it a gathering place for travelers and recruits.",
        star: ""
    },
    {
        id: "siandur", label: "Sian'dur", group: "NPC", type: "Hunter Trainer — Orgrimmar",
        era: "the-present-day", chronOrder: 0,
        desc: "A hunter trainer in Orgrimmar's Valley of Honor. Sian'dur sends hunters ready to learn beast companionship to Thotar in Razor Hill.",
        star: ""
    },
    {
        id: "thrall", label: "Thrall", group: "NPC", type: "Orc Shaman — Warchief of the Horde",
        era: "the-present-day", chronOrder: 0,
        desc: "The Warchief of the Horde, an orc shaman who works to secure his people's freedom and safety. From Orgrimmar, he directs a careful investigation into the traitors and demonic cultists threatening their new home.",
        star: ""
    },
    {
        id: "neeru-fireblade", label: "Neeru Fireblade", group: "NPC", type: "Orc Warlock — Orgrimmar",
        era: "the-present-day", chronOrder: 0,
        status: "updated",
        previousState: "Professed to hunt enemies of the Warchief; his true allegiance was unknown to Orken.",
        desc: "An orc warlock in Orgrimmar’s Cleft of Shadow. Neeru says he hunts enemies of the Warchief. When Orken brings him the Eye of Burning Shadow, he finds its message puzzling and keeps the pendant to study it. During Hidden Enemies, Thrall identifies him as the Burning Blade's leader. Deceived by a lieutenant's insignia, Neeru confirms that allegiance to Orken and boasts that his apparent service to Thrall conceals his work for the Shadow Council.",
        star: ""
    },
    {
        id: "greatmother-hawkwind", label: "Greatmother Hawkwind", group: "NPC", type: "Tauren Elder — Mulgore",
        era: "the-present-day", chronOrder: 0,
        desc: "An elder of Camp Narache who continues to help provide for her people despite her age. She tends to the water-fetching near the camp and values willing service in even the smallest tasks.",
        star: ""
    },
    {
        id: "chief-hawkwind", label: "Chief Hawkwind", group: "NPC", type: "Tauren Chief — Camp Narache",
        era: "the-present-day", chronOrder: 0,
        desc: "Chief of the Hawkwind tribe and a mentor to young adventurers. He recognizes a willingness to help provide for the camp as a sign of promise.",
        star: ""
    },
    {
        id: "camp-narache", label: "Camp Narache", group: "LOCATION", type: "Tauren Village — Mulgore",
        era: "the-present-day", chronOrder: 0,
        desc: "The Hawkwind tribe’s village on the northern edge of Red Cloud Mesa in southern Mulgore. Young tauren begin their training here.",
        star: ""
    },
    {
        id: "mulgore", label: "Mulgore", group: "LOCATION", type: "Region — Kalimdor",
        era: "the-present-day", chronOrder: 0,
        desc: "A mountain-ringed region of grassy plains and mesas in Kalimdor, west of the Barrens. It is home to the tauren and their settlements.",
        star: ""
    },
    {
        id: "grull-hawkwind", label: "Grull Hawkwind", group: "NPC", type: "Tauren — Camp Narache",
        era: "the-present-day", chronOrder: 0,
        desc: "Chief Hawkwind’s son, who guides new adventurers in Camp Narache. Grull values hunting skill as a way to provide food and materials for the village.",
        star: ""
    },
    {
        id: "seer-graytongue", label: "Seer Graytongue", group: "NPC", type: "Tauren Seer — Mulgore",
        era: "the-present-day", chronOrder: 0,
        desc: "A tauren seer living in the hills south of Camp Narache. Chief Hawkwind sends those beginning the Rites of the Earthmother to him for guidance toward the first test, the Rite of Strength.",
        star: ""
    },
    {
        id: "brambleblade-ravine", label: "Brambleblade Ravine", group: "LOCATION", type: "Quilboar Stronghold — Mulgore",
        era: "the-present-day", chronOrder: 0,
        desc: "A ravine on the northeastern edge of Red Cloud Mesa in Mulgore, occupied by Bristleback quilboar. Its huts and caves shelter the forces threatening nearby Camp Narache.",
        star: ""
    },
    {
        id: "shrine-of-anshe-and-musha", label: "Shrine of An'she and Mu'sha", group: "LOCATION", type: "Shrine — Mulgore",
        era: "the-present-day", chronOrder: 0,
        desc: "A shrine overlooking Red Cloud Mesa from the southeastern hills, south of the quilboar. Its ritual fire receives incense offered in respect to the sun and moon, An'she and Mu'sha.",
        star: ""
    },
    {
        id: "antur-fallow", label: "Antur Fallow", group: "NPC", type: "Tauren — Red Cloud Mesa",
        era: "the-present-day", chronOrder: 0,
        desc: "A young tauren still undertaking his Rite of Strength on Red Cloud Mesa. Tired and unable to finish both his rite and a delivery for his father, he asks Orken to carry a bundle of furs onward.",
        star: ""
    },
    {
        id: "innkeeper-kauth", label: "Innkeeper Kauth", group: "NPC", type: "Tauren Innkeeper — Bloodhoof Village",
        era: "the-present-day", chronOrder: 0,
        desc: "The innkeeper in Bloodhoof Village. Kauth welcomes travelers, values proper rest, and uses delivered furs to make blankets for his guests.",
        star: ""
    },
    {
        id: "bloodhoof-village", label: "Bloodhoof Village", group: "LOCATION", type: "Tauren Village — Mulgore",
        era: "the-present-day", chronOrder: 0,
        desc: "A tauren settlement in central Mulgore beside Stonebull Lake, north of Camp Narache. Its inn provides a place for travelers to rest on their journeys across the plains.",
        star: ""
    },
];
