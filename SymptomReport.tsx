import React, { useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { ArrowLeft, History, Printer, Download, Loader2 } from 'lucide-react';
import { TrackerEntry, Medicine } from '../types';
import { ANXIETY_SYMPTOMS, DEPRESSION_SYMPTOMS, ADULT_CHEV_SYMPTOMS, SADNESS_LEVELS } from '../constants';
import { Theme } from '../theme';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

interface SymptomReportProps {
  reportEntry: TrackerEntry;
  reportLength: number;
  currentUser: { name?: string; email?: string };
  onReturn: () => void;
  onGoToArchives: () => void;
  exportPeriod: number;
  setExportPeriod: (p: 7 | 15 | 31) => void;
  compileExportedReport: (p: number) => TrackerEntry;
  setCompiledReportEntry: (entry: TrackerEntry | null) => void;
  currentTheme: Theme;
}

const getDailyTotals = (entry: TrackerEntry, len: number): number[] => {
  const totals = Array(len).fill(0);

  Object.keys(entry.ratings).forEach(symptomId => {
    const scores = entry.ratings[symptomId];
    if (scores) {
      for (let i = 0; i < len; i++) {
        totals[i] += scores[i] || 0;
      }
    }
  });

  if (entry.trackerType === 'depression' || entry.trackerType === 'both') {
    const sadnessScores = entry.depressionSadness || Array(len).fill('0');
    sadnessScores.forEach((level: any, idx: number) => {
      if (idx < len) {
        let score = 0;
        if (typeof level === 'number') {
          score = level;
        } else {
          const parsed = parseInt(level);
          if (!isNaN(parsed)) {
            score = parsed;
          } else if (level === 'Low') score = 1;
          else if (level === 'Medium') score = 2;
          else if (level === 'High') score = 3;
          else if (level === 'Severe') score = 4;
        }
        totals[idx] += score;
      }
    });
  }

  return totals;
};

export const SymptomReport: React.FC<SymptomReportProps> = ({
  reportEntry,
  reportLength,
  currentUser,
  onReturn,
  onGoToArchives,
  exportPeriod,
  setExportPeriod,
  compileExportedReport,
  setCompiledReportEntry,
  currentTheme
}) => {
  const hasAnx = reportEntry.trackerType === 'anxiety' || reportEntry.trackerType === 'both';
  const hasDep = reportEntry.trackerType === 'depression' || reportEntry.trackerType === 'both';
  const hasAdultChecklist = reportEntry.trackerType === 'adult_symptom_checklist';

  const activeSymptomList = [
    ...(hasAnx ? [...ANXIETY_SYMPTOMS.physical, ...ANXIETY_SYMPTOMS.emotional, ...ANXIETY_SYMPTOMS.sleep] : []),
    ...(hasDep ? DEPRESSION_SYMPTOMS.core : []),
    ...(hasAdultChecklist ? Object.values(ADULT_CHEV_SYMPTOMS).flat() : [])
  ];

  const totals = getDailyTotals(reportEntry, reportLength);
  const chartData = totals.map((val, idx) => ({
    name: `D${idx + 1}`,
    'Symptom Load': val
  }));

  const getSadnessScoreForDay = (dayIdx: number) => {
    const val = reportEntry.depressionSadness?.[dayIdx];
    if (val === undefined) return 0;
    if (typeof val === 'number') return val;
    const parsed = parseInt(val);
    if (!isNaN(parsed)) return parsed;
    const idx = SADNESS_LEVELS.indexOf(val as string);
    return idx !== -1 ? idx : 0;
  };

  const compileParagraphSummary = (entry: TrackerEntry) => {
    const name = entry.patientName || 'Anonymous';
    const len = reportLength;
    const daysText = len === 1 ? '1 day' : `${len} days`;
    
    let trackerText = 'Anxiety and Mood';
    if (entry.trackerType === 'anxiety') {
      trackerText = 'Anxiety';
    } else if (entry.trackerType === 'depression') {
      trackerText = 'Mood';
    } else if (entry.trackerType === 'adult_symptom_checklist') {
      trackerText = 'Adult Symptom Checklist';
    }

    const totalSum = totals.reduce((a, b) => a + b, 0);
    const average = Number((totalSum / len).toFixed(1));

    let maxDayIdx = 0;
    let minDayIdx = 0;
    for (let i = 1; i < len; i++) {
      if (totals[i] > totals[maxDayIdx]) maxDayIdx = i;
      if (totals[i] < totals[minDayIdx]) minDayIdx = i;
    }

    const highestText = len === 1 ? `score of ${totals[0]}` : `Day ${maxDayIdx + 1} with a total score of ${totals[maxDayIdx]}`;
    const lowestText = len === 1 ? `score of ${totals[0]}` : `Day ${minDayIdx + 1} with a total score of ${totals[minDayIdx]}`;

    return `This clinical tracking record for ${name} covers the tracking period from ${entry.weekStart} to ${entry.weekEnd}. Over this timeframe of ${daysText}, the ${trackerText} tracker was utilized. A total of ${daysText} were active. The overall average daily symptom load calculated across the period is ${average} points. The sequence reaches its highest total symptom load on ${highestText}, and its lowest recorded load on ${lowestText}. No other symptoms or medications were registered outside this series.`;
  };

  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  const handlePrint = () => {
    window.print();
  };

  const handleExportPDF = async () => {
    const element = document.getElementById('print-document-block');
    if (!element) return;

    setIsGeneratingPdf(true);
    
    // Give state a brief moment to update React DOM (removing graph hidden status temporarily for high fidelity)
    await new Promise((resolve) => setTimeout(resolve, 350));

    try {
      const isDarkTheme = currentTheme.isDark;
      const canvas = await html2canvas(element, {
        scale: 2, // vectorized scale rendering
        useCORS: true,
        allowTaint: false, // Must be false if useCORS is true to prevent tainted canvas SecurityError
        backgroundColor: isDarkTheme ? '#1e293b' : '#ffffff', // matches Theme bgCard
        logging: false,
        onclone: (clonedDoc) => {
          // Force layout style on cloned document element
          const clonedElement = clonedDoc.getElementById('print-document-block');
          if (clonedElement) {
            clonedElement.style.width = '820px';
            clonedElement.style.padding = '36px';
            clonedElement.style.borderRadius = '0px';
            clonedElement.style.border = 'none';
          }
        }
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const imgWidth = 210; // A4 standard width in mm
      const pageHeight = 297; // A4 standard height in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
        heightLeft -= pageHeight;
      }

      const patientName = reportEntry.patientName || 'Patient';
      const cleanName = patientName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
      pdf.save(`symptom_dossier_${cleanName}_${exportPeriod}d.pdf`);
    } catch (error) {
      console.error('Failed to generate PDF:', error);
      alert('An error occurred during PDF generation. Please try standard print option.');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <div className={`w-full flex flex-col gap-6 animate-fade-in print:p-0 font-sans ${currentTheme.isDark ? 'text-slate-100' : 'text-slate-800'}`}>
      
      {/* Dynamic Slicer / Print controls inside report dossier view */}
      <div className={`border p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print shadow-xs transition-colors duration-300 ${currentTheme.bgCard} ${currentTheme.borderCard}`}>
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg shrink-0 ${currentTheme.bgSubCard} ${currentTheme.textPrimary}`}>
            <History className="w-4.5 h-4.5" />
          </div>
          <div>
            <h3 className={`text-xs font-black uppercase tracking-wider ${currentTheme.textPrimary}`}>
              Symptom Recovery Analysis Document
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <div className={`border p-0.5 rounded-lg flex ${currentTheme.bgSubCard} ${currentTheme.borderCard}`}>
            {[7, 15, 31].map((p) => (
              <button
                key={p}
                onClick={() => {
                  setExportPeriod(p as 7 | 15 | 31);
                  const compiled = compileExportedReport(p);
                  setCompiledReportEntry(compiled);
                }}
                className={`text-[9px] font-black px-2.5 py-1.5 rounded-md cursor-pointer transition-all ${
                  exportPeriod === p
                    ? `${currentTheme.isDark ? 'bg-slate-700 text-white' : 'bg-white text-slate-800 shadow-sm'}`
                    : `${currentTheme.textSecondary} hover:${currentTheme.textPrimary}`
                }`}
              >
                {p}d Grid
              </button>
            ))}
          </div>

          <button
            onClick={handleExportPDF}
            disabled={isGeneratingPdf}
            className={`font-extrabold py-1.5 px-3.5 rounded-lg text-xs flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 ${currentTheme.btnPrimary} ${currentTheme.btnPrimaryText}`}
            title="Download direct high-fidelity PDF report"
          >
            {isGeneratingPdf ? (
              <>
                <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
                <span>Exporting...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4 shrink-0" />
                <span>Export PDF</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* PRINT DOCUMENT BLOCK */}
      <div id="print-document-block" className={`border rounded-3xl p-5 md:p-8 flex flex-col gap-6 shadow-xs print:border-none print:shadow-none print:p-0 transition-colors duration-300 ${currentTheme.bgCard} ${currentTheme.borderCard}`}>
        
        {/* 1. REPORT HEADER */}
        <div className={`border-b pb-5 ${currentTheme.divider}`}>
          <span className={`text-[9px] uppercase font-black tracking-widest block mb-1 ${currentTheme.textTertiary}`}>
            Prepared for clinical review — CINQ.IN
          </span>
          <h1 className={`text-lg font-black leading-tight ${currentTheme.textPrimary}`}>Patient Assessment Dossier</h1>
          
          <div className={`grid grid-cols-1 md:grid-cols-2 gap-3.5 mt-4 text-[10px] font-mono leading-relaxed p-4 rounded-2xl border transition-colors duration-300 ${currentTheme.bgSubCard} ${currentTheme.borderCard}`}>
            <div>
              <p><span className={`font-sans font-black uppercase ${currentTheme.textTertiary}`}>Patient:</span> <span className={currentTheme.textPrimary}>{reportEntry.patientName || 'Not Set'}</span></p>
              <p className="mt-1"><span className={`font-sans font-black uppercase ${currentTheme.textTertiary}`}>Email:</span> <span className={currentTheme.textPrimary}>{currentUser.email || 'Not Set'}</span></p>
              <p className="mt-1"><span className={`font-sans font-black uppercase ${currentTheme.textTertiary}`}>Date Range:</span> <span className={currentTheme.textPrimary}>{reportEntry.weekStart} to {reportEntry.weekEnd}</span></p>
            </div>
            <div>
              <p><span className={`font-sans font-black uppercase ${currentTheme.textTertiary}`}>Tracker Type:</span> <span className={`uppercase font-bold ${currentTheme.textPrimary}`}>{reportEntry.trackerType}</span></p>
              <p className="mt-1"><span className={`font-sans font-black uppercase ${currentTheme.textTertiary}`}>Period Length:</span> <span className={currentTheme.textPrimary}>{reportLength} Days</span></p>
              <p className="mt-1"><span className={`font-sans font-black uppercase ${currentTheme.textTertiary}`}>Format Standard:</span> <span className={currentTheme.textPrimary}>Confidential localized database</span></p>
            </div>
          </div>
        </div>

        {/* SECTION 1: DATA TABLE */}
        <div className="flex flex-col gap-3">
          <h3 className={`text-xs font-black uppercase tracking-wider ${currentTheme.textPrimary}`}>
            Section 1 — Data Table
          </h3>

          <div className="overflow-x-auto select-none">
            <table className={`w-full text-left border-collapse text-[10px] font-mono border ${currentTheme.borderCard}`}>
              <thead>
                <tr className={`border-b font-sans font-bold uppercase text-[9px] tracking-wider ${currentTheme.bgSubCard} ${currentTheme.borderCard} ${currentTheme.textSecondary}`}>
                  <th className={`p-2 border-r ${currentTheme.borderCard}`}>Symptom Measure</th>
                  {Array.from({ length: reportLength }).map((_, dIdx) => (
                    <th key={dIdx} className={`p-1 text-center border-r min-w-[28px] ${currentTheme.borderCard}`}>D{dIdx + 1}</th>
                  ))}
                  <th className={`p-2 text-center ${currentTheme.bgSubCard}`}>Average</th>
                </tr>
              </thead>
              <tbody>
                {activeSymptomList.map((symObj) => {
                  const dailyScores = reportEntry.ratings[symObj.id] || Array(reportLength).fill(0);
                  const sum = dailyScores.reduce((acc, curr) => acc + (curr || 0), 0);
                  const average = Number((sum / reportLength).toFixed(1));

                  return (
                    <tr key={symObj.id} className={`border-b ${currentTheme.isDark ? 'border-[#334155]/40 hover:bg-slate-700/10' : 'border-slate-100 hover:bg-slate-50/40'}`}>
                      <td className={`p-2 border-r font-sans font-semibold ${currentTheme.borderCard} ${currentTheme.textPrimary}`}>{symObj.name}</td>
                      {Array.from({ length: reportLength }).map((_, dIdx) => {
                        const score = dailyScores[dIdx] ?? 0;
                        return (
                          <td key={dIdx} className={`p-1 border-r text-center ${currentTheme.borderCard} ${currentTheme.textSecondary}`}>
                            {score}
                          </td>
                        );
                      })}
                      <td className={`p-2 text-center font-bold ${currentTheme.textPrimary} ${currentTheme.bgSubCard}`}>{average}</td>
                    </tr>
                  );
                })}

                {/* Sadness level row for depression trackers */}
                {hasDep && (() => {
                  const sSum = Array.from({ length: reportLength }).reduce<number>((acc, _, idx) => acc + getSadnessScoreForDay(idx), 0);
                  const sAvg = Number((sSum / reportLength).toFixed(1));
                  return (
                    <tr className={`border-b ${currentTheme.bgSubCard} ${currentTheme.borderCard}`}>
                      <td className={`p-2 border-r font-sans font-black ${currentTheme.borderCard} ${currentTheme.textPrimary}`}>Sadness Level Row</td>
                      {Array.from({ length: reportLength }).map((_, dIdx) => {
                        const score = getSadnessScoreForDay(dIdx);
                        return (
                          <td key={dIdx} className={`p-1 border-r text-center font-bold ${currentTheme.borderCard} ${currentTheme.textPrimary}`}>
                            {score}
                          </td>
                        );
                      })}
                      <td className={`p-2 text-center font-bold ${currentTheme.textPrimary} ${currentTheme.isDark ? 'bg-slate-800' : 'bg-slate-100/50'}`}>
                        {sAvg}
                      </td>
                    </tr>
                  );
                })()}

                {/* Medicines List Row inside Table Bottom */}
                <tr className={`font-sans border-t ${currentTheme.bgSubCard} ${currentTheme.borderCard}`}>
                  <td colSpan={reportLength + 2} className={`p-3 text-[10px] leading-normal font-medium ${currentTheme.textSecondary}`}>
                    <span className={`font-black uppercase tracking-wider block mb-1 ${currentTheme.textPrimary}`}>Recorded Medicines</span>
                    {reportEntry.medicines && reportEntry.medicines.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5 mt-1.5 font-mono">
                        {reportEntry.medicines.map((m, mIdx) => (
                          <span key={m.id || mIdx} className={`border px-2.5 py-1 rounded-md text-[9.5px] ${currentTheme.bgCard} ${currentTheme.borderCard} ${currentTheme.textPrimary}`}>
                            {m.name} ({m.dosage})
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className={`italic ${currentTheme.textTertiary}`}>No medicines listed for this active analysis timeline.</span>
                    )}
                  </td>
                </tr>

              </tbody>
            </table>
          </div>
        </div>

        {/* SECTION 2: GRAPH */}
        <div className={`flex flex-col gap-3 min-h-[295px] ${isGeneratingPdf ? '' : 'no-print'}`}>
          <h3 className={`text-xs font-black uppercase tracking-wider font-sans ${currentTheme.textPrimary}`}>
            Section 2 — Graph
          </h3>

          <div className={`border rounded-2xl p-4 w-full h-[250px] flex items-center justify-center ${isGeneratingPdf ? 'w-[calc(100%-8px)]' : 'no-print'} ${currentTheme.bgSubCard} ${currentTheme.borderCard}`}>
            <ResponsiveContainer width="100%" height={210}>
              <LineChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={currentTheme.isDark ? '#334155' : '#cbd5e1'} />
                <XAxis dataKey="name" tick={{ fontSize: 9, fill: currentTheme.isDark ? '#cbd5e1' : '#64748b' }} stroke={currentTheme.isDark ? '#475569' : '#cbd5e1'} />
                <YAxis tick={{ fontSize: 9, fill: currentTheme.isDark ? '#cbd5e1' : '#64748b' }} stroke={currentTheme.isDark ? '#475569' : '#cbd5e1'} />
                <Tooltip contentStyle={{ backgroundColor: currentTheme.isDark ? '#1e293b' : '#fff', color: currentTheme.isDark ? '#f8fafc' : '#0f172a', fontSize: '11px', border: `1px solid ${currentTheme.isDark ? '#475569' : '#cbd5e1'}`, borderRadius: '6px' }} />
                <Line 
                  type="monotone" 
                  dataKey="Symptom Load" 
                  stroke={currentTheme.isDark ? '#0ea5e9' : '#1d6b9d'} 
                  strokeWidth={2}
                  dot={{ r: 4.5, stroke: currentTheme.isDark ? '#38bdf8' : '#1b5e82', strokeWidth: 1.5, fill: currentTheme.isDark ? '#1e293b' : '#fff' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* SECTION 3: PARAGRAPH SUMMARY */}
        <div className="flex flex-col gap-3">
          <h3 className={`text-xs font-black uppercase tracking-wider font-sans ${currentTheme.textPrimary}`}>
            Section 3 — Paragraph Summary
          </h3>
          
          <div className={`border p-5 rounded-2xl ${currentTheme.bgSubCard} ${currentTheme.borderCard}`}>
            <p className={`text-xs leading-relaxed font-medium ${currentTheme.textSecondary}`}>
              {compileParagraphSummary(reportEntry)}
            </p>
          </div>
        </div>

      </div>

      {/* Navigation Back Panel controls */}
      <div className="flex justify-between items-center no-print mt-2 gap-3 pb-8">
        <button
          onClick={onReturn}
          className={`text-xs font-bold flex items-center gap-1.5 border rounded-xl py-2.5 px-5 transition-all cursor-pointer shadow-xs ${currentTheme.btnSecondary}`}
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return Setup</span>
        </button>

        <button
          onClick={onGoToArchives}
          className={`text-xs font-bold flex items-center gap-1.5 border rounded-xl py-2.5 px-5 transition-all cursor-pointer shadow-xs ${currentTheme.btnSecondary}`}
        >
          <History className="w-4 h-4" />
          <span>Past Archives</span>
        </button>
      </div>

    </div>
  );
};
