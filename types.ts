export interface Medicine {
  id: string;
  name: string;
  dosage: string;
}

export interface TrackerEntry {
  id: string;
  createdAt: string;
  patientName: string;
  trackerType: 'anxiety' | 'depression' | 'both' | 'adult_symptom_checklist';
  weekStart: string; // start range
  weekEnd: string;   // end range
  ratings: Record<string, number[]>; // symptomId -> array of daily ratings (0-4)
  depressionSadness?: string[]; // array of daily feelings
  depressionSleep?: number[];   // array of daily hours
  depressionWeight?: string;    // text
  medicines: Medicine[];
  periodLength?: number; // 7, 15, or 31 days
}
