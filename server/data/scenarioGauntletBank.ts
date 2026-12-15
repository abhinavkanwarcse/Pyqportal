export type GauntletCategory = 'detective' | 'number_series' | 'paheli_paradox';

export interface ScenarioGauntletQuestion {
  id: string;
  type: GauntletCategory;
  title: string;
  promptEn: string;
  promptHi: string;
  clues?: string[];
  sequence?: string[];
  options: [string, string, string, string];
  answerIndex: number;
  hint: string;
  explanation: string;
}

export const DETECTIVE_BANK: ScenarioGauntletQuestion[] = [
  {
    id: 'det-01',
    type: 'detective',
    title: 'Server Room Keycard Breach',
    promptEn:
      'At 2:15 AM, the IIIT-NR server rack was wiped. Four students were near the Academic Block. One suspect’s alibi contains a physical or factual contradiction.',
    promptHi:
      'Raat 2:15 AM par IIIT-NR server rack wipe ho gaya. Chaar students Academic Block ke paas the. Ek suspect ke alibi mein factual contradiction hai.',
    clues: [
      'Aarav: "I was printing my OS lab report on the 2nd-floor inkjet printer; the power tripped at 2:10 AM."',
      'Riya: "I took the elevator down from the 3rd floor at 2:16 AM right after the backup generator kicked in."',
      'Kabir: "I was outside the hostel gate waiting for Swiggy; my phone flashlight was on because streetlights flickered."',
    ],
    options: [
      'Aarav — inkjet printers cannot print without power',
      'Riya — elevators lock during backup generator mode',
      'Kabir — Swiggy does not deliver at 2:15 AM',
      'Neha — she claimed she was studying in the 24x7 reading room',
    ],
    answerIndex: 1,
    hint: 'Check what campus safety systems do to lifts when main power trips onto backup generator.',
    explanation: 'Elevators automatically ground and lock during a 2:10 AM power trip on backup generator mode—Riya could not have ridden one at 2:16 AM.',
  },
  {
    id: 'det-02',
    type: 'detective',
    title: 'Missing Question Paper USB',
    promptEn:
      'A sealed USB drive vanished from the Dean’s office between 4:00 PM and 4:20 PM on Sunday. Inspect the three witness statements to expose the liar.',
    promptHi:
      'Sunday ko 4:00 PM se 4:20 PM ke beech Dean office se sealed USB gayab ho gaya. Teeno clues check karke jhootha pakdo.',
    clues: [
      'Dev: "I walked past the corridor at 4:05 PM; the glass door was fogged up from the heavy rain outside."',
      'Meera: "I returned a signed leave form to the guard desk at 4:10 PM and saw no one enter."',
      'Tanvi: "I was checking the notice board outside; the afternoon sun was shining straight onto the corridor."',
    ],
    options: [
      'Dev — fogged glass contradicts bright afternoon sun',
      'Meera — guard desk does not accept forms on Sunday',
      'Tanvi — notice board is inside, not outside',
      'Rohan — he claimed he was at the library which closes at 4 PM',
    ],
    answerIndex: 0,
    hint: 'Compare the weather described in Clue #1 and Clue #3 at the exact same time.',
    explanation: 'Dev claimed heavy rain fogged the glass at 4:05 PM, contradicting Tanvi’s observation of bright afternoon sun at the same time—and heavy rain doesn’t fog exterior glass inward in warm afternoon air.',
  },
  {
    id: 'det-03',
    type: 'detective',
    title: 'Midnight Exam Leak',
    promptEn:
      'The DBMS End-Sem paper was photographed at 11:45 PM. Four lab assistants gave statements. Spot the impossible detail.',
    promptHi:
      'DBMS End-Sem paper raat 11:45 PM par leak hua. Chaar lab assistants ke statements mein se impossible detail pakdo.',
    clues: [
      'Vikram: "I left the lab at 11:30 PM; I locked the wooden door with my brass key."',
      'Sanya: "I saw the moonlit shadow of the clock tower pointing due south at 11:45 PM."',
      'Kunal: "I was debugging my C++ code in Lab-2; the AC thermostat read 22°C."',
    ],
    options: [
      'Vikram — Lab-1 has biometric magnetic locks, no brass key',
      'Sanya — at midnight the sun/moon shadow cannot point due south in Raipur',
      'Kunal — Lab-2 ACs are turned off after 10 PM',
      'Ishaan — he claimed he was downloading a 4GB ISO over 100Mbps in 2 seconds',
    ],
    answerIndex: 3,
    hint: 'Do the quick math on bandwidth: 4 GB = 32,000 Megabits!',
    explanation: 'Downloading 4 GB (32,000 Mb) over a 100 Mbps link takes at least 320 seconds (~5.3 minutes), never 2 seconds.',
  },
  {
    id: 'det-04',
    type: 'detective',
    title: 'The Frosted Lab Window',
    promptEn:
      'A prototype FPGA board disappeared from the ECE Lab at 7:15 AM in December. Three clues were logged by security.',
    promptHi:
      'December ki subah 7:15 AM par ECE Lab se FPGA board chori hua. Teen clues padhkar jhootha pakdo.',
    clues: [
      'Siddharth: "I wiped condensation off the OUTSIDE of the lab window to peek in and saw the empty bench."',
      'Ananya: "The lab AC was running at 18°C all night while outside temperature was 11°C."',
      'Pranav: "I scanned my ID at 7:18 AM and immediately called the lab in-charge."',
    ],
    options: [
      'Siddharth — condensation forms on the warmer side or inside, wait: outside is 11°C and inside is 18°C',
      'Ananya — ECE lab ACs cannot cool below 20°C',
      'Pranav — ID scanners have a 5-minute cooldown',
      'Siddharth — if inside is 18°C and outside is 11°C, fog forms INSIDE, not outside',
    ],
    answerIndex: 3,
    hint: 'Think about physics: does condensation form on the cold surface facing warm humid air, or vice versa?',
    explanation: 'When inside is 18°C (warmer) and outside is 11°C (colder), condensation forms on the warm/humid side—Siddharth could not wipe fog from the outside to see in.',
  },
  {
    id: 'det-05',
    type: 'detective',
    title: 'Hostel Wi-Fi Sabotage',
    promptEn:
      'Core router logs were altered at 3:00 AM. Four students from Hostel B were awake. Find the fabricated alibi.',
    promptHi:
      'Raat 3:00 AM par core router logs badle gaye. Hostel B ke chaar students mein se fake alibi pehchano.',
    clues: [
      'Nikhil: "I was reading a physical book in the dark corridor using my Kindle Paperwhite’s screen glow."',
      'Pooja: "I was boiling Maggi in the pantry; the kettle auto-cut off at 3:02 AM."',
      'Arjun: "I pushed a git commit at 2:58 AM with IPv4 address 192.168.310.14."',
    ],
    options: [
      'Nikhil — Kindle Paperwhite has no backlight',
      'Pooja — Hostel B pantry has no electric sockets',
      'Arjun — 192.168.310.14 is an impossible IPv4 address',
      'Zoya — she claimed she was on a Zoom call with 0ms ping',
    ],
    answerIndex: 2,
    hint: 'Look closely at the octets of the IP address in Clue #3.',
    explanation: 'Every IPv4 octet must be between 0 and 255; 310 is invalid, proving Arjun fabricated his log.',
  },
  {
    id: 'det-06',
    type: 'detective',
    title: 'The Inverted Clock Photo',
    promptEn:
      'A culprit sent an anonymous photo at 1:30 PM claiming to be in another city. Three forensic clues were extracted.',
    promptHi:
      'Culprit ne 1:30 PM par ek photo bheji aur kaha woh doosre shehar mein hai. Teen forensic clues check karo.',
    clues: [
      'Metadata says the photo was shot on 21st June at 12:00 PM solar noon.',
      'In the photo, the suspect stands next to a vertical pole casting a 3-meter shadow.',
      'The suspect claims they were in Nagpur (21°N) at that exact moment.',
    ],
    options: [
      'Metadata cannot store solar noon timestamps',
      'On 21st June at 21°N solar noon, shadows are nearly zero—not 3 meters',
      'Nagpur is in the southern hemisphere',
      'Vertical poles always cast 3-meter shadows at noon',
    ],
    answerIndex: 1,
    hint: '21st June is the Summer Solstice, when the Sun is directly overhead the Tropic of Cancer (23.5°N)!',
    explanation: 'On June 21 (Summer Solstice), the sun is nearly directly overhead at 21°N (Nagpur) at solar noon, so a pole casts almost zero shadow, never 3 meters.',
  },
  {
    id: 'det-07',
    type: 'detective',
    title: 'Robotics Workshop Theft',
    promptEn:
      'A LiDAR sensor was stolen from the Robotics Club. Four members gave timelines. Expose the contradiction.',
    promptHi:
      'Robotics Club se LiDAR sensor chori hua. Chaar members ke timelines mein ek bada contradiction hai.',
    clues: [
      'Manav: "I left the workshop at 6:00 PM right after sunset and locked the padlock."',
      'Dia: "I returned at 6:10 PM, saw the padlock intact, and went to the mess."',
      'Harsh: "I was soldering a PCB at 6:05 PM; I had to turn on the desk lamp because it was pitch dark."',
    ],
    options: [
      'Manav — if he locked the workshop at 6:00 PM, Harsh could not be inside soldering at 6:05 PM',
      'Dia — the mess opens at 7:00 PM',
      'Harsh — soldering irons do not need desk lamps',
      'Manav — sunset never happens at 6:00 PM',
    ],
    answerIndex: 0,
    hint: 'Compare the timestamps of Clue #1 and Clue #3.',
    explanation: 'Manav claimed he locked the workshop at 6:00 PM, yet Harsh claims he was inside soldering at 6:05 PM—one of them is lying, and Dia saw the padlock intact at 6:10 PM.',
  },
  {
    id: 'det-08',
    type: 'detective',
    title: 'Library Rare Book Heist',
    promptEn:
      'A signed first-edition Algorithms book disappeared from the 2nd floor. Examine the 3 clues carefully.',
    promptHi:
      'Library ke 2nd floor se ek signed Algorithms book gayab hui. Teeno clues dhyan se dekho.',
    clues: [
      'Librarian: "I placed the bookmark between pages 143 and 144 before locking the cabinet."',
      'Guard: "I checked the cabinet at 9:00 PM; the glass was unbroken."',
      'Suspect: "I opened the book to the bookmark between pages 143 and 144, read page 143, and put it back!"',
    ],
    options: [
      'Librarian — books do not have page 144',
      'Guard — cabinets are checked at 10:00 PM',
      'Suspect — pages 143 and 144 are front and back of the SAME sheet!',
      'Suspect — odd pages are always on the left side',
    ],
    answerIndex: 2,
    hint: 'Open any physical book and check where page 143 and page 144 are located.',
    explanation: 'In standard book pagination, an odd page (143) and the next even page (144) are printed on opposite sides of the exact same paper leaf—you cannot put a bookmark between them.',
  },
  {
    id: 'det-09',
    type: 'detective',
    title: 'Chemistry Lab Acid Spill',
    promptEn:
      'Someone tampered with a titration flask in the lab. Four students were questioned.',
    promptHi:
      'Lab mein titration flask ke saath kisi ne chhedchhad ki. Chaar students se poochhtaachh hui.',
    clues: [
      'Ritu: "I weighed 50g of dry ice on the digital scale; it read 50.00g and stayed steady for 10 minutes."',
      'Samar: "I rinsed the burette with distilled water before leaving."',
      'Kiran: "I labeled the beaker with a waterproof marker at 2:40 PM."',
    ],
    options: [
      'Ritu — dry ice sublimates continuously, so its weight drops steadily on a 0.01g scale',
      'Samar — burettes are never rinsed with water',
      'Kiran — waterproof markers smudge on glass',
      'Ritu — dry ice is heavier than water so it breaks digital scales',
    ],
    answerIndex: 0,
    hint: 'What happens to solid CO2 (dry ice) at room temperature over 10 minutes?',
    explanation: 'Dry ice sublimates directly into CO2 gas at room temperature, so a 0.01g-precision scale will continuously lose mass—it cannot stay at 50.00g for 10 minutes.',
  },
  {
    id: 'det-10',
    type: 'detective',
    title: 'The Alibi in the Train',
    promptEn:
      'A suspect claims they were on an express train from Raipur to Bilaspur during the heist. Check the clues.',
    promptHi:
      'Ek suspect kehta hai ki woh Raipur se Bilaspur ki express train mein tha. Teeno clues check karo.',
    clues: [
      'Suspect: "I sat facing the engine in a window seat; the wind blew my ticket right out of my hand toward the front of the train."',
      'Ticket Checker: "The train was cruising at 110 km/h northbound."',
      'Co-passenger: "The AC coach windows are sealed, though the sleeper coach had open windows."',
    ],
    options: [
      'Train speed 110 km/h is too slow for wind',
      'Objects blown out a moving train window fly BACKWARD relative to the train, never toward the front',
      'Raipur to Bilaspur goes southbound',
      'Ticket checkers do not check sleeper coaches',
    ],
    answerIndex: 1,
    hint: 'Think of relative air velocity when a train moves forward at 110 km/h.',
    explanation: 'Air resistance pushes any light object dropped from a moving train backward relative to the train, never forward toward the engine.',
  },
  {
    id: 'det-11',
    type: 'detective',
    title: 'Database Audit Tampering',
    promptEn:
      'An attendance record was altered in PostgreSQL. Three audit clues were recovered.',
    promptHi:
      'PostgreSQL mein ek attendance record badla gaya. Teen audit clues mile hain.',
    clues: [
      'Log A: "Query ran on 2025-02-29 at 01:12:04 UTC from hostel subnet."',
      'Log B: "User account `ta_cse_04` authenticated via SSH key."',
      'Log C: "Backup snapshot completed 10 minutes later."',
    ],
    options: [
      'Log A — 2025 is NOT a leap year, so Feb 29 cannot exist',
      'Log B — SSH keys cannot authenticate PostgreSQL',
      'Log C — backups take at least 1 hour',
      'Log A — UTC timestamps are invalid in India',
    ],
    answerIndex: 0,
    hint: 'Check the calendar date in Log A!',
    explanation: '2025 is not divisible by 4, so February 29, 2025 does not exist—Log A was forged.',
  },
  {
    id: 'det-12',
    type: 'detective',
    title: 'Drone Arena Sabotage',
    promptEn:
      'A competition quadcopter’s battery was swapped before finals. Inspect the 3 pit-crew clues.',
    promptHi:
      'Finals se pehle competition drone ki battery badal di gayi. Teeno clues check karo.',
    clues: [
      'Crew 1: "I checked the 4S LiPo pack with a multimeter; each cell was 4.2V so total was 12.6V."',
      'Crew 2: "I strapped the propeller guards on at 3:15 PM."',
      'Crew 3: "I calibrated the IMU on a level granite slab."',
    ],
    options: [
      'Crew 1 — a 4S LiPo at 4.2V per cell totals 16.8V, not 12.6V',
      'Crew 2 — propeller guards are banned in drone racing',
      'Crew 3 — IMUs cannot be calibrated on granite',
      'Crew 1 — LiPo cells are 1.5V each',
    ],
    answerIndex: 0,
    hint: 'Multiply 4 cells (4S) by 4.2V per cell!',
    explanation: 'A 4S LiPo battery has 4 cells in series: 4 × 4.2V = 16.8V (12.6V is a 3S pack). Crew 1 misreported or swapped the pack.',
  },
];

export const NUMBER_SERIES_BANK: ScenarioGauntletQuestion[] = [
  {
    id: 'seq-01',
    type: 'number_series',
    title: 'Cubic Offset Progression',
    promptEn: 'Find the missing term in this non-linear engineering sequence.',
    promptHi: 'Is non-linear sequence mein missing number (?) dhoondho.',
    sequence: ['2', '9', '28', '65', '126', '?'],
    options: ['215', '217', '219', '225'],
    answerIndex: 1,
    hint: 'Compare each term to n³: 1³+1, 2³+1, 3³+1...',
    explanation: 'Formula is n³ + 1: 1³+1=2, 2³+1=9, 3³+1=28, 4³+1=65, 5³+1=126, so 6³+1 = 217.',
  },
  {
    id: 'seq-02',
    type: 'number_series',
    title: 'Prime Jump Cascade',
    promptEn: 'Identify the missing number in the prime-difference series.',
    promptHi: 'Prime-difference series mein (?) ki jagah kya aayega?',
    sequence: ['7', '10', '15', '22', '33', '46', '?'],
    options: ['59', '61', '63', '65'],
    answerIndex: 2,
    hint: 'Take first differences: +3, +5, +7, +11, +13...',
    explanation: 'Differences are consecutive odd primes (+3, +5, +7, +11, +13, +17). 46 + 17 = 63.',
  },
  {
    id: 'seq-03',
    type: 'number_series',
    title: 'Alternating Dual Series',
    promptEn: 'Two interleaved patterns govern this sequence. Find the missing value.',
    promptHi: 'Ismein do interleaved patterns chal rahe hain. (?) batao.',
    sequence: ['4', '18', '10', '16', '18', '14', '28', '?'],
    options: ['12', '10', '38', '11'],
    answerIndex: 0,
    hint: 'Look at odd positions (4, 10, 18, 28) separately from even positions (18, 16, 14, ?).',
    explanation: 'Even-indexed terms decrease by 2 each step: 18 → 16 → 14 → 12.',
  },
  {
    id: 'seq-04',
    type: 'number_series',
    title: 'Spot the Wrong Term',
    promptEn: 'One term in this sequence breaks the rule. Which number is WRONG?',
    promptHi: 'Is series mein ek term galat hai. Kaunsa number galat hai?',
    sequence: ['3', '7', '16', '35', '72', '153'],
    options: ['16', '35', '72', '153'],
    answerIndex: 2,
    hint: 'Test the rule: prev × 2 + 1, × 2 + 2, × 2 + 3...',
    explanation: 'Rule is ×2+1, ×2+2, ×2+3, ×2+4: 35×2 + 4 = 74 (not 72), and 74×2 + 5 = 153.',
  },
  {
    id: 'seq-05',
    type: 'number_series',
    title: 'n³ − n² Pattern',
    promptEn: 'Compute the next term in this polynomial sequence.',
    promptHi: 'Is polynomial sequence ka agla term nikalo.',
    sequence: ['0', '4', '18', '48', '100', '?'],
    options: ['172', '180', '196', '164'],
    answerIndex: 1,
    hint: 'Factor each term as n² × (n − 1) for n = 1, 2, 3...',
    explanation: 'a(n) = n³ − n² = n²(n−1): for n=6, 6³ − 6² = 216 − 36 = 180.',
  },
  {
    id: 'seq-06',
    type: 'number_series',
    title: 'Factorial Neighbor Series',
    promptEn: 'Find the missing value in this rapidly growing sequence.',
    promptHi: 'Tezi se badhti is series mein (?) dhoondho.',
    sequence: ['2', '3', '7', '25', '121', '?'],
    options: ['719', '721', '725', '605'],
    answerIndex: 1,
    hint: 'Check n! + 1 for n = 1, 2, 3, 4, 5...',
    explanation: 'Formula is n! + 1: 1!+1=2, 2!+1=3, 3!+1=7, 4!+1=25, 5!+1=121, so 6!+1 = 721.',
  },
  {
    id: 'seq-07',
    type: 'number_series',
    title: 'Second-Order Quadratic',
    promptEn: 'Find the missing term using second-order differences.',
    promptHi: 'Second-order difference lagakar (?) nikalo.',
    sequence: ['5', '11', '21', '35', '53', '?'],
    options: ['73', '75', '77', '79'],
    answerIndex: 1,
    hint: 'First differences are 6, 10, 14, 18...',
    explanation: 'First differences increase by +4 each time (6, 10, 14, 18, 22). 53 + 22 = 75.',
  },
  {
    id: 'seq-08',
    type: 'number_series',
    title: 'Fibonacci Product Shift',
    promptEn: 'Each term depends on the previous two. Find the missing term.',
    promptHi: 'Har term pichle do par nirbhar hai. (?) batao.',
    sequence: ['2', '3', '5', '14', '69', '?'],
    options: ['965', '966', '967', '896'],
    answerIndex: 0,
    hint: 'Multiply the previous two terms and subtract 1!',
    explanation: 'a(n) = a(n−1)×a(n−2) − 1: 2×3−1=5, 3×5−1=14, 5×14−1=69, so 14×69−1 = 965.',
  },
  {
    id: 'seq-09',
    type: 'number_series',
    title: 'Prime Squares Minus One',
    promptEn: 'Predict the next number in this prime-based sequence.',
    promptHi: 'Prime numbers par aadharit is series ka agla term batao.',
    sequence: ['3', '8', '24', '48', '120', '?'],
    options: ['168', '169', '195', '143'],
    answerIndex: 0,
    hint: 'Think p² − 1 where p is the sequence of primes (2, 3, 5, 7, 11...)',
    explanation: 'p² − 1 for primes 2, 3, 5, 7, 11, 13: 13² − 1 = 169 − 1 = 168.',
  },
  {
    id: 'seq-10',
    type: 'number_series',
    title: 'Spot the Wrong Term II',
    promptEn: 'Which single number in this series is incorrect?',
    promptHi: 'Is series mein kaunsa ek number galat hai?',
    sequence: ['12', '13', '28', '87', '350', '1765'],
    options: ['28', '87', '350', '1765'],
    answerIndex: 2,
    hint: 'Test ×1+1, ×2+2, ×3+3, ×4+4, ×5+5.',
    explanation: '87 × 4 + 4 = 352 (not 350), and 352 × 5 + 5 = 1765.',
  },
  {
    id: 'seq-11',
    type: 'number_series',
    title: 'Half-Step Multiplier',
    promptEn: 'Find the missing term in this decimal-ratio sequence.',
    promptHi: 'Decimal-ratio sequence mein (?) ki value nikalo.',
    sequence: ['8', '4', '4', '6', '12', '?'],
    options: ['24', '30', '36', '28'],
    answerIndex: 1,
    hint: 'Multipliers are ×0.5, ×1.0, ×1.5, ×2.0...',
    explanation: 'Multiply by 0.5, 1, 1.5, 2, 2.5: 12 × 2.5 = 30.',
  },
  {
    id: 'seq-12',
    type: 'number_series',
    title: 'Cube Minus Prime',
    promptEn: 'Solve for the missing term in this tricky aptitude series.',
    promptHi: 'Is tricky aptitude series mein (?) solve karo.',
    sequence: ['0', '5', '22', '57', '114', '?'],
    options: ['203', '205', '199', '209'],
    answerIndex: 0,
    hint: 'Subtract consecutive primes (1, 3, 5, 7, 11, 13)? Try n³ − prime(n)!',
    explanation: '1³−1=0 (wait: 1³−1, 2³−3, 3³−5, 4³−7, 5³−11, 6³−13 → 216−13 = 203).',
  },
];

export const PAHELI_PARADOX_BANK: ScenarioGauntletQuestion[] = [
  {
    id: 'pah-01',
    type: 'paheli_paradox',
    title: 'Two Uneven Fuses',
    promptEn:
      'You have two ropes that each take exactly 60 minutes to burn completely, but they burn at uneven rates. How can you measure exactly 45 minutes?',
    promptHi:
      'Tumhare paas 2 rassiyan hain jo poori jalne mein 60 min leti hain, par uneven speed se jalti hain. Exact 45 min kaise naapoge?',
    options: [
      'Burn Rope 1 from both ends & Rope 2 from one end; when Rope 1 finishes, light Rope 2’s other end',
      'Cut Rope 1 into 3/4 length and burn it from one end',
      'Burn both ropes from one end at the same time',
      'Fold Rope 1 in half and burn from the middle',
    ],
    answerIndex: 0,
    hint: 'Lighting a 60-minute uneven rope from BOTH ends makes it finish in 30 minutes!',
    explanation: 'Rope 1 (both ends) + Rope 2 (one end) = 30 min when Rope 1 ends; lighting Rope 2’s other end halves its remaining 30 min to 15 min (30 + 15 = 45 min).',
  },
  {
    id: 'pah-02',
    type: 'paheli_paradox',
    title: 'Knights & Knaves Fork',
    promptEn:
      'Two guards stand at a fork: one always tells the truth, one always lies. One door leads to Freedom, one to Trap. You may ask ONE guard ONE yes/no question. What do you ask?',
    promptHi:
      'Do guards khade hain: ek hamesha sach bolta hai, ek hamesha jhooth. Ek hi sawal poochh kar Freedom door kaise chunoge?',
    options: [
      '"Which door would the OTHER guard say leads to Freedom?" (then pick the opposite)',
      '"Are you the truth-teller?"',
      '"Does this door lead to Freedom?"',
      '"Would you say this door leads to Freedom?"',
    ],
    answerIndex: 0,
    hint: 'Compose the truth-teller and liar functions: Truth(Liar(x)) = Liar(Truth(x)) = Wrong Door!',
    explanation: 'Asking what the OTHER guard would say forces both guards to point to the Trap door—so you simply take the opposite door.',
  },
  {
    id: 'pah-03',
    type: 'paheli_paradox',
    title: 'Bujho Toh Jaane: Silent Breaker',
    promptEn:
      'What is so fragile that merely speaking its name breaks it instantly?',
    promptHi:
      'Aisi kaunsi cheez hai jo itni nazuk hai ki uska naam bolte hi woh toot jaati hai?',
    options: ['Silence (Khamoshi)', 'Glass', 'Promise', 'Echo'],
    answerIndex: 0,
    hint: 'The moment you utter any word, what disappears?',
    explanation: 'Silence (Khamoshi) is broken the instant you speak.',
  },
  {
    id: 'pah-04',
    type: 'paheli_paradox',
    title: '9 Coins in 2 Weighings',
    promptEn:
      'You have 9 identical-looking coins, and 1 is slightly heavier. Using a balance scale, what is the MINIMUM number of weighings guaranteed to find it?',
    promptHi:
      '9 ek jaise sikke hain, jinmein se 1 thoda bhaari hai. Tarazu (balance scale) se kam se kam kitni baar tolkar pakka dhoondh loge?',
    options: ['2 weighings', '3 weighings', '4 weighings', '1 weighing'],
    answerIndex: 0,
    hint: 'Divide into 3 groups of 3 (not 4+4+1)!',
    explanation: 'Weigh 3 vs 3 to isolate the heavy group of 3, then weigh 1 vs 1 from that group—guaranteed in just 2 weighings.',
  },
  {
    id: 'pah-05',
    type: 'paheli_paradox',
    title: 'Three Switches & One Bulb',
    promptEn:
      'Three switches outside a closed room control 1 bulb inside. You can enter the room only ONCE. How do you know which switch controls the bulb?',
    promptHi:
      'Band kamre ke bahar 3 switches hain aur andar 1 bulb. Tum kamre mein sirf EK baar ja sakte ho. Sahi switch kaise pehchanoge?',
    options: [
      'Turn Switch 1 ON for 5 min then OFF, turn Switch 2 ON, enter & touch the bulb',
      'Flip all 3 switches rapidly and listen for a click',
      'Turn Switch 1 and 2 ON together and enter',
      'It is impossible in 1 visit',
    ],
    answerIndex: 0,
    hint: 'Light isn’t the only output of an incandescent bulb—think about heat!',
    explanation: 'If the bulb is ON → Switch 2; if OFF and warm → Switch 1; if OFF and cold → Switch 3.',
  },
  {
    id: 'pah-06',
    type: 'paheli_paradox',
    title: 'Bujho Toh Jaane: Cities Without Houses',
    promptEn:
      'I have cities, but no houses. I have mountains, but no trees. I have water, but no fish. What am I?',
    promptHi:
      'Mere paas shehar hain par ghar nahi, pahad hain par ped nahi, paani hai par machhli nahi. Main kya hoon?',
    options: ['A Map (Naksha)', 'A Desert', 'A Mirage', 'A Dream'],
    answerIndex: 0,
    hint: 'You use it in geography or navigation to see the whole world flat.',
    explanation: 'A Map (Naksha) depicts cities, mountains, and water without physical houses, trees, or fish.',
  },
  {
    id: 'pah-07',
    type: 'paheli_paradox',
    title: 'The Lily Pad Doubling Trap',
    promptEn:
      'A patch of lily pads doubles in size every day. If it takes 48 days to cover the entire lake, on which day did it cover HALF the lake?',
    promptHi:
      'Ek talaab mein kamal ke patte har roz double hote hain. Agar poora talaab 48 din mein bharta hai, toh AADHA talaab kis din bhara tha?',
    options: ['Day 47', 'Day 24', 'Day 36', 'Day 46'],
    answerIndex: 0,
    hint: 'Work backwards 1 day from Day 48!',
    explanation: 'Since it doubles every day, it was half-full exactly one day before Day 48—on Day 47 (not Day 24).',
  },
  {
    id: 'pah-08',
    type: 'paheli_paradox',
    title: 'Three Mislabeled Jars',
    promptEn:
      'Three jars are labeled "Apples", "Oranges", and "Mixed". ALL three labels are guaranteed WRONG. You may pick ONE fruit from ONE jar. Which jar do you pick from?',
    promptHi:
      'Teen jars par "Apples", "Oranges" aur "Mixed" likha hai, aur TEENO labels galat hain. Ek jar se sirf EK fal nikal kar teeno sahi kaise pehchanoge?',
    options: [
      'Pick from the jar labeled "Mixed"',
      'Pick from the jar labeled "Apples"',
      'Pick from the jar labeled "Oranges"',
      'You need at least 2 picks',
    ],
    answerIndex: 0,
    hint: 'The jar labeled "Mixed" CANNOT be Mixed!',
    explanation: 'Since "Mixed" is wrong, it must be purely Apples or purely Oranges; one fruit reveals it, forcing the remaining two jars by elimination.',
  },
  {
    id: 'pah-09',
    type: 'paheli_paradox',
    title: 'Bujho Toh Jaane: Growing by Taking',
    promptEn:
      'The more you take away from it, the larger it becomes. What is it?',
    promptHi:
      'Jitna zyada tum ismein se nikaaloge, yeh utna hi bada hota jaata hai. Batao kya hai?',
    options: ['A Hole (Gaddha)', 'A Bank Loan', 'A Shadow', 'Fire'],
    answerIndex: 0,
    hint: 'Think of digging in the ground.',
    explanation: 'The more dirt you remove from a hole (gaddha), the bigger the hole gets.',
  },
  {
    id: 'pah-10',
    type: 'paheli_paradox',
    title: '100 Doors Parity Puzzle',
    promptEn:
      '100 closed doors are toggled by 100 passes (Pass k toggles every k-th door). After Pass 100, how many doors remain OPEN?',
    promptHi:
      '100 band darwaze hain. Pass k har k-th darwaze ko toggle karta hai. 100 passes ke baad kitne darwaze KHULE rahenge?',
    options: ['10 doors', '50 doors', '1 door', '25 doors'],
    answerIndex: 0,
    hint: 'A door ends open iff it has an ODD number of divisors!',
    explanation: 'Only perfect squares (1, 4, 9, ..., 100) have an odd number of divisors—there are √100 = 10 open doors.',
  },
  {
    id: 'pah-11',
    type: 'paheli_paradox',
    title: 'The Doctor’s Son Paradox',
    promptEn:
      'A father and son are in a crash. The father dies; the son is rushed to surgery. The surgeon says: "I cannot operate—he is my son!" How is this possible?',
    promptHi:
      'Ek pita aur beta accident mein aate hain. Pita ki maut ho jaati hai. Surgeon kehta hai: "Main operate nahi kar sakta, yeh mera beta hai!" Kaise?',
    options: [
      'The surgeon is the boy’s mother',
      'The surgeon is a ghost',
      'It was a twin father',
      'The boy was adopted twice',
    ],
    answerIndex: 0,
    hint: 'Challenge your unconscious assumption about the surgeon’s gender.',
    explanation: 'The surgeon is the boy’s mother.',
  },
  {
    id: 'pah-12',
    type: 'paheli_paradox',
    title: 'Bujho Toh Jaane: The Unseen Traveler',
    promptEn:
      'I follow you everywhere by day, vanish in complete darkness, and cannot be caught by hand. What am I?',
    promptHi:
      'Din bhar tumhare peeche chalti hoon, andhere mein gayab ho jaati hoon, aur haath mein nahi aati. Main kaun hoon?',
    options: ['Shadow (Parchhayi)', 'Wind', 'Breath', 'Memory'],
    answerIndex: 0,
    hint: 'You need a light source to see it.',
    explanation: 'A Shadow (Parchhayi) appears in light and vanishes in total darkness.',
  },
];

export function pickFallbackGauntlet(excludeIds: string[] = []): ScenarioGauntletQuestion[] {
  const excluded = new Set(excludeIds);
  const pickOne = (pool: ScenarioGauntletQuestion[]) => {
    const fresh = pool.filter((q) => !excluded.has(q.id));
    const source = fresh.length > 0 ? fresh : pool;
    return source[Math.floor(Math.random() * source.length)];
  };

  return [
    pickOne(DETECTIVE_BANK),
    pickOne(NUMBER_SERIES_BANK),
    pickOne(PAHELI_PARADOX_BANK),
  ];
}
