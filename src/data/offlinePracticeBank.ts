import { ScenarioGauntletQuestion } from '../services/api.js';

export const OFFLINE_GAUNTLET_PRACTICE: ScenarioGauntletQuestion[] = [
  {
    id: 'off-det-1',
    type: 'detective',
    title: 'Server Room Keycard Breach (Offline Practice)',
    promptEn: 'At 2:15 AM, the IIIT-NR server rack was wiped. Inspect the 3 clues to spot the contradiction.',
    storyHinglish: 'Raat 2:15 AM par server rack wipe hua. Teeno clues check karke jhootha pakdo.',
    clues: [
      'Aarav: "Power tripped at 2:10 AM while I was on the 2nd floor."',
      'Riya: "I took the elevator down from the 3rd floor at 2:16 AM on backup generator."',
      'Kabir: "I was outside the hostel gate waiting for food delivery."',
    ],
    options: [
      'Aarav — 2nd floor has no printers',
      'Riya — elevators lock during backup generator mode',
      'Kabir — hostel gate closes at 10 PM',
      'None of the suspects contradicted anything',
    ],
    optionsHinglish: [
      'Aarav — 2nd floor par printers nahi hain',
      'Riya — backup generator mode mein elevators lock ho jaate hain',
      'Kabir — hostel gate 10 PM par band hota hai',
      'Koi contradiction nahi hai',
    ],
    hint: 'Check what campus safety systems do to lifts during a power trip.',
    hintHinglish: 'Power trip hone par lift safety system kya karta hai?',
  },
  {
    id: 'off-seq-1',
    type: 'number_series',
    title: 'Cubic Offset Progression (Offline Practice)',
    promptEn: 'Find the missing term in this non-linear engineering sequence.',
    storyHinglish: 'Is non-linear sequence mein (?) ki jagah kya aayega?',
    sequence: ['2', '9', '28', '65', '126', '?'],
    options: ['215', '217', '219', '225'],
    optionsHinglish: ['215', '217', '219', '225'],
    hint: 'Compare each term to n³ + 1.',
    hintHinglish: 'Har term ko n³ + 1 se compare karo.',
  },
  {
    id: 'off-pah-1',
    type: 'paheli_paradox',
    title: 'Two Uneven Fuses (Offline Practice)',
    promptEn: 'Two ropes each take 60 minutes to burn at uneven rates. How do you measure exactly 45 minutes?',
    storyHinglish: 'Do rassiyan 60 min mein uneven speed se jalti hain. Exact 45 min kaise naapoge?',
    options: [
      'Burn Rope 1 from both ends & Rope 2 from one end; when Rope 1 finishes, light Rope 2’s other end',
      'Cut Rope 1 into 3/4 length and burn from one end',
      'Burn both ropes from one end together',
      'Fold Rope 1 in half and light the center',
    ],
    optionsHinglish: [
      'Rope 1 dono ends se aur Rope 2 ek end se jalao; jab Rope 1 khatam ho, Rope 2 ka doosra end jalao',
      'Rope 1 ko 3/4 kaat kar jalao',
      'Dono rassiyan ek saath ek end se jalao',
      'Rope 1 ko beech se mod kar jalao',
    ],
    hint: 'Lighting a 60-min uneven rope from BOTH ends finishes it in 30 minutes.',
    hintHinglish: 'Dono ends se jalane par 60-min ki rassi 30 min mein khatam hoti hai.',
  },
];

export const OFFLINE_GAUNTLET_ANSWERS = [1, 1, 0];
export const OFFLINE_GAUNTLET_EXPLANATIONS = [
  'Elevators lock during backup generator mode—Riya could not have ridden one at 2:16 AM.',
  'Formula is n³ + 1: 6³ + 1 = 217.',
  'Rope 1 (both ends) gives 30 min; lighting Rope 2’s other end halves its remaining 30 min to 15 min (30+15=45).',
];
