import { TrackerEntry } from './types';

export const DAYS_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const ANXIETY_SYMPTOMS = {
  physical: [
    { id: 'dizziness', name: 'Dizziness' },
    { id: 'nausea', name: 'Nausea' },
    { id: 'tense_muscles', name: 'Tense Muscles' },
    { id: 'cold_hands_feet', name: 'Cold Hands or Feet' },
    { id: 'unable_stay_calm', name: 'Not Being Able to Stay Calm' },
    { id: 'sweaty_hands_feet', name: 'Sweaty Hands or Feet' },
    { id: 'shortness_breath', name: 'Shortness of Breath' },
    { id: 'heart_palpitations', name: 'Heart Palpitations' },
    { id: 'numbness_tingling', name: 'Numbness & Tingling' }
  ],
  emotional: [
    { id: 'fear', name: 'Fear' },
    { id: 'irritability', name: 'Irritability' },
    { id: 'panic', name: 'Panic' },
    { id: 'anticipating_worst', name: 'Anticipating the Worst' },
    { id: 'apprehension_dread', name: 'Apprehension or Dread' },
    { id: 'trouble_concentrating', name: 'Trouble Concentrating' },
    { id: 'difficulty_control_worry', name: 'Difficulty to Control the Worry' },
    { id: 'blank_mind', name: 'Blank Mind' },
    { id: 'watching_danger', name: 'Watching for Signs of Danger' }
  ],
  sleep: [
    { id: 'trouble_falling_sleep', name: 'Trouble Falling Asleep' },
    { id: 'trouble_staying_sleep', name: 'Trouble Staying Asleep' },
    { id: 'waking_not_fresh', name: 'Waking up Feeling not Fresh' },
    { id: 'waking_too_early', name: 'Waking Up Too Early' }
  ]
};

export const DEPRESSION_SYMPTOMS = {
  core: [
    { id: 'fatigue', name: 'Fatigue' },
    { id: 'low_appetite', name: 'No or Low Appetite' },
    { id: 'overeating', name: 'Overeating' },
    { id: 'repeated_thoughts', name: 'Repeated Thoughts' },
    { id: 'unmotivated', name: 'Unmotivated' },
    { id: 'dep_irritable', name: 'Irritable' },
    { id: 'dep_concentration', name: 'Lack of Concentration' },
    { id: 'constantly_moving_talking', name: 'Constantly Moving or Talking' },
    { id: 'isolating_self', name: 'Isolating Self from Others' },
    { id: 'suicidal_thoughts', name: 'Thoughts of Death or Suicide' },
    { id: 'feeling_hopeless', name: 'Feeling Hopeless' },
    { id: 'feeling_worthless', name: 'Feeling Worthless' },
    { id: 'indecisive', name: 'Indecisive' }
  ]
};
 
export const ADULT_CHEV_SYMPTOMS = {
  depression: [
    { id: 'constant_sadness', name: 'Constant sadness/depressed mood' },
    { id: 'difficulty_falling_asleep', name: 'Difficulty falling asleep' },
    { id: 'early_morning_awakening', name: 'Early morning awakening' },
    { id: 'waking_middle_night', name: 'Waking during the middle of the night' },
    { id: 'increased_sleep', name: 'Increased sleep' },
    { id: 'decreased_enjoyment', name: 'Decreased enjoyment in formerly pleasurable activities' },
    { id: 'feelings_of_guilt', name: 'Feelings of guilt' },
    { id: 'low_self_esteem', name: 'Low self-esteem' },
    { id: 'feelings_of_helplessness', name: 'Feelings of helplessness' },
    { id: 'feelings_of_hopelessness', name: 'Feelings of hopelessness' },
    { id: 'fatigued_low_energy', name: 'Fatigued/low energy' },
    { id: 'decreased_concentration', name: 'Decreased concentration' },
    { id: 'indecisiveness_slowed_thinking', name: 'Indecisiveness/slowed thinking' },
    { id: 'appetite_up_down', name: 'Appetite up/down' },
    { id: 'weight_up_down', name: 'Weight up/down' },
    { id: 'crying_spells', name: 'Crying spells' },
    { id: 'suicidal_thoughts_adult', name: 'Suicidal thoughts' },
    { id: 'attempts_to_hurt_self', name: 'Attempts to hurt self/cutting on self' },
    { id: 'diminished_sex_drive', name: 'Diminished sex drive' },
    { id: 'tendency_to_isolate', name: 'Tendency to isolate' },
    { id: 'needing_others_excessively', name: 'Needing to be with others excessively' },
    { id: 'difficulty_relationships', name: 'Difficulty with relationships (spouse, children, co-workers)' },
    { id: 'decreased_effectiveness', name: 'Decreased effectiveness at work/home' },
    { id: 'overeating_binge_eating', name: 'Overeating/Binge eating' },
    { id: 'anorexia', name: 'Anorexia' },
    { id: 'purging_food', name: 'Purging food (vomiting or laxatives)' }
  ],
  mania: [
    { id: 'dramatic_mood_swings', name: 'Dramatic mood swings' },
    { id: 'increased_energy_mania', name: 'Increased energy' },
    { id: 'feeling_elated', name: 'Feeling elated' },
    { id: 'racing_thoughts', name: 'Racing thoughts' },
    { id: 'overspending', name: 'Overspending' },
    { id: 'increased_sexual_activities', name: 'Increased sexual activities' },
    { id: 'decreased_need_sleep', name: 'Decreased need for sleep' }
  ],
  substance: [
    { id: 'alcohol_use_abuse', name: 'Alcohol use/abuse or dependency' },
    { id: 'other_drug_use', name: 'Other drug use/abuse or dependency' },
    { id: 'concerns_about_alcohol', name: 'Concerns about alcohol use' },
    { id: 'family_legal_problems_drugs', name: 'Family/legal problems due to alcohol/drugs' }
  ],
  anxiety: [
    { id: 'fear_bridges_heights', name: 'Fear of bridges/heights/social situations' },
    { id: 'feelings_of_anxiety', name: 'Feelings of anxiety' },
    { id: 'feeling_on_edge', name: 'Feeling on edge' },
    { id: 'panic_attacks', name: 'Panic attacks' },
    { id: 'trembling_shakiness', name: 'Trembling/shakiness' },
    { id: 'restlessness', name: 'Restlessness' },
    { id: 'irritability', name: 'Irritability' },
    { id: 'shortness_breath_adult', name: 'Shortness of breath' },
    { id: 'heart_palpitations_adult', name: 'Heart palpitations/chest pain' },
    { id: 'sweats', name: 'Sweats' },
    { id: 'dizziness_adult', name: 'Dizziness' },
    { id: 'nausea_abdominal_distress', name: 'Nausea/abdominal distress' },
    { id: 'headaches', name: 'Headaches' },
    { id: 'feeling_dissociated', name: 'Feeling dissociated' }
  ],
  physical: [
    { id: 'menstrual_problems', name: 'Menstrual problems/changes' },
    { id: 'urinary_problems', name: 'Urinary problems' },
    { id: 'sexual_problems', name: 'Sexual problems' },
    { id: 'unexplained_pain', name: 'Unexplained pain' },
    { id: 'other_physical_symptoms', name: 'Other physical symptoms' }
  ],
  attention: [
    { id: 'decreased_ability_focus', name: 'Decreased ability to sustain focus' },
    { id: 'difficulty_organizing_tasks', name: 'Difficulty in organizing tasks' },
    { id: 'forgetfulness', name: 'Forgetfulness' },
    { id: 'distractibility', name: 'Distractibility' },
    { id: 'feeling_hyper', name: 'Feeling “hyper”, restless or wound up' },
    { id: 'impulsive', name: 'Impulsive' }
  ],
  trauma: [
    { id: 'amnesia', name: 'Amnesia' },
    { id: 'feelings_of_numbness', name: 'Feelings of numbness' },
    { id: 'nightmares', name: 'Nightmares' }
  ],
  psychosis: [
    { id: 'bizarre_unusual_experiences', name: 'Bizarre/unusual experiences' },
    { id: 'hearing_seeing_things', name: 'Hearing/seeing things others do not' },
    { id: 'repetitive_bothersome_thoughts', name: 'Repetitive bothersome thoughts' },
    { id: 'repetitive_behaviors', name: 'Repetitive behaviors/compulsions' }
  ],
  anger: [
    { id: 'difficulty_control_anger', name: 'Difficulty with control of anger' },
    { id: 'homicidal_thoughts', name: 'Homicidal thoughts/hurting others' },
    { id: 'attempts_to_hurt_others', name: 'Attempts to hurt others' },
    { id: 'have_actually_hurt_others', name: 'Have actually hurt others' }
  ]
};

export const SADNESS_LEVELS = ['None', 'Low', 'Medium', 'High'];

export const REMEDIES_AND_RESOURCES: Record<string, { title: string; desc: string; link?: string }> = {
  dizziness: { title: 'Grounding Technique (5-4-3-2-1)', desc: 'Acknowledge 5 things you see, 4 you can touch, 3 hear, 2 smell, 1 taste to ease anxiety-induced vertigo.' },
  tense_muscles: { title: 'Progressive Muscle Relaxation', desc: 'Tense each muscle group for 5 seconds, then release slowly. Start from toes up to your forehead.' },
  fear: { title: 'Cognitive Reframing', desc: 'Write down the fearful expectation. Identify the absolute worst outcome, the best outcome, and the most likely realistic outcome.' },
  panic: { title: 'Box Breathing Cycle', desc: 'Inhale for 4s, hold for 4s, exhale for 4s, hold empty for 4s. Repeat 5 times to rest the nervous system.' },
  trouble_falling_sleep: { title: 'Sleep Hygiene & Blue Light Cut', desc: 'Avoid screens for 1 hour before sleep. Keep your bedroom below 68°F (20°C) and completely dark.' },
  fatigue: { title: 'Energy Pacing Strategy', desc: 'Schedule brief 10-minute restorative breaks throughout the day. Honor current limits without guilt.' },
  feeling_hopeless: { title: 'Micro-Goal Setting', desc: 'Focus strictly on the next 1 hour. Name one small action (e.g. drinking water, opening a window).' },
  suicidal_thoughts: { title: 'Immediate Supportive Access', desc: 'Call or text 988 (National Suicide & Crisis Lifeline) available 24/7 for safe support.', link: 'https://988lifeline.org' },
  isolating_self: { title: 'Micro-Social Connection', desc: 'Send a simple non-demanding message to a friend, or spend 15 minutes in a public space like a cafe.' },
  blank_mind: { title: 'Tactile Anchoring', desc: 'Hold an ice cube or touch a textured surface. This triggers physical sensory feedback to reconnect paths.' }
};

export const SEED_ENTRIES: TrackerEntry[] = [
  {
    id: 'seed-anxiety-1',
    createdAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
    patientName: 'Jane Doe',
    trackerType: 'anxiety',
    weekStart: '2026-05-18',
    weekEnd: '2026-05-24',
    periodLength: 7,
    ratings: {
      dizziness: [1, 2, 0, 1, 0, 0, 0],
      nausea: [0, 1, 0, 0, 0, 0, 0],
      tense_muscles: [3, 4, 3, 2, 3, 1, 1],
      cold_hands_feet: [2, 2, 1, 0, 1, 0, 0],
      unable_stay_calm: [3, 3, 2, 1, 2, 1, 0],
      sweaty_hands_feet: [2, 3, 1, 0, 2, 0, 0],
      shortness_breath: [1, 2, 0, 0, 1, 0, 0],
      heart_palpitations: [2, 3, 0, 0, 1, 0, 0],
      numbness_tingling: [0, 1, 0, 0, 0, 0, 0],
      fear: [2, 3, 2, 1, 1, 0, 1],
      irritability: [3, 2, 3, 1, 2, 0, 1],
      panic: [1, 3, 0, 0, 1, 0, 0],
      anticipating_worst: [4, 4, 3, 2, 3, 1, 2],
      apprehension_dread: [3, 3, 2, 1, 2, 1, 1],
      trouble_concentrating: [3, 3, 2, 2, 2, 1, 0],
      difficulty_control_worry: [4, 3, 3, 2, 2, 1, 1],
      blank_mind: [2, 2, 1, 1, 0, 0, 0],
      watching_danger: [2, 3, 2, 1, 1, 0, 0],
      trouble_falling_sleep: [3, 4, 3, 2, 2, 1, 1],
      trouble_staying_sleep: [2, 3, 2, 1, 1, 1, 2],
      waking_not_fresh: [4, 4, 3, 2, 3, 1, 1],
      waking_too_early: [3, 3, 2, 1, 2, 1, 2]
    },
    medicines: [
      { id: '1', name: 'Sertraline', dosage: '50mg daily' },
      { id: '2', name: 'Propranolol', dosage: '10mg as needed' }
    ]
  },
  {
    id: 'seed-depression-1',
    createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    patientName: 'Jane Doe',
    trackerType: 'depression',
    weekStart: '2026-05-25',
    weekEnd: '2026-05-31',
    periodLength: 7,
    ratings: {
      fatigue: [4, 3, 3, 2, 3, 1, 1],
      low_appetite: [2, 1, 2, 0, 1, 0, 0],
      overeating: [1, 2, 1, 1, 0, 3, 1],
      repeated_thoughts: [3, 2, 3, 2, 2, 1, 1],
      unmotivated: [4, 3, 4, 2, 3, 2, 1],
      dep_irritable: [3, 2, 2, 1, 2, 0, 0],
      dep_concentration: [3, 3, 2, 1, 2, 1, 0],
      constantly_moving_talking: [1, 0, 1, 0, 0, 1, 0],
      isolating_self: [4, 3, 3, 1, 2, 2, 1],
      suicidal_thoughts: [1, 0, 0, 0, 0, 0, 0],
      feeling_hopeless: [3, 3, 2, 1, 2, 1, 0],
      feeling_worthless: [3, 2, 2, 1, 1, 1, 1],
      indecisive: [3, 3, 2, 1, 2, 0, 0]
    },
    depressionSadness: ['Medium', 'High', 'Medium', 'Low', 'Medium', 'None', 'Low'],
    depressionSleep: [5.5, 4, 6, 7.5, 6, 8, 7.5],
    depressionWeight: 'Stable weight this week, noticed a bit of appetite loss mid-week.',
    medicines: [
      { id: '1', name: 'Sertraline', dosage: '50mg daily' }
    ]
  }
];
