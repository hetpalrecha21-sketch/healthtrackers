import React, { useState, useEffect } from 'react';
import {
  Brain,
  Activity,
  Calendar,
  Pill,
  Trash2,
  Plus,
  History,
  Printer,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  ArrowLeft,
  CheckCircle2,
  Info,
  Clock,
  Heart,
  Menu,
  X,
  LayoutDashboard,
  ClipboardCheck,
  LineChart,
  LogOut,
  Sun,
  Moon,
  Leaf,
  Sparkles,
  Compass,
  Lock
} from 'lucide-react';

import { Medicine, TrackerEntry } from './types';
import {
  DAYS_SHORT,
  ANXIETY_SYMPTOMS,
  DEPRESSION_SYMPTOMS,
  ADULT_CHEV_SYMPTOMS,
  SADNESS_LEVELS,
  SEED_ENTRIES
} from './constants';
import AuthScreen from './components/AuthScreen';
import { SymptomReport } from './components/SymptomReport';
import { THEMES, Theme } from './theme';

// Firebase Integrations
import { collection, doc, setDoc, deleteDoc, onSnapshot } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured, handleFirestoreError, OperationType } from './lib/firebase';


// Helpers
function ThemeIcon({ name, className }: { name: string; className?: string }) {
  switch (name) {
    case 'Sun': return <Sun className={className} />;
    case 'Moon': return <Moon className={className} />;
    case 'Leaf': return <Leaf className={className} />;
    case 'Sparkles': return <Sparkles className={className} />;
    case 'Compass': return <Compass className={className} />;
    default: return <Sun className={className} />;
  }
}
function getMondayOfDate(d: Date): Date {
  const date = new Date(d);
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(date.setDate(diff));
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function formatDateString(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function App() {
  const [currentUser, setCurrentUser] = useState<{ email: string; name?: string; uid?: string; isGoogle?: boolean } | null>(null);
  const [currentScreen, setCurrentScreen] = useState<'welcome' | 'tracker' | 'report' | 'history' | 'confirmation'>('welcome');
  const [entries, setEntries] = useState<TrackerEntry[]>([]);
  const [patientName, setPatientName] = useState('');
  
  // Setup configuration variables
  const [trackerType, setTrackerType] = useState<'anxiety' | 'depression' | 'adult_symptom_checklist'>('anxiety');
  const [selectedDate, setSelectedDate] = useState<string>(formatDateString(new Date()));
  const [activeMondayDate, setActiveMondayDate] = useState<Date>(() => getMondayOfDate(new Date()));
  const [trackingPeriod, setTrackingPeriod] = useState<number>(1); // forced to 1 for daily log is normal
  const [exportPeriod, setExportPeriod] = useState<7 | 15 | 31>(7);
  const [enabledTrackers, setEnabledTrackers] = useState<{ anxiety: boolean; depression: boolean; adultChecklist: boolean }>({
    anxiety: true,
    depression: true,
    adultChecklist: true
  });
  const [onboardingStep, setOnboardingStep] = useState<'trackers' | 'instructions' | 'completed'>('completed');
  
  // Tracking inputs variables
  const [activeRatings, setActiveRatings] = useState<Record<string, number[]>>({});
  const [depressionSadness, setDepressionSadness] = useState<string[]>(['0']);
  const [depressionSleep, setDepressionSleep] = useState<number[]>([8]);
  const [depressionWeight, setDepressionWeight] = useState('');
  const [activeMedicines, setActiveMedicines] = useState<Medicine[]>([]);
  const [newMedName, setNewMedName] = useState('');
  const [newMedDosage, setNewMedDosage] = useState('');

  // UI Flow variables
  const [trackerStep, setTrackerStep] = useState(0);
  const [showMedForm, setShowMedForm] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [compiledReportEntry, setCompiledReportEntry] = useState<TrackerEntry | null>(null);
  const [activeReportId, setActiveReportId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Active Theme state
  const [activeThemeId, setActiveThemeId] = useState<string>(() => {
    return localStorage.getItem('symptom_tracker_theme') || 'clinical';
  });
  const currentTheme = THEMES[activeThemeId] || THEMES.clinical;

  const handleThemeChange = (id: string) => {
    setActiveThemeId(id);
    localStorage.setItem('symptom_tracker_theme', id);
  };

  const getDaysSinceLastChecklist = (): { days: number; dateString: string; isTooSoon: boolean } | null => {
    const checklistLogs = entries.filter(e => e.trackerType === 'adult_symptom_checklist');
    if (checklistLogs.length === 0) return null;
    const sorted = [...checklistLogs].sort((a, b) => new Date(b.weekStart + 'T00:00:00').getTime() - new Date(a.weekStart + 'T00:00:00').getTime());
    const newest = sorted[0];
    const newestDate = new Date(newest.weekStart + 'T00:00:00');
    
    // Calculate difference using calendar dates starting at midnight
    const today = new Date();
    const todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const newestMidnight = new Date(newestDate.getFullYear(), newestDate.getMonth(), newestDate.getDate());
    
    const diffTime = todayMidnight.getTime() - newestMidnight.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    return {
      days: diffDays,
      dateString: newest.weekStart,
      isTooSoon: diffDays < 15
    };
  };

  const isTrackerCompletedForSelectedDate = (type: 'anxiety' | 'depression' | 'adult_symptom_checklist'): boolean => {
    return entries.some(e => {
      if (e.weekStart !== selectedDate || e.periodLength !== 1) return false;
      return e.trackerType === type;
    });
  };

  const getNextUncompletedTracker = (): 'anxiety' | 'depression' | 'adult_symptom_checklist' | null => {
    const list: ('anxiety' | 'depression' | 'adult_symptom_checklist')[] = [];
    if (enabledTrackers.anxiety) list.push('anxiety');
    if (enabledTrackers.depression) list.push('depression');
    if (enabledTrackers.adultChecklist !== false) list.push('adult_symptom_checklist');
    
    return list.find(type => type !== trackerType && !isTrackerCompletedForSelectedDate(type)) || null;
  };

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [currentScreen]);

  // Sync selected dashboard trackers based on active account
  useEffect(() => {
    if (currentUser) {
      const key = 'symptom_tracker_enabled_trackers_' + currentUser.email;
      const stored = localStorage.getItem(key);
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          const withDefaults = {
            anxiety: parsed.anxiety !== false,
            depression: parsed.depression !== false,
            adultChecklist: parsed.adultChecklist !== false
          };
          setEnabledTrackers(withDefaults);
          
          if (!withDefaults.anxiety && trackerType !== 'depression') {
            setTrackerType('depression');
          } else if (!withDefaults.depression && trackerType !== 'anxiety') {
            setTrackerType('anxiety');
          }
        } catch (e) {
          console.error(e);
        }
      } else {
        setEnabledTrackers({ anxiety: true, depression: true, adultChecklist: true });
      }
    }
  }, [currentUser]);

  // Auth synchronization
  useEffect(() => {
    const sessionUser = localStorage.getItem('symptom_tracker_active_user');
    if (sessionUser) {
      try {
        const parsed = JSON.parse(sessionUser);
        setCurrentUser(parsed);
        setPatientName(parsed.name || '');
        
        // Retrieve onboarding status
        const onboardingKey = 'symptom_tracker_onboarding_completed_' + parsed.email;
        const completed = localStorage.getItem(onboardingKey) === 'true';
        if (!completed) {
          setOnboardingStep('trackers');
        } else {
          setOnboardingStep('completed');
        }
      } catch (e) {
        console.error('Session parsing error: ', e);
      }
    }
  }, []);

  // Sync isolated user database block (dynamic Cloud Firestore or local fallback)
  useEffect(() => {
    if (!currentUser) {
      setEntries([]);
      return;
    }

    if (currentUser.isGoogle && isFirebaseConfigured && currentUser.uid) {
      const parentUserPath = `users/${currentUser.uid}`;
      const entriesPath = `${parentUserPath}/entries`;
      
      const unsubscribe = onSnapshot(
        collection(db, entriesPath),
        (snapshot) => {
          const list: TrackerEntry[] = [];
          snapshot.forEach((doc) => {
            list.push(doc.data() as TrackerEntry);
          });
          list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          setEntries(list);
        },
        (error) => {
          console.error('Firestore real-time subscription error:', error);
          handleFirestoreError(error, OperationType.GET, entriesPath);
        }
      );
      
      return () => unsubscribe();
    } else {
      const userEntriesKey = 'symptom_tracker_entries_' + currentUser.email;
      const storedEntries = localStorage.getItem(userEntriesKey);

      if (storedEntries) {
        try {
          setEntries(JSON.parse(storedEntries));
        } catch (e) {
          console.error('Error loading stored logs: ', e);
          const userSeeds = SEED_ENTRIES.map(se => ({ ...se, patientName: currentUser.name || 'Anonymous' }));
          setEntries(userSeeds);
          localStorage.setItem(userEntriesKey, JSON.stringify(userSeeds));
        }
      } else {
        const userSeeds = SEED_ENTRIES.map(se => ({ ...se, patientName: currentUser.name || 'Anonymous' }));
        setEntries(userSeeds);
        localStorage.setItem(userEntriesKey, JSON.stringify(userSeeds));
      }
    }
  }, [currentUser]);

  const handleDateSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (val) {
      setSelectedDate(val);
      const parsed = new Date(val + 'T00:00:00');
      setActiveMondayDate(getMondayOfDate(parsed));
    }
  };

  const handleNameChange = (val: string) => {
    setPatientName(val);
    if (currentUser) {
      const updatedUser = { ...currentUser, name: val };
      setCurrentUser(updatedUser);
      localStorage.setItem('symptom_tracker_active_user', JSON.stringify(updatedUser));
      const storedUsersRaw = localStorage.getItem('symptom_tracker_users');
      if (storedUsersRaw) {
        const users = JSON.parse(storedUsersRaw);
        if (users[currentUser.email]) {
          users[currentUser.email].name = val;
          localStorage.setItem('symptom_tracker_users', JSON.stringify(users));
        }
      }
    }
  };

  const handleLoginSuccess = async (user: { name: string; email: string; uid?: string; isGoogle?: boolean }) => {
    setCurrentUser(user);
    setPatientName(user.name || '');
    localStorage.setItem('symptom_tracker_active_user', JSON.stringify(user));
    
    // Check if onboarding is completed for this user
    const onboardingKey = 'symptom_tracker_onboarding_completed_' + user.email;
    const completed = localStorage.getItem(onboardingKey) === 'true';
    if (!completed) {
      setOnboardingStep('trackers');
    } else {
      setOnboardingStep('completed');
    }
    
    // Merge any existing local logs into Google Cloud when logging in with Google
    if (user.isGoogle && isFirebaseConfigured && user.uid) {
      const localKey = 'symptom_tracker_entries_' + user.email;
      const localLogsRaw = localStorage.getItem(localKey);
      if (localLogsRaw) {
        try {
          const localLogs = JSON.parse(localLogsRaw);
          if (Array.isArray(localLogs)) {
            for (const entry of localLogs) {
              const entryPath = `users/${user.uid}/entries/${entry.id}`;
              await setDoc(doc(db, entryPath), {
                ...entry,
                uid: user.uid
              });
            }
          }
          console.log('Successfully merged local logs into Firebase Cloud!');
        } catch (err) {
          console.error('Failed to merge local logs into Firebase Cloud:', err);
        }
      }
    }
  };

  const handleSignOut = async () => {
    if (currentUser?.isGoogle && isFirebaseConfigured) {
      try {
        const { signOut: firebaseSignOut } = await import('firebase/auth');
        await firebaseSignOut(auth);
      } catch (error) {
        console.error('Firebase sign out error:', error);
      }
    }
    localStorage.removeItem('symptom_tracker_active_user');
    setCurrentUser(null);
  };

  // Medicine functions
  const addMedicine = () => {
    if (newMedName.trim() && newMedDosage.trim()) {
      const med: Medicine = {
        id: Math.random().toString(36).substring(2, 9),
        name: newMedName.trim(),
        dosage: newMedDosage.trim()
      };
      setActiveMedicines(prev => [...prev, med]);
      setNewMedName('');
      setNewMedDosage('');
    }
  };

  const removeMedicine = (id: string) => {
    setActiveMedicines(prev => prev.filter(m => m.id !== id));
  };

  // Check-in handlers
  const handleRatingChange = (symptomId: string, dayIdx: number, rating: number) => {
    setActiveRatings(prev => ({
      ...prev,
      [symptomId]: [rating]
    }));
  };

  const getStepsForTracker = () => {
    const steps: { name: string; type: string; items?: any[] }[] = [];
    
    if (trackerType === 'anxiety' || trackerType === 'both') {
      steps.push({ name: 'Physical Anxiety Symptoms', type: 'anxiety_physical', items: ANXIETY_SYMPTOMS.physical });
      steps.push({ name: 'Emotional Anxiety Symptoms', type: 'anxiety_emotional', items: ANXIETY_SYMPTOMS.emotional });
      steps.push({ name: 'Sleep Anxiety Symptoms', type: 'anxiety_sleep', items: ANXIETY_SYMPTOMS.sleep });
    }
    
    if (trackerType === 'depression' || trackerType === 'both') {
      steps.push({ name: 'Mood & Energy Indicators', type: 'depression_core', items: DEPRESSION_SYMPTOMS.core });
      steps.push({ name: 'Physiological Modifiers', type: 'depression_extra' });
    }

    if (trackerType === 'adult_symptom_checklist') {
      steps.push({ name: 'Adult Checklist — Depression / Mood Symptoms', type: 'adult_depression', items: ADULT_CHEV_SYMPTOMS.depression });
      steps.push({ name: 'Adult Checklist — Mania / Elevated Mood Symptoms', type: 'adult_mania', items: ADULT_CHEV_SYMPTOMS.mania });
      steps.push({ name: 'Adult Checklist — Substance Use Symptoms', type: 'adult_substance', items: ADULT_CHEV_SYMPTOMS.substance });
      steps.push({ name: 'Adult Checklist — Anxiety Symptoms', type: 'adult_anxiety', items: ADULT_CHEV_SYMPTOMS.anxiety });
      steps.push({ name: 'Adult Checklist — Physical / Health Symptoms', type: 'adult_physical', items: ADULT_CHEV_SYMPTOMS.physical });
      steps.push({ name: 'Adult Checklist — Attention / Hyperactivity Symptoms', type: 'adult_attention', items: ADULT_CHEV_SYMPTOMS.attention });
      steps.push({ name: 'Adult Checklist — Trauma / Dissociation Symptoms', type: 'adult_trauma', items: ADULT_CHEV_SYMPTOMS.trauma });
      steps.push({ name: 'Adult Checklist — Psychosis / OCD Symptoms', type: 'adult_psychosis', items: ADULT_CHEV_SYMPTOMS.psychosis });
      steps.push({ name: 'Adult Checklist — Anger / Harm Symptoms', type: 'adult_anger', items: ADULT_CHEV_SYMPTOMS.anger });
    }
    
    steps.push({ name: 'Medicines & Dosages', type: 'medicines' });
    return steps;
  };

  const startNewTracker = (typeOverride?: 'anxiety' | 'depression' | 'adult_symptom_checklist') => {
    const activeType = typeOverride || trackerType;
    if (typeOverride) {
      setTrackerType(typeOverride);
    }

    const nameToUse = patientName.trim() || currentUser?.name || 'Anonymous';
    if (!nameToUse.trim()) {
      alert('Please fill in your name before launching the tracker.');
      return;
    }

    const existingDateRecord = entries.find(e => e.weekStart === selectedDate && e.periodLength === 1 && e.trackerType === activeType);
    
    let defaultMeds: Medicine[] = [];
    if (entries.length > 0) {
      const sorted = [...entries].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      defaultMeds = sorted[0].medicines || [];
    }

    setActiveMedicines((existingDateRecord?.medicines || defaultMeds).map(m => ({ ...m, id: Math.random().toString(36).substring(2, 9) })));

    const initialRatings: Record<string, number[]> = {};
    const hasAnxiety = activeType === 'anxiety' || activeType === 'both';
    const hasDepression = activeType === 'depression' || activeType === 'both';
    const hasAdultChecklist = activeType === 'adult_symptom_checklist';

    if (hasAnxiety) {
      [...ANXIETY_SYMPTOMS.physical, ...ANXIETY_SYMPTOMS.emotional, ...ANXIETY_SYMPTOMS.sleep].forEach(sym => {
        const oldScore = existingDateRecord?.ratings?.[sym.id]?.[0] ?? 0;
        initialRatings[sym.id] = [oldScore];
      });
    }
    if (hasDepression) {
      DEPRESSION_SYMPTOMS.core.forEach(sym => {
        const oldScore = existingDateRecord?.ratings?.[sym.id]?.[0] ?? 0;
        initialRatings[sym.id] = [oldScore];
      });
      
      const oldSadnessStrOrNum = existingDateRecord?.depressionSadness?.[0] ?? '0';
      const oldSleep = existingDateRecord?.depressionSleep?.[0] ?? 8;
      
      setDepressionSadness([oldSadnessStrOrNum]);
      setDepressionSleep([oldSleep]);
      setDepressionWeight(existingDateRecord?.depressionWeight ?? '');
    }
    if (hasAdultChecklist) {
      Object.values(ADULT_CHEV_SYMPTOMS).forEach(categoryList => {
        categoryList.forEach(sym => {
          const oldScore = existingDateRecord?.ratings?.[sym.id]?.[0] ?? 0;
          initialRatings[sym.id] = [oldScore];
        });
      });
    }

    setActiveRatings(initialRatings);
    setTrackerStep(0);
    setShowMedForm(false);
    
    const parsedDate = new Date(selectedDate + 'T00:00:00');
    setActiveMondayDate(parsedDate);
    setCurrentScreen('tracker');
  };

  const submitTracker = () => {
    const formattedSelectedDate = formatDateString(activeMondayDate);

    const savedRatings: Record<string, number[]> = {};
    Object.keys(activeRatings).forEach(symId => {
      savedRatings[symId] = [activeRatings[symId]?.[0] ?? 0];
    });

    const newEntry: TrackerEntry = {
      id: 'entry-' + Math.random().toString(36).substring(2, 9),
      createdAt: new Date().toISOString(),
      patientName: patientName.trim() || currentUser?.name || 'Anonymous',
      trackerType,
      weekStart: formattedSelectedDate,
      weekEnd: formattedSelectedDate,
      ratings: savedRatings,
      medicines: activeMedicines,
      periodLength: 1, // forced to 1 for daily log
      ...((trackerType === 'depression' || trackerType === 'both') ? {
        depressionSadness: [depressionSadness[0] || '0'],
        depressionSleep: [depressionSleep[0] ?? 8],
        depressionWeight: depressionWeight.trim()
      } : {})
    };

    const updatedEntries = entries.filter(
      item => !(item.weekStart === formattedSelectedDate && item.periodLength === 1 && item.trackerType === trackerType)
    );

    const finalEntries = [newEntry, ...updatedEntries];
    setEntries(finalEntries);

    if (currentUser) {
      localStorage.setItem('symptom_tracker_entries_' + currentUser.email, JSON.stringify(finalEntries));

      if (currentUser.isGoogle && isFirebaseConfigured && currentUser.uid) {
        const entryPath = `users/${currentUser.uid}/entries/${newEntry.id}`;
        setDoc(doc(db, entryPath), {
          ...newEntry,
          uid: currentUser.uid
        }).catch(err => {
          handleFirestoreError(err, OperationType.CREATE, entryPath);
        });

        // Synchronously match overwritten records in Firestore
        entries.forEach(oldItem => {
          if (oldItem.weekStart === formattedSelectedDate && oldItem.periodLength === 1 && oldItem.trackerType === trackerType) {
            const oldPath = `users/${currentUser.uid}/entries/${oldItem.id}`;
            deleteDoc(doc(db, oldPath)).catch(err => {
              console.error('Failed to clear overwritten Firestore entry:', err);
            });
          }
        });
      }
    }

    setCompiledReportEntry(null);
    setActiveReportId(newEntry.id);
    setCurrentScreen('confirmation');
  };

  const deleteEntry = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const remaining = entries.filter(item => item.id !== id);
    setEntries(remaining);
    if (currentUser) {
      localStorage.setItem('symptom_tracker_entries_' + currentUser.email, JSON.stringify(remaining));

      if (currentUser.isGoogle && isFirebaseConfigured && currentUser.uid) {
        const entryPath = `users/${currentUser.uid}/entries/${id}`;
        deleteDoc(doc(db, entryPath)).catch(err => {
          handleFirestoreError(err, OperationType.DELETE, entryPath);
        });
      }
    }
    if (activeReportId === id) {
      setActiveReportId(null);
    }
  };

  // Compile individual daily logs into a cohesive multi-day practitioner report
  const compileExportedReport = (period: number) => {
    const today = new Date();
    const dateObjs: Date[] = [];
    for (let i = period - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      dateObjs.push(d);
    }
    const dateStrings = dateObjs.map(d => formatDateString(d));

    const compiledRatings: Record<string, number[]> = {};
    const compiledSadness: string[] = Array(period).fill('0');
    const compiledSleep: number[] = Array(period).fill(8);
    const compiledMeds: Medicine[] = [];
    const weightNotes: string[] = [];

    const currentActiveEntry = compiledReportEntry || entries.find(e => e.id === activeReportId);
    const type = currentActiveEntry?.trackerType || trackerType;
    const hasAnxiety = type === 'anxiety' || type === 'both';
    const hasDepression = type === 'depression' || type === 'both';
    const hasAdultChecklist = type === 'adult_symptom_checklist';

    const symptomsToInclude = [
      ...(hasAnxiety ? [...ANXIETY_SYMPTOMS.physical, ...ANXIETY_SYMPTOMS.emotional, ...ANXIETY_SYMPTOMS.sleep] : []),
      ...(hasDepression ? DEPRESSION_SYMPTOMS.core : []),
      ...(hasAdultChecklist ? Object.values(ADULT_CHEV_SYMPTOMS).flat() : [])
    ];

    symptomsToInclude.forEach(s => {
      compiledRatings[s.id] = Array(period).fill(0);
    });

    dateStrings.forEach((dateStr, dIdx) => {
      const matchingEntries = entries.filter(log => {
        if (log.periodLength && log.periodLength > 1) {
          const start = log.weekStart;
          const end = log.weekEnd;
          return dateStr >= start && dateStr <= end;
        } else {
          return log.weekStart === dateStr;
        }
      });

      matchingEntries.forEach(log => {
        let sourceDayIdx = 0;
        if (log.periodLength && log.periodLength > 1) {
          const startD = new Date(log.weekStart + 'T00:00:00');
          const targetD = new Date(dateStr + 'T00:00:00');
          sourceDayIdx = Math.round((targetD.getTime() - startD.getTime()) / (1000 * 60 * 60 * 24));
        }

        Object.keys(log.ratings).forEach(symptomId => {
          const val = log.ratings[symptomId]?.[sourceDayIdx] || 0;
          if (compiledRatings[symptomId]) {
            compiledRatings[symptomId][dIdx] = val;
          }
        });

        if (log.depressionSleep && log.depressionSleep[sourceDayIdx] !== undefined) {
          compiledSleep[dIdx] = log.depressionSleep[sourceDayIdx];
        }

        if (log.depressionSadness && log.depressionSadness[sourceDayIdx] !== undefined) {
          compiledSadness[dIdx] = log.depressionSadness[sourceDayIdx];
        }

        if (log.medicines) {
          log.medicines.forEach(m => {
            if (!compiledMeds.some(cm => cm.name.toLowerCase() === m.name.toLowerCase())) {
              compiledMeds.push(m);
            }
          });
        }

        if (log.depressionWeight && log.depressionWeight.trim()) {
          const note = log.depressionWeight.trim();
          if (!weightNotes.includes(note)) {
            weightNotes.push(note);
          }
        }
      });
    });

    return {
      id: 'compiled-report',
      createdAt: new Date().toISOString(),
      patientName: patientName || currentUser?.name || 'Anonymous',
      trackerType: (hasAnxiety && hasDepression) ? 'both' : hasDepression ? 'depression' : 'anxiety',
      weekStart: dateStrings[0],
      weekEnd: dateStrings[dateStrings.length - 1],
      ratings: compiledRatings,
      depressionSadness: compiledSadness,
      depressionSleep: compiledSleep,
      depressionWeight: weightNotes.join('; '),
      medicines: compiledMeds,
      periodLength: period
    } as TrackerEntry;
  };

  if (!currentUser) {
    return <AuthScreen onLoginSuccess={handleLoginSuccess} />;
  }

  if (onboardingStep !== 'completed') {
    return (
      <div className={`min-h-screen flex items-center justify-center p-4 md:p-8 font-sans transition-colors duration-350 ${currentTheme.bgApp}`}>
        <div className={`w-full max-w-xl rounded-2xl p-6 md:p-8 border shadow-xl transition-all duration-300 ${currentTheme.bgCard} ${currentTheme.borderCard} animate-fade-in`}>
          <div className="flex items-center justify-between mb-6 pb-4 border-b">
            <div className="flex items-center gap-2">
              <Brain className={`w-5 h-5 ${currentTheme.isDark ? 'text-teal-400' : 'text-teal-605'}`} />
              <span className={`text-[10px] font-black uppercase tracking-wider ${currentTheme.textSecondary}`}>
                Welcome to Symptom Portal
              </span>
            </div>
            <span className={`text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full ${currentTheme.bgSubCard} ${currentTheme.textSecondary}`}>
              {onboardingStep === 'trackers' ? 'Step 1 of 2' : 'Step 2 of 2'}
            </span>
          </div>

          {onboardingStep === 'trackers' ? (
            <div className="flex flex-col gap-5">
              <div className="flex flex-col gap-1.5">
                <h2 className={`text-base font-black tracking-tight leading-none ${currentTheme.textPrimary}`}>
                  Select Your Daily Trackers
                </h2>
                <p className={`text-[11px] leading-relaxed ${currentTheme.textSecondary}`}>
                  Choose the symptom inventories you want active on your dashboard. You can customize this preference anytime using the right drawer menu panel.
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <div 
                  onClick={() => setEnabledTrackers(prev => ({ ...prev, anxiety: !prev.anxiety }))}
                  className={`border rounded-xl p-4 cursor-pointer transition-all duration-200 flex items-start gap-3 w-full text-left bg-transparent ${
                    enabledTrackers.anxiety 
                      ? 'border-teal-500/50 bg-teal-500/5 ring-1 ring-teal-500/35' 
                      : `${currentTheme.borderCard} hover:${currentTheme.bgSubCard}`
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={enabledTrackers.anxiety}
                    onChange={() => {}} 
                    className="w-4.5 h-4.5 rounded text-teal-600 focus:ring-teal-500 accent-teal-600 cursor-pointer mt-0.5 shrink-0"
                  />
                  <div className="flex-grow">
                    <h3 className={`text-xs font-black uppercase tracking-wider ${currentTheme.textPrimary}`}>
                      Anxiety Symptom Tracker
                    </h3>
                    <p className={`text-[10px] font-semibold mt-1 leading-relaxed ${currentTheme.textSecondary}`}>
                      Covers somatic tensions, fear patterns, cognitive worry, acute panic episodes, and sensory markers.
                    </p>
                  </div>
                </div>

                <div 
                  onClick={() => setEnabledTrackers(prev => ({ ...prev, depression: !prev.depression }))}
                  className={`border rounded-xl p-4 cursor-pointer transition-all duration-200 flex items-start gap-3 w-full text-left bg-transparent ${
                    enabledTrackers.depression 
                      ? 'border-indigo-500/50 bg-indigo-500/5 ring-1 ring-indigo-500/35' 
                      : `${currentTheme.borderCard} hover:${currentTheme.bgSubCard}`
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={enabledTrackers.depression}
                    onChange={() => {}} 
                    className="w-4.5 h-4.5 rounded text-indigo-600 focus:ring-indigo-500 accent-indigo-600 cursor-pointer mt-0.5 shrink-0"
                  />
                  <div className="flex-grow">
                    <h3 className={`text-xs font-black uppercase tracking-wider ${currentTheme.textPrimary}`}>
                      Mood Symptom Tracker
                    </h3>
                    <p className={`text-[10px] font-semibold mt-1 leading-relaxed ${currentTheme.textSecondary}`}>
                      Covers fatigue scales, motivational deficits, daily sadness ratings, sleep hours, and weight modifiers.
                    </p>
                  </div>
                </div>

                <div 
                  onClick={() => setEnabledTrackers(prev => ({ ...prev, adultChecklist: !prev.adultChecklist }))}
                  className={`border rounded-xl p-4 cursor-pointer transition-all duration-200 flex items-start gap-3 w-full text-left bg-transparent ${
                    enabledTrackers.adultChecklist !== false
                      ? 'border-purple-500/50 bg-purple-500/5 ring-1 ring-purple-500/35' 
                      : `${currentTheme.borderCard} hover:${currentTheme.bgSubCard}`
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={enabledTrackers.adultChecklist !== false}
                    onChange={() => {}} 
                    className="w-4.5 h-4.5 rounded text-purple-605 focus:ring-purple-500 accent-purple-605 cursor-pointer mt-0.5 shrink-0"
                  />
                  <div className="flex-grow">
                    <h3 className={`text-xs font-black uppercase tracking-wider ${currentTheme.textPrimary}`}>
                      Adult Symptom Checklist
                    </h3>
                    <p className={`text-[10px] font-semibold mt-1 leading-relaxed ${currentTheme.textSecondary}`}>
                      Covers clinical markers including psychosis experiences, sleep disruptions, ADHD, trauma indices, and harm indicators.
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                id="btn-onboarding-next"
                onClick={() => {
                  if (!enabledTrackers.anxiety && !enabledTrackers.depression && !enabledTrackers.adultChecklist) {
                    alert('Please select at least one core tracker to proceed.');
                    return;
                  }
                  localStorage.setItem('symptom_tracker_enabled_trackers_' + currentUser.email, JSON.stringify(enabledTrackers));
                  setOnboardingStep('instructions');
                }}
                className={`w-full py-3 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 mt-2 cursor-pointer transition-all active:scale-[0.98] ${currentTheme.btnPrimary} ${currentTheme.btnPrimaryText}`}
              >
                <span>Continue to Instructions</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              <div className="flex flex-col gap-1.5">
                <h2 className={`text-base font-black tracking-tight leading-none ${currentTheme.textPrimary}`}>
                  How the App Works
                </h2>
                <p className={`text-[11px] leading-relaxed ${currentTheme.textSecondary}`}>
                  Please review these brief clinical instructions for accessing and utilizing the symptom tracking metrics.
                </p>
              </div>

              <div className="flex flex-col gap-3.5 max-h-[290px] overflow-y-auto pr-1 custom-scrollbar">
                <div className={`p-3.5 rounded-xl border flex items-start gap-3 ${currentTheme.bgSubCard} ${currentTheme.borderCard}`}>
                  <div className="p-2 bg-rose-500/10 text-rose-605 dark:text-rose-400 rounded-lg shrink-0">
                    <ClipboardCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className={`text-xs font-black uppercase tracking-wider leading-none mb-1.5 ${currentTheme.textPrimary}`}>
                      1. Keep Daily Logs
                    </h4>
                    <p className={`text-[10px] font-semibold leading-relaxed ${currentTheme.textSecondary}`}>
                      Complete assessments for active checklists. Taking daily logs maximizes statistical accuracy.
                    </p>
                  </div>
                </div>

                <div className={`p-3.5 rounded-xl border flex items-start gap-3 ${currentTheme.bgSubCard} ${currentTheme.borderCard}`}>
                  <div className="p-2 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-lg shrink-0">
                    <LineChart className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className={`text-xs font-black uppercase tracking-wider leading-none mb-1.5 ${currentTheme.textPrimary}`}>
                      2. Generate Patient Reports
                    </h4>
                    <p className={`text-[10px] font-semibold leading-relaxed ${currentTheme.textSecondary}`}>
                      The dashboard automatically models your inputs. Track 7, 15, or 31 day aggregate ratings, view somatic alerts, and print clean reports for physical consultation.
                    </p>
                  </div>
                </div>

                <div className={`p-3.5 rounded-xl border flex items-start gap-3 ${currentTheme.bgSubCard} ${currentTheme.borderCard}`}>
                  <div className="p-2 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-lg shrink-0">
                    <Activity className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className={`text-xs font-black uppercase tracking-wider leading-none mb-1.5 ${currentTheme.textPrimary}`}>
                      3. Dynamic Workspace Styling
                    </h4>
                    <p className={`text-[10px] font-semibold leading-relaxed ${currentTheme.textSecondary}`}>
                      Change visual environments easily. Look for the color circles next to the top right menu to switch between clinical light, classic dark, and retro/natural themes.
                    </p>
                  </div>
                </div>

                <div className={`p-3.5 rounded-xl border flex items-start gap-3 ${currentTheme.bgSubCard} ${currentTheme.borderCard}`}>
                  <div className="p-2 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-lg shrink-0">
                    <Lock className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className={`text-xs font-black uppercase tracking-wider leading-none mb-1.5 ${currentTheme.textPrimary}`}>
                      4. Secure Cloud Storage
                    </h4>
                    <p className={`text-[10px] font-semibold leading-relaxed ${currentTheme.textSecondary}`}>
                      Data stores are placed safely within your local client workspace. Back up and sync parameters on Google Auth Cloud firestore automatically if authenticated.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3.5 mt-2">
                <button
                  type="button"
                  id="btn-onboarding-back"
                  onClick={() => setOnboardingStep('trackers')}
                  className={`flex-1 py-3 px-4 rounded-xl font-bold text-xs border cursor-pointer transition-all ${currentTheme.btnSecondary}`}
                >
                  Back
                </button>
                <button
                  type="button"
                  id="btn-onboarding-finish"
                  onClick={() => {
                    const key = 'symptom_tracker_onboarding_completed_' + currentUser.email;
                    localStorage.setItem(key, 'true');
                    setOnboardingStep('completed');
                    setCurrentScreen('welcome');
                  }}
                  className={`flex-[2] py-3 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98] ${currentTheme.btnPrimary} ${currentTheme.btnPrimaryText}`}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Enter Dashboard</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  const reportEntry = compiledReportEntry || entries.find(x => x.id === activeReportId) || entries[0];
  const reportLength = reportEntry ? (reportEntry.periodLength || 1) : 1;

  return (
    <div id="app-root" className={`min-h-screen flex flex-col font-sans transition-colors duration-300 print:bg-white print:text-black ${currentTheme.bgApp}`}>
      
      {/* ==========================================
          HEADER: Only a hamburger menu in top right & back arrow
          ========================================== */}
      <header className={`sticky top-0 z-30 flex items-center justify-between px-4 py-3 no-print select-none h-[56px] shadow-xs border-b transition-colors duration-300 ${currentTheme.bgCard} ${currentTheme.borderCard}`}>
        <div className="flex items-center gap-3">
          {currentScreen !== 'welcome' && (
            <button
              id="header-back-arrow"
              onClick={() => {
                if (currentScreen === 'tracker') {
                  if (trackerStep > 0) {
                    setTrackerStep(prev => prev - 1);
                  } else {
                    setCurrentScreen('welcome');
                  }
                } else {
                  setCurrentScreen('welcome');
                }
              }}
              className={`p-1.5 rounded-xl transition-colors cursor-pointer ${currentTheme.isDark ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-105 text-slate-600'}`}
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          
          <span className={`text-xs font-black uppercase tracking-wider font-sans ${currentTheme.textPrimary}`}>
            {currentScreen === 'welcome' && 'Patient Dashboard'}
            {currentScreen === 'tracker' && 'Active Logs Sheet'}
            {currentScreen === 'report' && 'Symptom Reports'}
            {currentScreen === 'history' && 'Past Logs Archive'}
            {currentScreen === 'confirmation' && 'Saved'}
          </span>
        </div>

        <div className="flex items-center gap-4">
          {/* Quick circular visual themes beside hamburger menu button */}
          <div className="flex items-center gap-2">
            {Object.values(THEMES).map((t) => {
              const isSelected = activeThemeId === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => handleThemeChange(t.id)}
                  title={t.name}
                  className={`w-4.5 h-4.5 rounded-full cursor-pointer transition-all border ${t.accentColor} ${
                    isSelected
                      ? 'ring-2 ring-slate-400 dark:ring-slate-500 scale-120 shadow-xs'
                      : 'opacity-65 hover:opacity-100 hover:scale-110 border-slate-350 dark:border-slate-500'
                  }`}
                />
              );
            })}
          </div>

          {/* Pinned Hamburger Menu */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className={`p-1.5 border rounded-xl transition-all cursor-pointer ${
              currentTheme.isDark 
                ? 'border-slate-700 text-slate-300 hover:bg-slate-800' 
                : 'border-slate-205 text-slate-600 hover:bg-slate-50 hover:border-slate-300'
            }`}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* ==========================================
          RIGHT DRAWER OVERLAY: Moves menu to the right
          ========================================== */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 no-print" onClick={() => setMobileMenuOpen(false)}>
          <div 
            className={`w-64 h-full ml-auto flex flex-col justify-between p-5 animate-slide-in relative border-l shadow-xl transition-all duration-300 ${currentTheme.bgCard} ${currentTheme.borderCard}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex-1 overflow-y-auto max-h-[calc(100vh-120px)] pr-1 mb-4 custom-scrollbar">
              <div className={`flex items-center justify-between pb-4 border-b mb-5 ${currentTheme.divider}`}>
                <div className="flex items-center gap-2.5">
                  <div className={`p-1.5 rounded-lg flex items-center justify-center ${currentTheme.isDark ? 'bg-slate-800 text-slate-100' : 'bg-slate-800 text-white'}`}>
                    <Heart className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className={`text-xs font-black uppercase leading-none font-sans ${currentTheme.textPrimary}`}>Menu Panel</h2>
                    <span className={`text-[8px] font-bold uppercase tracking-wider block mt-1 ${currentTheme.textTertiary}`}>Symptom Tracker</span>
                  </div>
                </div>
                <button 
                  onClick={() => setMobileMenuOpen(false)}
                  className={`p-1 cursor-pointer transition-colors ${currentTheme.textTertiary} hover:${currentTheme.textPrimary}`}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Patient Demographics Inside Drawer */}
              <div className={`border p-3 rounded-xl mb-5 transition-colors duration-300 ${currentTheme.bgSubCard} ${currentTheme.borderCard}`}>
                <p className={`text-[10px] font-black leading-tight truncate ${currentTheme.textPrimary}`}>{currentUser?.name || patientName || 'Set Name Below'}</p>
                <p className={`text-[8px] font-semibold truncate mt-1 leading-none ${currentTheme.textTertiary}`}>{currentUser?.email}</p>
              </div>

              {/* Navigation Actions */}
              <div className="flex flex-col gap-1.5 mb-5">
                <button
                  onClick={() => {
                    setCurrentScreen('welcome');
                    setMobileMenuOpen(false);
                  }}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                    currentScreen === 'welcome'
                      ? `${currentTheme.btnPrimary} ${currentTheme.btnPrimaryText}`
                      : `${currentTheme.textSecondary} hover:${currentTheme.accentBg}`
                  }`}
                >
                  <LayoutDashboard className="w-4 h-4 shrink-0" />
                  <span>Patient Dashboard</span>
                </button>

                <button
                  onClick={() => {
                    setCurrentScreen('history');
                    setMobileMenuOpen(false);
                  }}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                    currentScreen === 'history'
                      ? `${currentTheme.btnPrimary} ${currentTheme.btnPrimaryText}`
                      : `${currentTheme.textSecondary} hover:${currentTheme.accentBg}`
                  }`}
                >
                  <div className="flex items-center gap-3 overflow-hidden">
                    <History className="w-4 h-4 shrink-0" />
                    <span>Past Logs Archive</span>
                  </div>
                  <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-black ${
                    currentTheme.isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-500'
                  }`}>
                    {entries.length}
                  </span>
                </button>

                <button
                  onClick={() => {
                    const compiled = compileExportedReport(exportPeriod);
                    setCompiledReportEntry(compiled);
                    setCurrentScreen('report');
                    setMobileMenuOpen(false);
                  }}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                    currentScreen === 'report'
                      ? `${currentTheme.btnPrimary} ${currentTheme.btnPrimaryText}`
                      : `${currentTheme.textSecondary} hover:${currentTheme.accentBg}`
                  }`}
                >
                  <LineChart className="w-4 h-4 shrink-0" />
                  <span>Symptom Reports</span>
                </button>
              </div>

              {/* Patient Profile Name settings */}
              <div className={`p-3 rounded-xl border mb-3 ${currentTheme.bgSubCard} ${currentTheme.borderCard}`}>
                <span className={`block text-[9px] font-black uppercase tracking-wider mb-2 ${currentTheme.textSecondary}`}>
                  Patient Identity Settings
                </span>
                <div className="flex flex-col gap-1.5 pt-0.5">
                  <label htmlFor="settings-patient-name" className={`block text-[8.5px] font-black uppercase tracking-wider ${currentTheme.textTertiary}`}>
                    Modify Patient Name
                  </label>
                  <input
                    type="text"
                    id="settings-patient-name"
                    value={patientName}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder="Enter patient name..."
                    className={`w-full px-3 py-1.5 rounded-lg focus:outline-none text-[11px] font-semibold transition-all border ${currentTheme.inputBg} ${currentTheme.borderCard}`}
                  />
                  <p className="text-[8px] text-slate-400 dark:text-slate-500 font-semibold leading-normal">
                    Setting this will override the default Google account display name in printable dossier PDFs.
                  </p>
                </div>
              </div>

              {/* Tracker Preferences Settings block */}
              <div className={`p-3 rounded-xl border mb-3 ${currentTheme.bgSubCard} ${currentTheme.borderCard}`}>
                <span className={`block text-[9px] font-black uppercase tracking-wider mb-2 ${currentTheme.textSecondary}`}>
                  Trackers Preference Setup
                </span>
                <div className="flex flex-col gap-2 pt-0.5">
                  <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={enabledTrackers.anxiety}
                      onChange={(e) => {
                        const updated = { ...enabledTrackers, anxiety: e.target.checked };
                        setEnabledTrackers(updated);
                        if (currentUser) {
                          localStorage.setItem('symptom_tracker_enabled_trackers_' + currentUser.email, JSON.stringify(updated));
                        }
                      }}
                      className="w-3.5 h-3.5 rounded text-blue-600 focus:ring-blue-500 accent-blue-600 cursor-pointer"
                    />
                    <span>Anxiety Symptom Tracker</span>
                  </label>

                  <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={enabledTrackers.depression}
                      onChange={(e) => {
                        const updated = { ...enabledTrackers, depression: e.target.checked };
                        setEnabledTrackers(updated);
                        if (currentUser) {
                          localStorage.setItem('symptom_tracker_enabled_trackers_' + currentUser.email, JSON.stringify(updated));
                        }
                      }}
                      className="w-3.5 h-3.5 rounded text-blue-600 focus:ring-blue-500 accent-blue-600 cursor-pointer"
                    />
                    <span>Mood Symptom Tracker</span>
                  </label>

                  <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={enabledTrackers.adultChecklist !== false}
                      onChange={(e) => {
                        const updated = { ...enabledTrackers, adultChecklist: e.target.checked };
                        setEnabledTrackers(updated);
                        if (currentUser) {
                          localStorage.setItem('symptom_tracker_enabled_trackers_' + currentUser.email, JSON.stringify(updated));
                        }
                      }}
                      className="w-3.5 h-3.5 rounded text-blue-600 focus:ring-blue-500 accent-blue-600 cursor-pointer"
                    />
                    <span>Adult Symptom Checklist</span>
                  </label>
                </div>
              </div>

              {/* Quick Themes selection by circles in side panel */}
              <div className={`p-3 rounded-xl border mb-3 ${currentTheme.bgSubCard} ${currentTheme.borderCard}`}>
                <span className={`block text-[9px] font-black uppercase tracking-wider mb-2.5 ${currentTheme.textSecondary}`}>
                  Choose Workspace Theme
                </span>
                <div className="flex items-center justify-between px-1">
                  {Object.values(THEMES).map((t) => {
                    const isSelected = activeThemeId === t.id;
                    return (
                      <button
                        key={t.id}
                        onClick={() => handleThemeChange(t.id)}
                        title={t.name}
                        className={`w-5 h-5 rounded-full cursor-pointer transition-all border ${t.accentColor} ${
                          isSelected
                            ? 'ring-2 ring-slate-400 dark:ring-slate-500 scale-120 shadow-xs'
                            : 'opacity-65 hover:opacity-100 hover:scale-[1.05]'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Logout Trigger */}
            <div className={`pt-4 border-t ${currentTheme.divider}`}>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleSignOut();
                }}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${currentTheme.textSecondary} hover:text-red-500`}
              >
                <LogOut className="w-4 h-4 text-slate-400" />
                <span>Sign out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==========================================
          MAIN CONTENT VIEW AREA
          ========================================== */}
      <main className="flex-1 w-full max-w-2xl mx-auto p-4 md:p-6 lg:p-8 flex flex-col justify-start">
        
        {/* ==========================================
            SCREEN: SETUP (WELCOME)
            ========================================== */}
        {currentScreen === 'welcome' && (
          <div id="screen-welcome" className="w-full flex flex-col gap-5 animate-fade-in no-print bg-transparent rounded-2xl">
            
            {/* Header / Profile card */}
            <div className={`border rounded-2xl p-5 md:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs transition-colors duration-300 ${currentTheme.bgCard} ${currentTheme.borderCard}`}>
              <div className="flex flex-col gap-1">
                <span className={`text-[9px] font-black uppercase tracking-widest ${currentTheme.textTertiary}`}>
                  Patient Active Workspace
                </span>
                <h1 className={`text-lg font-black tracking-tight leading-none ${currentTheme.textPrimary}`}>
                  Hello, {patientName || currentUser?.name || 'Anonymous'}
                </h1>
                <p className={`text-[10px] font-semibold ${currentTheme.textSecondary}`}>
                  Secure client-side symptom inventory & recovery monitoring logs
                </p>
              </div>

              {/* Dynamic Day / Calendar selector */}
              <div className="w-full sm:w-auto shrink-0">
                <div className="flex flex-col">
                  <label htmlFor="dashboard-date" className={`block text-[9px] font-black uppercase tracking-wider mb-1 ${currentTheme.textTertiary}`}>
                    Assessment Date
                  </label>
                  <input
                    type="date"
                    id="dashboard-date"
                    value={selectedDate}
                    max={formatDateString(new Date())}
                    onChange={handleDateSelect}
                    className={`px-3 py-2 rounded-xl focus:outline-none text-xs font-bold uppercase tracking-wider cursor-pointer border ${currentTheme.inputBg} ${currentTheme.borderCard}`}
                  />
                </div>
              </div>
            </div>

            {/* Google Sync Info Card */}
            <div className={`border rounded-2xl p-4 md:p-5 flex items-center justify-between gap-4 shadow-xs transition-colors duration-300 ${currentTheme.bgCard} ${currentTheme.borderCard}`}>
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-teal-500/10 text-teal-600 dark:text-teal-400 rounded-xl shrink-0">
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <h3 className={`text-xs font-black uppercase tracking-wider leading-none mb-1 ${currentTheme.textPrimary}`}>
                    Patient Secure Link Connected
                  </h3>
                  <p className={`text-[10px] font-semibold ${currentTheme.textSecondary}`}>
                    Syncing with Google: <strong className="font-extrabold">{currentUser?.email}</strong>
                  </p>
                </div>
              </div>
              <span className="text-[8.5px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-850 px-2 py-0.5 rounded">
                Locked
              </span>
            </div>

            {/* Active Symptom Tracker Cards Grid */}
            <div className="flex flex-col gap-3.5 mt-1">
              <span className={`block text-[10px] font-black uppercase tracking-widest pl-1 ${currentTheme.textTertiary}`}>
                Your Enabled Daily Trackers
              </span>

              {/* Anxiety Tracker Card */}
              {enabledTrackers.anxiety && (() => {
                const completed = isTrackerCompletedForSelectedDate('anxiety');
                return (
                  <div 
                    onClick={() => startNewTracker('anxiety')}
                    className={`border rounded-2xl p-5 hover:border-slate-455 dark:hover:border-slate-500 cursor-pointer transition-all duration-300 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xs hover:shadow-md ${currentTheme.bgCard} ${currentTheme.borderCard}`}
                  >
                    <div className="flex gap-4 items-start">
                      <div className={`p-3 rounded-2xl shrink-0 ${completed ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-300'}`}>
                        <Activity className="w-6 h-6" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className={`text-xs font-black uppercase tracking-wider ${currentTheme.textPrimary}`}>
                            Anxiety Symptom Tracker
                          </h3>
                          {completed ? (
                            <span className="text-[8px] font-black uppercase tracking-wider px-2 py-0.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-full border border-emerald-500/20">
                              Completed
                            </span>
                          ) : (
                            <span className="text-[8px] font-black uppercase tracking-wider px-2 py-0.5 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-full border border-amber-500/20">
                              Pending
                            </span>
                          )}
                        </div>
                        <p className={`text-[10px] font-semibold mt-1 leading-relaxed ${currentTheme.textSecondary}`}>
                          Tracks somatic tensions, emotional dread milestones, and sleep parameters.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      className={`w-full md:w-auto px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-wider shrink-0 text-center cursor-pointer border ${
                        completed ? currentTheme.btnSecondary : `${currentTheme.btnPrimary} ${currentTheme.btnPrimaryText}`
                      }`}
                    >
                      {completed ? 'Review / Edit Log' : 'Begin Daily Log'}
                    </button>
                  </div>
                );
              })()}

              {/* Mood Tracker Card */}
              {enabledTrackers.depression && (() => {
                const completed = isTrackerCompletedForSelectedDate('depression');
                return (
                  <div 
                    onClick={() => startNewTracker('depression')}
                    className={`border rounded-2xl p-5 hover:border-slate-455 dark:hover:border-slate-500 cursor-pointer transition-all duration-300 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xs hover:shadow-md ${currentTheme.bgCard} ${currentTheme.borderCard}`}
                  >
                    <div className="flex gap-4 items-start">
                      <div className={`p-3 rounded-2xl shrink-0 ${completed ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-300'}`}>
                        <Brain className="w-6 h-6" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className={`text-xs font-black uppercase tracking-wider ${currentTheme.textPrimary}`}>
                            Mood Symptom Tracker
                          </h3>
                          {completed ? (
                            <span className="text-[8px] font-black uppercase tracking-wider px-2 py-0.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-full border border-emerald-500/20">
                              Completed
                            </span>
                          ) : (
                            <span className="text-[8px] font-black uppercase tracking-wider px-2 py-0.5 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-full border border-amber-500/20">
                              Pending
                            </span>
                          )}
                        </div>
                        <p className={`text-[10px] font-semibold mt-1 leading-relaxed ${currentTheme.textSecondary}`}>
                          Tracks energy patterns, sadness index, sleep duration, and physiological modifiers.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      className={`w-full md:w-auto px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-wider shrink-0 text-center cursor-pointer border ${
                        completed ? currentTheme.btnSecondary : `${currentTheme.btnPrimary} ${currentTheme.btnPrimaryText}`
                      }`}
                    >
                      {completed ? 'Review / Edit Log' : 'Begin Daily Log'}
                    </button>
                  </div>
                );
              })()}

              {/* Adult Symptom Checklist Card */}
              {enabledTrackers.adultChecklist !== false && (() => {
                const completed = isTrackerCompletedForSelectedDate('adult_symptom_checklist');
                const check = getDaysSinceLastChecklist();
                return (
                  <div 
                    onClick={() => startNewTracker('adult_symptom_checklist')}
                    className={`border rounded-2xl p-5 hover:border-slate-455 dark:hover:border-slate-500 cursor-pointer transition-all duration-300 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xs hover:shadow-md ${currentTheme.bgCard} ${currentTheme.borderCard}`}
                  >
                    <div className="flex gap-4 items-start">
                      <div className={`p-3 rounded-2xl shrink-0 ${completed ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-300'}`}>
                        <ClipboardCheck className="w-6 h-6" />
                      </div>
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className={`text-xs font-black uppercase tracking-wider ${currentTheme.textPrimary}`}>
                            Adult Symptom Checklist
                          </h3>
                          <span className="text-[7.5px] px-1.5 py-0.5 bg-indigo-500/10 text-indigo-700 dark:text-[#818cf8] rounded-full border border-indigo-500/20 font-black uppercase">
                            Default
                          </span>
                          {completed ? (
                            <span className="text-[8px] font-black uppercase tracking-wider px-2 py-0.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-full border border-emerald-500/20">
                              Completed
                            </span>
                          ) : (
                            <span className="text-[8px] font-black uppercase tracking-wider px-2 py-0.5 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-full border border-amber-500/20">
                              Pending
                            </span>
                          )}
                        </div>
                        <p className={`text-[10px] font-semibold mt-1 leading-relaxed ${currentTheme.textSecondary}`}>
                          Measures clinical indices including psychosis, trauma response, ADHD, and harm markers.
                        </p>
                        
                        {/* Cadence indicator inline */}
                        {check && check.isTooSoon ? (
                          <div className="mt-2 text-[9px] font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                            <Info className="w-3.5 h-3.5" />
                            <span>Clinical Cadence Alert: Taken {check.days} days ago. Recurrence suggested: 15 days.</span>
                          </div>
                        ) : (
                          <div className="mt-2 text-[9px] font-semibold text-slate-400 dark:text-slate-500 flex items-center gap-1">
                            <Info className="w-3.5 h-3.5" />
                            <span>Recommended testing schedule cadence is once every 15 days.</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      className={`w-full md:w-auto px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-wider shrink-0 text-center cursor-pointer border ${
                        completed ? currentTheme.btnSecondary : `${currentTheme.btnPrimary} ${currentTheme.btnPrimaryText}`
                      }`}
                    >
                      {completed ? 'Review Checklist' : 'Start Assessment'}
                    </button>
                  </div>
                );
              })()}
            </div>

            {/* Consolidated Reports Slicer Card (Only shown inside setup) */}
            <div className={`border rounded-2xl p-5 md:p-6 shadow-xs flex flex-col gap-4 mt-2 transition-colors duration-300 ${currentTheme.bgCard} ${currentTheme.borderCard}`}>
              <div>
                <h3 className={`text-xs font-black uppercase tracking-wider ${currentTheme.textPrimary}`}>
                  Aggregation Summary Reports
                </h3>
                <p className={`text-[10px] font-semibold mt-1 leading-normal ${currentTheme.textSecondary}`}>
                  Select a historic period to gather saved single-day inventories into a professional practitioner PDF-ready dossier
                </p>
              </div>

              <div className={`grid grid-cols-3 gap-2 p-1 rounded-xl border ${currentTheme.bgSubCard} ${currentTheme.borderCard}`}>
                {[7, 15, 31].map((p) => (
                  <button
                    key={p}
                    onClick={() => setExportPeriod(p as 7 | 15 | 31)}
                    className={`py-2 px-1 rounded-lg text-xs font-black transition-all flex flex-col items-center justify-center cursor-pointer ${
                      exportPeriod === p
                        ? `${currentTheme.btnPrimary} ${currentTheme.btnPrimaryText}`
                        : `hover:${currentTheme.accentBg} ${currentTheme.textSecondary}`
                    }`}
                  >
                    <span className="block">{p === 31 ? '31 Days' : `${p} Days`}</span>
                  </button>
                ))}
              </div>

              <button
                onClick={() => {
                  const compiled = compileExportedReport(exportPeriod);
                  setCompiledReportEntry(compiled);
                  setCurrentScreen('report');
                }}
                className={`w-full font-black py-3 px-4 rounded-xl transition-all text-xs flex items-center justify-center gap-2 uppercase tracking-wide cursor-pointer border ${currentTheme.btnSecondary}`}
              >
                <span>Generate Summary Report Pack</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

          </div>
        )}

        {/* ==========================================
            SCREEN: ACTIVE TESTING INSTRUMENT WIZARD
            ========================================== */}
        {currentScreen === 'tracker' && (() => {
          const steps = getStepsForTracker();
          const currentStepObj = steps[trackerStep];
          const totalSteps = steps.length;
          const percent = Math.round(((trackerStep + 1) / totalSteps) * 100);

          return (
            <div id="screen-tracker" className="w-full flex flex-col gap-5 animate-fade-in no-print">
              
              {/* Progress Tracker Bar — Nothing Else! */}
              <div className={`w-full border p-4 rounded-2xl flex flex-col gap-2.5 shadow-xs transition-colors duration-300 ${currentTheme.bgCard} ${currentTheme.borderCard}`}>
                <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-wider">
                  <span className={currentTheme.textSecondary}>Step {trackerStep + 1} of {totalSteps}</span>
                  <span className={currentTheme.textSecondary}>{percent}% Complete</span>
                </div>
                <div className={`w-full h-2 rounded-full overflow-hidden ${currentTheme.bgSubCard}`}>
                  <div 
                    className={`h-full transition-all duration-300 ${currentTheme.isDark ? 'bg-slate-300' : 'bg-slate-700'}`} 
                    style={{ width: `${percent}%` }}
                  />
                </div>
                <div className={`text-xs font-black uppercase tracking-wider pt-0.5 ${currentTheme.textPrimary}`}>
                  Assessment Group: {currentStepObj.name}
                </div>
              </div>

              {/* Dynamic Assessment Body */}
              <div className={`border rounded-3xl p-5 md:p-6 flex flex-col gap-5 shadow-xs transition-colors duration-300 ${currentTheme.bgCard} ${currentTheme.borderCard}`}>
                
                {/* Standard Symptom Grids (Anxiety physical, emotional, sleep or depression core) */}
                {trackerType === 'adult_symptom_checklist' && currentStepObj.items && (
                  <div className={`p-3.5 border rounded-2xl grid grid-cols-5 text-center font-bold tracking-tight text-[10px] leading-snug animate-fade-in ${currentTheme.bgSubCard} ${currentTheme.borderCard} ${currentTheme.textPrimary}`}>
                    <div><span className="block text-xs font-black">1</span> Never</div>
                    <div><span className="block text-xs font-black">2</span> Rarely</div>
                    <div><span className="block text-xs font-black">3</span> Occasionally</div>
                    <div><span className="block text-xs font-black">4</span> Frequently</div>
                    <div><span className="block text-xs font-black">5</span> Usually</div>
                  </div>
                )}

                {currentStepObj.items && (
                  <div className="flex flex-col gap-3.5">
                    {currentStepObj.items.map((sym) => {
                      const activeScore = activeRatings[sym.id]?.[0] ?? 0;
                      const scoresArray = trackerType === 'adult_symptom_checklist' ? [1, 2, 3, 4, 5] : [0, 1, 2, 3, 4];
                      return (
                        <div key={sym.id} className={`flex flex-col sm:flex-row sm:items-center justify-between p-3 border rounded-xl transition-all gap-3 ${currentTheme.bgSubCard} ${currentTheme.borderCard} hover:${currentTheme.accentBg}`}>
                          <span className={`font-bold text-xs ${currentTheme.textPrimary}`}>{sym.name}</span>
                          <div className="flex items-center gap-1 shrink-0">
                            {scoresArray.map((scoreNum) => {
                              const isSelected = activeScore === scoreNum;
                              const styleClass = isSelected
                                ? `${currentTheme.btnPrimary} ${currentTheme.btnPrimaryText} font-black shadow-sm border-transparent`
                                : `${currentTheme.isDark ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' : 'bg-white text-slate-500 border-slate-205 hover:bg-slate-105'}`;
                              return (
                                <button
                                  key={scoreNum}
                                  type="button"
                                  onClick={() => handleRatingChange(sym.id, 0, scoreNum)}
                                  className={`w-9 h-9 rounded-xl border text-xs flex items-center justify-center transition-all cursor-pointer font-bold ${styleClass}`}
                                >
                                  {scoreNum}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Sadness & Physiological Modifiers (Depression Step 2) */}
                {currentStepObj.type === 'depression_extra' && (
                  <div className="flex flex-col gap-5">
                    
                    {/* Sadness Level Tap Selector 0-4 */}
                    <div className={`p-4 border rounded-2xl flex flex-col gap-3 ${currentTheme.bgSubCard} ${currentTheme.borderCard}`}>
                      <div>
                        <span className={`block font-black text-xs uppercase tracking-wider ${currentTheme.textPrimary}`}>
                          Sadness Level
                        </span>
                        <p className={`text-[10px] mt-1 font-semibold leading-normal ${currentTheme.textTertiary}`}>
                          Rating scale 0 (Absent) to 4 (Extreme level of low mood)
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 justify-between">
                        {[0, 1, 2, 3, 4].map((scoreNum) => {
                          const activeSadness = parseInt(depressionSadness[0] || '0') || 0;
                          const isSelected = activeSadness === scoreNum;
                          const styleClass = isSelected
                            ? `${currentTheme.btnPrimary} ${currentTheme.btnPrimaryText} font-black shadow-sm border-transparent`
                            : `${currentTheme.isDark ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' : 'bg-white text-slate-505 border-slate-202 hover:bg-slate-105'}`;
                          return (
                            <button
                              key={scoreNum}
                              type="button"
                              onClick={() => setDepressionSadness([String(scoreNum)])}
                              className={`flex-1 py-2.5 rounded-xl border text-xs transition-all text-center font-bold font-sans cursor-pointer ${styleClass}`}
                            >
                              {scoreNum}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Sleep Counter with tactile +/- buttons */}
                    <div className={`p-4 border rounded-2xl flex items-center justify-between gap-4 ${currentTheme.bgSubCard} ${currentTheme.borderCard}`}>
                      <div>
                        <span className={`block font-black text-xs uppercase tracking-wider ${currentTheme.textPrimary}`}>
                          Sleep Duration
                        </span>
                        <span className={`block text-[10px] mt-1 font-semibold ${currentTheme.textTertiary}`}>
                          Total hours slept last night
                        </span>
                      </div>
                      <div className={`flex items-center gap-1 border rounded-xl p-1 shrink-0 ${currentTheme.isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
                        <button
                          type="button"
                          onClick={() => {
                            const val = depressionSleep[0] ?? 8;
                            setDepressionSleep([Math.max(0, val - 0.5)]);
                          }}
                          className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs cursor-pointer border ${
                            currentTheme.isDark ? 'bg-slate-700 border-slate-600 text-slate-200 hover:bg-slate-600' : 'bg-slate-50 border-slate-150 hover:bg-slate-100 text-slate-700'
                          }`}
                        >
                          -
                        </button>
                        <span className={`w-12 text-center text-xs font-black font-mono ${currentTheme.textPrimary}`}>
                          {depressionSleep[0] ?? 8}h
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const val = depressionSleep[0] ?? 8;
                            setDepressionSleep([Math.min(24, val + 0.5)]);
                          }}
                          className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs cursor-pointer border ${
                            currentTheme.isDark ? 'bg-slate-700 border-slate-600 text-slate-200 hover:bg-slate-600' : 'bg-slate-50 border-slate-150 hover:bg-slate-100 text-slate-700'
                          }`}
                        >
                          +
                        </button>
                      </div>
                    </div>

                    {/* Weight & Appetite observed field */}
                    <div>
                      <label htmlFor="input-appetite-weight" className={`block text-[10px] font-black uppercase tracking-wider mb-2 ${currentTheme.textSecondary}`}>
                        Any appetite/weight changes or notes
                      </label>
                      <textarea
                        id="input-appetite-weight"
                        rows={2}
                        value={depressionWeight}
                        onChange={(e) => setDepressionWeight(e.target.value)}
                        placeholder="E.g., Low appetite, snacked in evening..."
                        className={`w-full rounded-xl p-3 text-xs focus:outline-none font-semibold border ${currentTheme.inputBg} ${currentTheme.borderCard}`}
                      />
                    </div>

                  </div>
                )}

                {/* Medicines Checklist (Step 3 or final step) */}
                {currentStepObj.type === 'medicines' && (
                  <div className="flex flex-col gap-5">
                    
                    {activeMedicines.length > 0 && (
                      <div className={`flex flex-col gap-2 p-3 rounded-xl border ${currentTheme.bgSubCard} ${currentTheme.borderCard}`}>
                        <span className={`text-[10px] font-extrabold uppercase pl-1 ${currentTheme.textTertiary}`}>Medicines recorded for today</span>
                        <div className="flex flex-col gap-2">
                          {activeMedicines.map((med) => (
                            <div key={med.id} className={`border p-2.5 rounded-lg flex items-center justify-between shadow-xs ${currentTheme.bgCard} ${currentTheme.borderCard}`}>
                              <div>
                                <p className={`text-xs font-bold ${currentTheme.textPrimary}`}>{med.name}</p>
                                <p className={`text-[10px] font-medium ${currentTheme.textTertiary}`}>{med.dosage}</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => removeMedicine(med.id)}
                                className={`p-1 cursor-pointer transition-colors ${currentTheme.textTertiary} hover:text-red-500`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Collapse Form Controls */}
                    {!showMedForm ? (
                      <button
                        type="button"
                        onClick={() => setShowMedForm(true)}
                        className={`w-full flex items-center justify-center gap-2 p-3 rounded-xl text-xs font-black uppercase cursor-pointer transition-all border ${currentTheme.btnSecondary}`}
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add medicine</span>
                      </button>
                    ) : (
                      <div className={`border p-4 rounded-xl flex flex-col gap-3 animate-fade-in ${currentTheme.bgSubCard} ${currentTheme.borderCard}`}>
                        <span className={`text-xs font-bold uppercase ${currentTheme.textPrimary}`}>Record a medicine</span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label htmlFor="input-new-med-name" className={`block text-[9px] font-bold uppercase mb-1 ${currentTheme.textSecondary}`}>Name</label>
                            <input
                              type="text"
                              id="input-new-med-name"
                              value={newMedName}
                              onChange={(e) => setNewMedName(e.target.value)}
                              placeholder="E.g., Sertraline..."
                              className={`w-full rounded-lg p-2 text-xs focus:outline-none border ${currentTheme.inputBg} ${currentTheme.borderCard}`}
                            />
                          </div>
                          <div>
                            <label htmlFor="input-new-med-dosage" className={`block text-[9px] font-bold uppercase mb-1 ${currentTheme.textSecondary}`}>Dosage / frequency</label>
                            <input
                              type="text"
                              id="input-new-med-dosage"
                              value={newMedDosage}
                              onChange={(e) => setNewMedDosage(e.target.value)}
                              placeholder="E.g., 50mg daily PM..."
                              className={`w-full rounded-lg p-2 text-xs focus:outline-none border ${currentTheme.inputBg} ${currentTheme.borderCard}`}
                            />
                          </div>
                        </div>

                        <div className="flex justify-end gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setShowMedForm(false);
                              setNewMedName('');
                              setNewMedDosage('');
                            }}
                            className={`px-3 py-1.5 border rounded-lg text-xs cursor-pointer ${currentTheme.isDark ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'}`}
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (newMedName.trim()) {
                                addMedicine();
                                setShowMedForm(false);
                              }
                            }}
                            disabled={!newMedName.trim()}
                            className={`px-4 py-1.5 text-white rounded-lg text-xs font-bold disabled:opacity-40 cursor-pointer border ${currentTheme.btnPrimary} ${currentTheme.btnPrimaryText}`}
                          >
                            Save medicine
                          </button>
                        </div>
                      </div>
                    )}

                  </div>
                )}

              </div>

              {/* Step Navigation Actions Footer */}
              <div className={`border p-4 rounded-xl flex items-center justify-between gap-3 shadow-xs transition-colors duration-300 ${currentTheme.bgCard} ${currentTheme.borderCard}`}>
                <button
                  type="button"
                  onClick={() => {
                    if (trackerStep > 0) {
                      setTrackerStep(prev => prev - 1);
                    } else {
                      setCurrentScreen('welcome');
                    }
                  }}
                  className={`text-xs font-bold px-4 py-2 border rounded-lg transition-colors cursor-pointer ${currentTheme.btnSecondary}`}
                >
                  Go Back
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (trackerStep < totalSteps - 1) {
                      setTrackerStep(prev => prev + 1);
                    } else {
                      submitTracker();
                    }
                  }}
                  className={`font-black text-xs py-3.5 px-6 rounded-xl transition-all cursor-pointer uppercase tracking-widest border ${currentTheme.btnPrimary} ${currentTheme.btnPrimaryText}`}
                >
                  {trackerStep < totalSteps - 1 ? 'Continue' : 'Save my check-in'}
                </button>
              </div>

            </div>
          );
        })()}

        {/* ==========================================
            SCREEN: CONFIRMATION (Simple Check & Saved)
            ========================================== */}
        {currentScreen === 'confirmation' && (
          <div id="screen-confirmation" className="w-full my-6 flex flex-col items-center justify-center text-center gap-6 animate-fade-in no-print">
            <div className={`p-5 rounded-full shadow-sm animate-scale-up ${currentTheme.bgCard} border ${currentTheme.borderCard}`}>
              <CheckCircle2 className="w-12 h-12 text-emerald-600 dark:text-emerald-400" />
            </div>
            
            <div className="flex flex-col gap-1.5 max-w-sm">
              <h2 className={`text-xl font-black uppercase tracking-wide ${currentTheme.textPrimary}`}>
                Daily Log Secured
              </h2>
              <p className={`text-[11px] leading-normal font-semibold ${currentTheme.textSecondary}`}>
                Your metrics for {selectedDate} have been saved successfully to your patient profile.
              </p>
            </div>

            <div className="flex flex-col gap-2.5 w-full max-w-xs mt-2">
              {(() => {
                const nextType = getNextUncompletedTracker();
                if (nextType) {
                  const nextLabel = nextType === 'anxiety' ? 'Anxiety Tracker' 
                                    : nextType === 'depression' ? 'Mood Tracker' 
                                    : 'Adult Symptom Checklist';
                  return (
                    <button
                      onClick={() => {
                        setTrackerType(nextType);
                        startNewTracker(nextType); 
                      }}
                      className={`w-full font-black py-3 px-4 rounded-xl transition-all text-xs flex items-center justify-center gap-2 uppercase tracking-wider cursor-pointer border ${currentTheme.btnPrimary} ${currentTheme.btnPrimaryText}`}
                    >
                      <span>Fill Next Tracker: {nextLabel}</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  );
                } else {
                  return (
                    <div className={`p-3 border rounded-xl text-[10px] uppercase font-black tracking-wider ${currentTheme.isDark ? 'bg-cyan-950/20 border-cyan-800/40 text-cyan-400' : 'bg-cyan-50/70 border-cyan-100 text-cyan-700'}`}>
                      🎉 Excellent! All active trackers for today are complete.
                    </div>
                  );
                }
              })()}

              <button
                onClick={() => {
                  setCurrentScreen('welcome');
                }}
                className={`w-full font-black py-3 px-4 rounded-xl transition-all text-xs flex items-center justify-center gap-2 uppercase tracking-wider cursor-pointer border ${currentTheme.btnSecondary}`}
              >
                <span>Exit/Dashboard</span>
              </button>
            </div>
          </div>
        )}

        {/* ==========================================
            SCREEN: HISTORY ARCHIVE
            ========================================== */}
        {currentScreen === 'history' && (
          <div id="screen-history" className="w-full flex flex-col gap-5 animate-fade-in no-print font-sans">
            
            <div className={`border p-5 rounded-2xl flex items-center justify-between shadow-xs transition-colors duration-300 ${currentTheme.bgCard} ${currentTheme.borderCard}`}>
              <div>
                <h3 className={`text-xs font-black uppercase tracking-wider flex items-center gap-1.5 ${currentTheme.textPrimary}`}>
                  <History className="w-4.5 h-4.5" />
                  Past check-ins ({entries.length})
                </h3>
              </div>
              <button
                onClick={() => setCurrentScreen('welcome')}
                className={`font-extrabold text-[10px] py-2.5 px-4 rounded-xl transition-all cursor-pointer uppercase tracking-wider border ${currentTheme.btnPrimary} ${currentTheme.btnPrimaryText}`}
              >
                Add check-in
              </button>
            </div>

            {/* Factual, Completely plain list: date range + tracker type, nothing else */}
            <div className="flex flex-col gap-3">
              {entries.length === 0 ? (
                <div className={`text-center py-10 border border-dashed rounded-xl text-xs italic ${currentTheme.borderCard} ${currentTheme.textTertiary}`}>
                  No saved check-ins present in local database.
                </div>
              ) : (
                [...entries]
                  .sort((a, b) => new Date(b.weekStart).getTime() - new Date(a.weekStart).getTime())
                  .map((log) => (
                    <div
                      key={log.id}
                      onClick={() => {
                        setCompiledReportEntry(log);
                        setCurrentScreen('report');
                      }}
                      className={`border p-4 rounded-xl cursor-pointer transition-all flex items-center justify-between shadow-xs ${currentTheme.bgCard} ${currentTheme.borderCard} hover:border-slate-400`}
                    >
                      <div className="flex flex-col gap-1 text-left">
                        <span className={`text-xs font-black ${currentTheme.textPrimary}`}>
                          {log.weekStart} {log.weekEnd !== log.weekStart ? `to ${log.weekEnd}` : ''}
                        </span>
                        <span className={`text-[9px] font-black uppercase tracking-wider ${currentTheme.textTertiary}`}>
                          {log.trackerType === 'both' ? 'Anxiety & Mood Tracker' :
                           log.trackerType === 'depression' ? 'Mood Tracker' :
                           log.trackerType === 'adult_symptom_checklist' ? 'Adult Symptom Checklist' : 'Anxiety Tracker'}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (deletingId === log.id) {
                            deleteEntry(log.id, e);
                            setDeletingId(null);
                          } else {
                            setDeletingId(log.id);
                            // Auto reset after 3 seconds if not confirmed to avoid accidental sticks
                            setTimeout(() => {
                              setDeletingId(prev => prev === log.id ? null : prev);
                            }, 3000);
                          }
                        }}
                        className={`p-2 rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                          deletingId === log.id 
                            ? 'bg-rose-500 text-white hover:bg-rose-600 px-2.5 py-1 text-[10px] font-black uppercase' 
                            : `${currentTheme.textTertiary} hover:text-red-500`
                        }`}
                        title={deletingId === log.id ? "Click again to confirm delete" : "Delete record"}
                      >
                        {deletingId === log.id ? (
                          <span>Delete?</span>
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  ))
              )}
            </div>

          </div>
        )}

        {/* ==========================================
            SCREEN: RESTRUCTURED PORTFOLIO DISPLAY (PRINT READY)
            ========================================== */}
        {currentScreen === 'report' && reportEntry && (
          <SymptomReport
            reportEntry={reportEntry}
            reportLength={reportLength}
            currentUser={currentUser}
            onReturn={() => setCurrentScreen('welcome')}
            onGoToArchives={() => setCurrentScreen('history')}
            exportPeriod={exportPeriod}
            setExportPeriod={setExportPeriod}
            compileExportedReport={compileExportedReport}
            setCompiledReportEntry={setCompiledReportEntry}
            currentTheme={currentTheme}
          />
        )}

      </main>

      {/* ==========================================
          FOOTER / HIPAA REGULATION CAPTIONS
          ========================================== */}
      <footer className={`py-5 px-4 border-t no-print mt-12 select-none text-center transition-colors duration-300 ${currentTheme.bgCard} ${currentTheme.borderCard}`}>
        <p className={`text-[10px] font-bold uppercase tracking-widest leading-relaxed ${currentTheme.textTertiary}`}>
          HIPAA COMPLIANT RECORD FORM PORTAL • CINQ.IN PLATFORM • treatment monitoring solutions 
        </p>
      </footer>

    </div>
  );
}
