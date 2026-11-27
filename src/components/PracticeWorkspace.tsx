import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Wrench,
  Zap,
  Bookmark,
  ArrowRight,
  RotateCcw,
  Terminal,
} from 'lucide-react';
import { ALL_LESSONS, CURRICULUM_MODULES } from '../data/curriculum';
import { TROUBLESHOOTING_SCENARIOS } from '../data/protocolsAndPackets';
import { LearnerProgress } from '../data/types';
import { calculateSubnet } from '../engine/subnetting';

interface PracticeWorkspaceProps {
  progress: LearnerProgress;
  quizAverage: number | null;
  onSelectLesson: (lessonId: string) => void;
  onMarkScenarioSolved: (scenarioId: string) => void;
  onResetProgress: () => void;
}

type PracticeTab = 'dashboard' | 'troubleshooting' | 'drills';

interface DrillItem {
  id: string;
  category: 'Subnetting' | 'Ports' | 'OSI';
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

function generateSubnetDrill(seed: number): DrillItem {
  const cases = [
    { ip: '192.168.50.130', cidr: 26 },
    { ip: '10.10.20.75', cidr: 25 },
    { ip: '172.16.4.200', cidr: 27 },
    { ip: '192.168.88.45', cidr: 28 },
    { ip: '10.0.15.19', cidr: 29 },
  ];
  const pick = cases[seed % cases.length];
  const calc = calculateSubnet(pick.ip, pick.cidr);
  const wrong1 = calculateSubnet(pick.ip, Math.max(24, pick.cidr - 1)).networkAddress;
  const wrong2 = calc.broadcastAddress;
  const wrong3 = calc.firstUsable;
  const opts = Array.from(new Set([calc.networkAddress, wrong1, wrong2, wrong3]));
  while (opts.length < 4) opts.push('10.0.0.0');
  const shuffled = [...opts].sort((a, b) => ((a.length + seed) % 3) - ((b.length + seed) % 3));
  return {
    id: `sub-${seed}`,
    category: 'Subnetting',
    question: `What is the Network Address for host ${pick.ip}/${pick.cidr}?`,
    options: shuffled,
    correctIndex: shuffled.indexOf(calc.networkAddress),
    explanation: `Subnet mask for /${pick.cidr} is ${calc.subnetMask} (block size ${calc.totalAddresses}). Bitwise AND yields network ${calc.networkAddress}, usable range ${calc.firstUsable} – ${calc.lastUsable}.`,
  };
}

const STATIC_DRILLS: DrillItem[] = [
  {
    id: 'port-1',
    category: 'Ports',
    question: 'Which TCP port does BGP-4 use to establish neighbor peering sessions?',
    options: ['TCP 22', 'TCP 179', 'UDP 53', 'TCP 443'],
    correctIndex: 1,
    explanation: 'BGP-4 (RFC 4271) establishes reliable peer sessions over TCP port 179.',
  },
  {
    id: 'port-2',
    category: 'Ports',
    question: 'Which UDP ports carry DHCP Server and DHCP Client DORA onboarding messages?',
    options: ['UDP 67 & 68', 'UDP 161 & 162', 'UDP 500 & 4500', 'TCP 80 & 443'],
    correctIndex: 0,
    explanation: 'DHCP servers listen on UDP 67 and clients receive replies on UDP 68.',
  },
  {
    id: 'osi-1',
    category: 'OSI',
    question: 'At which OSI layer does IEEE 802.1Q VLAN tagging operate?',
    options: ['Layer 1 (Physical)', 'Layer 2 (Data Link)', 'Layer 3 (Network)', 'Layer 4 (Transport)'],
    correctIndex: 1,
    explanation: '802.1Q inserts a 4-byte VLAN tag inside the Layer 2 Ethernet frame header.',
  },
  {
    id: 'port-3',
    category: 'Ports',
    question: 'Which UDP port encapsulates VXLAN Layer 2 overlay frames in Spine-Leaf data centers?',
    options: ['UDP 123', 'UDP 514', 'UDP 4789', 'TCP 3389'],
    correctIndex: 2,
    explanation: 'RFC 7348 standardizes UDP port 4789 for VXLAN tunnel endpoints (VTEPs).',
  },
];

export const PracticeWorkspace: React.FC<PracticeWorkspaceProps> = ({
  progress,
  quizAverage,
  onSelectLesson,
  onMarkScenarioSolved,
  onResetProgress,
}) => {
  const [tab, setTab] = useState<PracticeTab>('dashboard');

  // Troubleshooting lab state
  const [activeScenarioId, setActiveScenarioId] = useState(TROUBLESHOOTING_SCENARIOS[0].id);
  const [scenarioChoice, setScenarioChoice] = useState<Record<string, number>>({});

  // Speed drills state
  const [drillIdx, setDrillIdx] = useState(0);
  const [drillPicked, setDrillPicked] = useState<number | null>(null);
  const [streak, setStreak] = useState(0);

  const drills = useMemo<DrillItem[]>(
    () => [
      generateSubnetDrill(0),
      STATIC_DRILLS[0],
      generateSubnetDrill(1),
      STATIC_DRILLS[1],
      generateSubnetDrill(2),
      STATIC_DRILLS[2],
      generateSubnetDrill(3),
      STATIC_DRILLS[3],
    ],
    []
  );
  const currentDrill = drills[drillIdx % drills.length];

  const activeScenario =
    TROUBLESHOOTING_SCENARIOS.find((s) => s.id === activeScenarioId) ??
    TROUBLESHOOTING_SCENARIOS[0];

  const completionPct = Math.round(
    (progress.completedLessons.length / Math.max(1, ALL_LESSONS.length)) * 100
  );

  // Recommend next incomplete lesson
  const recommendedLesson =
    ALL_LESSONS.find((l) => !progress.completedLessons.includes(l.id)) ?? ALL_LESSONS[0];

  const weakLessons = ALL_LESSONS.filter((l) => {
    const q = progress.quizScores[l.id];
    return q && q.score / Math.max(1, q.total) < 0.8;
  });

  const bookmarkedLessons = ALL_LESSONS.filter((l) => progress.bookmarks.includes(l.id));

  const handleDrillAnswer = (optIdx: number) => {
    if (drillPicked !== null) return;
    setDrillPicked(optIdx);
    if (optIdx === currentDrill.correctIndex) {
      setStreak((s) => s + 1);
    } else {
      setStreak(0);
    }
  };

  return (
    <div className="flex flex-1 min-w-0 flex-col p-2.5 sm:p-3 lg:h-full lg:overflow-hidden">
      <section aria-label="Practice and progress" className="nl-sheet flex flex-1 min-w-0 flex-col p-4 sm:p-5 overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-[var(--line)] shrink-0">
          <div>
            <div className="text-[11px] font-semibold text-[var(--muted)]">
              Learning Management &amp; Practical Mastery
            </div>
            <h1 className="text-[22px] font-extrabold text-[var(--ink)] leading-tight">
              Practice, Troubleshooting &amp; Progress
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {([
              { id: 'dashboard', label: 'Progress Dashboard', icon: Award },
              { id: 'troubleshooting', label: `Troubleshooting (${progress.solvedScenarios.length}/${TROUBLESHOOTING_SCENARIOS.length})`, icon: Wrench },
              { id: 'drills', label: 'CIDR & Port Drills', icon: Zap },
            ] as const).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={
                    active
                      ? 'nl-btn-pop-sm flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-bold cursor-pointer'
                      : 'nl-btn-ghost flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-semibold cursor-pointer'
                  }
                  style={
                    active
                      ? { backgroundColor: 'var(--green)', color: 'var(--green-ink)' }
                      : undefined
                  }
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="nl-scroll flex-1 overflow-y-auto pt-4 pr-1 space-y-5">
          {/* 1. PROGRESS DASHBOARD */}
          {tab === 'dashboard' && (
            <div className="space-y-4">
              {/* Top KPI Row */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="nl-card p-3.5" style={{ backgroundColor: 'var(--green-tile)' }}>
                  <div className="text-[10.5px] font-bold uppercase text-[var(--muted)]">
                    Course Completion
                  </div>
                  <div className="mt-1 text-[24px] font-extrabold text-[var(--ink)]">
                    {completionPct}%
                  </div>
                  <div className="text-[11px] text-[var(--ink-2)]">
                    {progress.completedLessons.length} of {ALL_LESSONS.length} lessons completed
                  </div>
                </div>

                <div className="nl-card p-3.5" style={{ backgroundColor: 'var(--violet-tile)' }}>
                  <div className="text-[10.5px] font-bold uppercase text-[var(--muted)]">
                    Quiz Accuracy
                  </div>
                  <div className="mt-1 text-[24px] font-extrabold text-[var(--ink)]">
                    {quizAverage !== null ? `${quizAverage}%` : '—'}
                  </div>
                  <div className="text-[11px] text-[var(--ink-2)]">
                    {Object.keys(progress.quizScores).length} quizzes graded
                  </div>
                </div>

                <div className="nl-card p-3.5" style={{ backgroundColor: 'var(--amber)' }}>
                  <div className="text-[10.5px] font-bold uppercase text-[var(--muted)]">
                    Incident Cases Solved
                  </div>
                  <div className="mt-1 text-[24px] font-extrabold text-[var(--ink)]">
                    {progress.solvedScenarios.length} / {TROUBLESHOOTING_SCENARIOS.length}
                  </div>
                  <div className="text-[11px] text-[var(--ink-2)]">
                    OSI troubleshooting labs
                  </div>
                </div>

                <div className="nl-card p-3.5">
                  <div className="text-[10.5px] font-bold uppercase text-[var(--muted)]">
                    Saved &amp; Notes
                  </div>
                  <div className="mt-1 text-[24px] font-extrabold text-[var(--ink)]">
                    {progress.bookmarks.length} / {Object.values(progress.notes).filter(Boolean).length}
                  </div>
                  <div className="text-[11px] text-[var(--muted)]">
                    Bookmarks · Lesson notes
                  </div>
                </div>
              </div>

              {/* Continue Learning + Recommended Path */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-7 nl-card p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[15px] font-extrabold text-[var(--ink)]">
                      Curriculum Mastery by Level (00 – 10)
                    </h2>
                    <button
                      type="button"
                      onClick={() => onSelectLesson(recommendedLesson.id)}
                      className="nl-btn-pop-sm flex items-center gap-1.5 rounded-lg px-3 py-1 text-[11.5px] font-bold cursor-pointer"
                      style={{ backgroundColor: 'var(--green)', color: 'var(--green-ink)' }}
                    >
                      Continue: {recommendedLesson.title}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="space-y-2">
                    {CURRICULUM_MODULES.map((mod) => {
                      const done = mod.lessons.filter((l) =>
                        progress.completedLessons.includes(l.id)
                      ).length;
                      const pct = Math.round((done / mod.lessons.length) * 100);
                      return (
                        <div key={mod.id} className="space-y-1">
                          <div className="flex items-center justify-between text-[12px]">
                            <button
                              type="button"
                              onClick={() => onSelectLesson(mod.lessons[0].id)}
                              className="font-bold text-[var(--ink)] hover:underline text-left cursor-pointer"
                            >
                              {mod.number}. {mod.title}
                            </button>
                            <span className="text-[11px] text-[var(--muted)]">
                              {done}/{mod.lessons.length} ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--paper)] border border-[var(--line)]">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{ width: `${pct}%`, backgroundColor: mod.folderColor }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Right Column: Bookmarks, Weak Topics & Reset */}
                <div className="lg:col-span-5 space-y-3">
                  <div className="nl-card p-4 space-y-2.5">
                    <h2 className="flex items-center gap-1.5 text-[14px] font-extrabold text-[var(--ink)]">
                      <Bookmark className="h-4 w-4" />
                      Bookmarked Lessons
                    </h2>
                    {bookmarkedLessons.length === 0 ? (
                      <p className="text-[12px] text-[var(--muted)]">
                        Click &ldquo;Save&rdquo; on any lesson header to bookmark key topics here.
                      </p>
                    ) : (
                      <ul className="space-y-1.5">
                        {bookmarkedLessons.map((l) => (
                          <li key={l.id}>
                            <button
                              type="button"
                              onClick={() => onSelectLesson(l.id)}
                              className="flex w-full items-center justify-between rounded-lg border border-[var(--line)] bg-[var(--surface-elevated)] px-3 py-2 text-left text-[12px] font-bold text-[var(--ink)] hover:border-[var(--ink)] cursor-pointer"
                            >
                              <span>{l.title}</span>
                              <ArrowRight className="h-3.5 w-3.5 text-[var(--muted)]" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="nl-card p-4 space-y-2.5">
                    <h2 className="text-[14px] font-extrabold text-[var(--ink)]">
                      Topics to Review
                    </h2>
                    {weakLessons.length === 0 ? (
                      <p className="text-[12px] text-[var(--muted)]">
                        No weak topics detected yet. Complete lesson quizzes to track mastery gaps automatically.
                      </p>
                    ) : (
                      weakLessons.map((l) => (
                        <button
                          key={l.id}
                          type="button"
                          onClick={() => onSelectLesson(l.id)}
                          className="flex w-full items-center justify-between rounded-lg border border-[var(--coral-line)] bg-[var(--coral)] px-3 py-2 text-left text-[12px] font-bold text-[var(--coral-ink)] cursor-pointer"
                        >
                          <span>{l.title}</span>
                          <span>
                            {progress.quizScores[l.id].score}/{progress.quizScores[l.id].total}
                          </span>
                        </button>
                      ))
                    )}
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={onResetProgress}
                      className="nl-btn-ghost flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-bold text-[var(--muted)] hover:text-[var(--coral-ink)] cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reset Local Progress
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. TROUBLESHOOTING SCENARIOS LAB */}
          {tab === 'troubleshooting' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-4 space-y-2">
                {TROUBLESHOOTING_SCENARIOS.map((sc) => {
                  const active = sc.id === activeScenario.id;
                  const solved = progress.solvedScenarios.includes(sc.id);
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => setActiveScenarioId(sc.id)}
                      className={
                        active
                          ? 'nl-btn-pop-sm w-full rounded-xl p-3 text-left cursor-pointer'
                          : 'nl-card w-full p-3 text-left hover:border-[var(--ink)] transition-colors cursor-pointer'
                      }
                      style={
                        active
                          ? { backgroundColor: 'var(--green)', color: 'var(--green-ink)' }
                          : undefined
                      }
                    >
                      <div className="flex items-center justify-between text-[10.5px] font-bold opacity-80">
                        <span>{sc.difficulty} · {sc.osiLayer}</span>
                        {solved && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                      </div>
                      <div className="mt-1 text-[12.5px] font-extrabold text-[var(--ink)]">
                        {sc.title}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="lg:col-span-8 nl-card p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-[17px] font-extrabold text-[var(--ink)]">
                    {activeScenario.title}
                  </h2>
                  <span className="rounded-md border border-[var(--ink)] bg-[var(--amber)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--amber-ink)]">
                    {activeScenario.osiLayer}
                  </span>
                </div>

                <div className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-3.5 text-[12.5px] text-[var(--ink)]">
                  <strong>Incident Ticket:</strong> {activeScenario.ticket}
                  <ul className="mt-2 list-disc pl-5 space-y-1 text-[12px] text-[var(--ink-2)]">
                    {activeScenario.symptoms.map((sym, i) => (
                      <li key={i}>{sym}</li>
                    ))}
                  </ul>
                </div>

                {/* Diagnostic CLI Evidence */}
                <div className="rounded-xl border border-[var(--ink)] bg-[#1d1b18] p-3.5 text-[#efe6d6] space-y-2.5">
                  <div className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-[#b2d491]">
                    <Terminal className="h-3.5 w-3.5" />
                    Captured Diagnostic Evidence
                  </div>
                  {activeScenario.diagnosticOutputs.map((d, i) => (
                    <div key={i} className="text-[11.5px]">
                      <div className="font-bold text-[#b2d491]">$ {d.command}</div>
                      <pre className="mt-0.5 whitespace-pre-wrap text-[#efe6d6] font-mono">
                        {d.output}
                      </pre>
                    </div>
                  ))}
                </div>

                <div className="space-y-2">
                  <p className="text-[13px] font-extrabold text-[var(--ink)]">
                    {activeScenario.question}
                  </p>
                  <div className="space-y-2">
                    {activeScenario.options.map((opt, idx) => {
                      const picked = scenarioChoice[activeScenario.id];
                      const isPicked = picked === idx;
                      let bg = 'var(--surface-elevated)';
                      if (isPicked) {
                        bg = opt.isCorrect ? 'var(--green)' : 'var(--coral)';
                      }
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setScenarioChoice((prev) => ({ ...prev, [activeScenario.id]: idx }));
                            if (opt.isCorrect) onMarkScenarioSolved(activeScenario.id);
                          }}
                          className="w-full rounded-xl border border-[var(--line-strong)] p-3 text-left text-[12px] hover:border-[var(--ink)] transition-colors cursor-pointer"
                          style={{ backgroundColor: bg, color: 'var(--ink)' }}
                        >
                          <div className="font-bold">
                            {String.fromCharCode(65 + idx)}. {opt.label}
                          </div>
                          {isPicked && (
                            <p className="mt-1.5 text-[11.5px] opacity-90">{opt.feedback}</p>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {scenarioChoice[activeScenario.id] !== undefined &&
                  activeScenario.options[scenarioChoice[activeScenario.id]]?.isCorrect && (
                    <div className="rounded-xl border border-[var(--green-tile-line)] bg-[var(--green-tile)] p-3 text-[12px] text-[var(--ink)]">
                      <strong>Production Remediation:</strong> {activeScenario.remediation}
                    </div>
                  )}
              </div>
            </div>
          )}

          {/* 3. CIDR & PORT SPEED DRILLS */}
          {tab === 'drills' && (
            <div className="mx-auto max-w-[680px] nl-card p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="rounded-full border border-[var(--ink)] bg-[var(--violet)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--violet-ink)]">
                  {currentDrill.category} Drill #{(drillIdx % drills.length) + 1} / {drills.length}
                </span>
                <span className="text-[12px] font-extrabold text-[var(--green-ink)]">
                  Current Streak: {streak}
                </span>
              </div>

              <h2 className="text-[18px] font-extrabold text-[var(--ink)]">
                {currentDrill.question}
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {currentDrill.options.map((opt, idx) => {
                  const isCorrect = idx === currentDrill.correctIndex;
                  const isChosen = drillPicked === idx;
                  let bg = 'var(--surface-elevated)';
                  if (drillPicked !== null) {
                    if (isCorrect) bg = 'var(--green)';
                    else if (isChosen) bg = 'var(--coral)';
                  }
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={drillPicked !== null}
                      onClick={() => handleDrillAnswer(idx)}
                      className="nl-btn-pop-sm rounded-xl p-3.5 text-left text-[13px] font-bold cursor-pointer disabled:cursor-default"
                      style={{ backgroundColor: bg, color: 'var(--ink)' }}
                    >
                      {String.fromCharCode(65 + idx)}. {opt}
                    </button>
                  );
                })}
              </div>

              {drillPicked !== null && (
                <div className="space-y-3">
                  <div className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-3.5 text-[12px] text-[var(--ink)]">
                    <strong>Explanation:</strong> {currentDrill.explanation}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDrillPicked(null);
                      setDrillIdx((i) => i + 1);
                    }}
                    className="nl-btn-pop flex items-center gap-1.5 rounded-lg px-4 py-2 text-[12.5px] font-extrabold cursor-pointer"
                    style={{ backgroundColor: 'var(--green)', color: 'var(--green-ink)' }}
                  >
                    Next Drill Question
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
