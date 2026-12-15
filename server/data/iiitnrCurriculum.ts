export type CurriculumBranch = 'CSE' | 'DSAI' | 'ECE';

/**
 * Official IIIT Naya Raipur B.Tech UG Curriculum (With effect from July 2025)
 * Extracted from the official B.Tech CSE, DSAI, and ECE curriculum documents.
 */
export const IIITNR_CURRICULUM: Record<CurriculumBranch, Record<number, string[]>> = {
  CSE: {
    1: [
      'Linear Algebra and Matrix Analysis',
      'Calculus',
      'Problem Solving with C Programming',
      'Digital Electronics using Verilog',
      'IT Workshop: Full Stack Prototyping with AI Support',
      'Internet of Things',
      'Entrepreneurship and Design Thinking',
      'Environmental Studies',
    ],
    2: [
      'Quantum Mechanics',
      'Probability and Statistics',
      'Data Structures',
      'Signals and Systems',
      'Introduction to AIML',
      '3D Printing and Prototype Design',
      'Communication and Discourse Strategies',
    ],
    3: [
      'Discrete Mathematics',
      'Design and Analysis of Algorithms',
      'Database Management Systems',
      'Operating Systems',
      'Object Oriented Programming',
      'Optimization Methods',
      'Communication Systems',
    ],
    4: [
      'Graph Theory',
      'Computer Networks',
      'Computer Graphics and Visualization',
      'Embedded Systems Design',
      'Applied Machine Learning',
      'Finite Automata and Formal Languages',
      'Computer Organization and Architecture',
    ],
    5: [
      'Cloud Computing',
      'Cryptography',
      'Deep Learning',
      'Robotics',
      'Contemporary Practices in Software Engineering',
      'Introduction to Finance',
    ],
    6: [
      'Distributed Systems',
      'Compiler Design',
      'Program Electives (AI, Systems, Security)',
      'Open Elective I',
    ],
    7: [
      'Minor Project & System Design',
      'Program Electives III & IV (CSE)',
      'Open Elective II',
      'Vedic Mathematics & Indian Knowledge Systems',
    ],
    8: [
      'Major Project & Research Thesis',
      'MOOC / NPTEL Advanced CS Electives',
    ],
  },
  DSAI: {
    1: [
      'Linear Algebra and Matrix Analysis',
      'Calculus',
      'Problem Solving with C Programming',
      'Digital Electronics using Verilog',
      'IT Workshop: Full Stack Prototyping with AI Support',
      'Internet of Things',
      'Entrepreneurship and Design Thinking',
      'Environmental Studies',
    ],
    2: [
      'Quantum Mechanics',
      'Probability and Statistics',
      'Data Structures',
      'Signals and Systems',
      'Introduction to AIML',
      '3D Printing and Prototype Design',
      'Communication and Discourse Strategies',
    ],
    3: [
      'Discrete Mathematics',
      'Design and Analysis of Algorithms',
      'Database Management Systems',
      'Operating Systems',
      'Object Oriented Programming',
      'Optimization Methods',
      'Communication Systems',
    ],
    4: [
      'Graph Theory',
      'AI Foundations',
      'Applied Machine Learning',
      'Pattern Recognition',
      'Statistical Data Analysis',
      'Data Visualization',
      'Data Mining',
    ],
    5: [
      'Computer Vision',
      'Natural Language Processing',
      'Deep Learning',
      'Robotics',
      'Reinforcement Learning',
      'Introduction to Finance',
    ],
    6: [
      'Generative and Agentic AI Systems',
      'Immersive Technologies: AR, VR and XR',
      'Program Electives (DSAI)',
      'Open Elective I',
    ],
    7: [
      'Minor Project (DSAI)',
      'Program Electives III & IV (DSAI)',
      'Open Elective II',
      'Vedic Mathematics & Indian Knowledge Systems',
    ],
    8: [
      'Major Project & Research Thesis (DSAI)',
      'MOOC / NPTEL Advanced AI & Data Science',
    ],
  },
  ECE: {
    1: [
      'Linear Algebra and Matrix Analysis',
      'Calculus',
      'Problem Solving with C Programming',
      'Digital Electronics using Verilog',
      'IT Workshop: Full Stack Prototyping with AI Support',
      'Internet of Things',
      'Entrepreneurship and Design Thinking',
      'Environmental Studies',
    ],
    2: [
      'Quantum Mechanics',
      'Probability and Statistics',
      'Data Structures',
      'Signals and Systems',
      'Introduction to AIML',
      '3D Printing and Prototype Design',
      'Communication and Discourse Strategies',
    ],
    3: [
      'Optimization Techniques',
      'Embedded Systems Design',
      'Communication System',
      'Design and Analysis of Algorithms',
      'Object Oriented Programming',
      'Electronic Circuit-1',
      'Electromagnetic Field Theory',
    ],
    4: [
      'Machine Learning Algorithms',
      'Digital Signal Processing',
      'Digital Communication I',
      'Applied Antenna Engineering',
      'Electronics Circuit-2',
      'Network Analysis',
      'FPGA based System Design',
    ],
    5: [
      'Microelectronics',
      'Digital Communication II',
      'Control Systems',
      'VLSI Design and IC Technology',
      'Introduction to Robotics and UAV',
      'Introduction to Finance',
    ],
    6: [
      'Microwave, mmWave & RFIC for Emerging Technologies',
      'Testing and Verification of VLSI Circuits',
      'Program Electives (VLSI, Comms, Embedded)',
      'Open Elective I',
    ],
    7: [
      'Minor Project (ECE)',
      'Program Electives III & IV (ECE)',
      'Open Elective II',
      'Vedic Mathematics & Indian Knowledge Systems',
    ],
    8: [
      'Major Project & Research Thesis (ECE)',
      'MOOC / NPTEL Advanced ECE Electives',
    ],
  },
};

export function normalizeCurriculumBranch(branch?: string): CurriculumBranch | 'MIXED' {
  const upper = String(branch || '').trim().toUpperCase();
  if (upper === 'CSE' || upper === 'DSAI' || upper === 'ECE') {
    return upper;
  }
  return 'MIXED';
}

export function normalizeSemester(semester?: number | string | null): number | null {
  if (semester === undefined || semester === null || semester === '' || semester === 'All') {
    return null;
  }
  const num = Number(semester);
  if (Number.isInteger(num) && num >= 1 && num <= 8) {
    return num;
  }
  return null;
}

export function getCurriculumCourses(
  branch?: string,
  semester?: number | string | null
): string[] {
  const b = normalizeCurriculumBranch(branch);
  const sem = normalizeSemester(semester);

  if (b !== 'MIXED') {
    if (sem) {
      return IIITNR_CURRICULUM[b][sem] || [];
    }
    return Object.values(IIITNR_CURRICULUM[b]).flat();
  }

  if (sem) {
    const combined = new Set<string>([
      ...(IIITNR_CURRICULUM.CSE[sem] || []),
      ...(IIITNR_CURRICULUM.DSAI[sem] || []),
      ...(IIITNR_CURRICULUM.ECE[sem] || []),
    ]);
    return Array.from(combined);
  }

  return Array.from(
    new Set<string>([
      ...Object.values(IIITNR_CURRICULUM.CSE).flat(),
      ...Object.values(IIITNR_CURRICULUM.DSAI).flat(),
      ...Object.values(IIITNR_CURRICULUM.ECE).flat(),
    ])
  );
}
