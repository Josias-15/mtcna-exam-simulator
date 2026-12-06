import { useEffect, useState } from "react";
import bank from "./data/questions.json";

type Q = { id: number; type: "single" | "multiple"; question: string; code?: string; options: string[]; answer: string; explanation: string; chapter: string };
type Session = { name: string; ids: number[]; answers: Record<number, string[]>; startedAt: number; finishedAt?: number };

const KEY = "mtcna-session", DURATION = 3600_000, N = 25, PASS = 0.6, L = "ABCDEFGH";
const questions = (bank as unknown as Q[]).filter(
  (q) => q.options.length >= 2 && q.answer.length > 0 && [...q.answer].every((c) => L.indexOf(c) >= 0 && L.indexOf(c) < q.options.length)
);
const byId = (id: number) => questions.find((q) => q.id === id)!;
const pad = (n: number) => String(n).padStart(2, "0");
const fmt = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`; };
const shuffle = <T,>(a: T[]) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const load = (): Session | null => { try { const s = localStorage.getItem(KEY); return s ? JSON.parse(s) : null; } catch { return null; } };
const isCorrect = (q: Q, a: string[] = []) => a.length === q.answer.length && [...q.answer].every((c) => a.includes(c));

const Header = ({ children }: { children?: React.ReactNode }) => (
  <header className="fixed top-0 inset-x-0 z-10 bg-[#0b2a4a] text-white border-b-4 border-[#00a7e1]">
    <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
      <span className="font-bold tracking-wide">MTCNA <span className="text-[#00a7e1]">Exam</span></span>{children}
    </div>
  </header>
);
const Card = ({ children }: { children: React.ReactNode }) => <section className="border border-slate-200 rounded-md bg-white p-5 mb-4 shadow-sm">{children}</section>;
const Btn = ({ className = "", ...p }: React.ButtonHTMLAttributes<HTMLButtonElement>) => <button {...p} className={`px-4 py-2 rounded font-semibold text-sm disabled:opacity-40 ${className}`} />;

function Start({ onStart }: { onStart: (n: string) => void }) {
  const [name, setName] = useState("");
  const ok = questions.length >= N;
  return (<><Header /><main className="max-w-xl mx-auto pt-24 px-4"><Card>
    <h1 className="text-xl font-bold text-[#0b2a4a] mb-1">MTCNA Exam Simulator</h1>
    <p className="text-sm text-slate-600 mb-4">{N} questions · 60 minutes · pass mark 60% (15/25). No navigation between questions: scroll down to answer.</p>
    {!ok ? <p className="text-sm bg-red-50 border border-red-200 text-red-800 p-3 rounded">The exam cannot start: the question bank contains only {questions.length} valid questions and at least {N} are required.</p> : <>
      <label className="block text-sm font-semibold mb-1">Full name</label>
      <input value={name} onChange={(e) => setName(e.target.value)} className="w-full border border-slate-300 rounded px-3 py-2 mb-4 focus:outline-none focus:border-[#00a7e1]" placeholder="Candidate full name" />
      <Btn disabled={!name.trim()} onClick={() => onStart(name.trim())} className="bg-[#0b2a4a] text-white">Start exam</Btn></>}
  </Card></main></>);
}

function Exam({ s, setS, finish }: { s: Session; setS: (s: Session) => void; finish: () => void }) {
  const [now, setNow] = useState(Date.now());
  const [confirm, setConfirm] = useState(false);
  const [saved, setSaved] = useState(false);
  const left = s.startedAt + DURATION - now;
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { if (left <= 0) finish(); }, [left]);
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(s)); }, [s]);
  const pick = (q: Q, c: string) => {
    const cur = s.answers[q.id] ?? [];
    const next = q.type === "single" ? [c] : cur.includes(c) ? cur.filter((x) => x !== c) : [...cur, c].sort();
    setS({ ...s, answers: { ...s.answers, [q.id]: next } });
  };
  const unanswered = s.ids.filter((id) => !(s.answers[id]?.length)).length;
  return (<>
    <Header>
      <span className="text-sm truncate">{s.name}</span>
      <span className="flex items-center gap-3">
        <Btn onClick={() => { localStorage.setItem(KEY, JSON.stringify(s)); setSaved(true); setTimeout(() => setSaved(false), 1500); }} className="bg-[#00a7e1] text-[#0b2a4a] py-1">{saved ? "Saved" : "Save progress"}</Btn>
        <span className={`font-mono text-lg ${left < 300000 ? "text-red-300" : ""}`}>{fmt(left)}</span>
      </span>
    </Header>
    <main className="max-w-3xl mx-auto pt-20 px-4 pb-16">
      {s.ids.map((id, i) => { const q = byId(id); return (
        <Card key={id}>
          <p className="text-sm font-bold text-[#00a7e1] mb-1">Question {i + 1} of {N}</p>
          <p className="whitespace-pre-line font-medium mb-3">{q.question}</p>
          {q.code && <pre className="bg-slate-100 border border-slate-200 rounded p-3 text-xs overflow-x-auto mb-3">{q.code}</pre>}
          <p className="text-xs text-slate-500 mb-2">{q.type === "single" ? "Choose one answer." : "Choose all that apply."}</p>
          {q.options.map((o, k) => { const c = L[k]; return (
            <label key={c} className="flex items-start gap-3 py-1.5 cursor-pointer text-sm">
              <input type={q.type === "single" ? "radio" : "checkbox"} name={`q${id}`} checked={(s.answers[id] ?? []).includes(c)} onChange={() => pick(q, c)} className="mt-1 accent-[#0b2a4a]" />
              <span><b>{c}.</b> {o}</span>
            </label>); })}
        </Card>); })}
      <div className="text-center mt-6">
        {!confirm ? <Btn onClick={() => setConfirm(true)} className="bg-[#0b2a4a] text-white px-8">Finish</Btn> :
          <Card><p className="mb-3 text-sm">{unanswered > 0 ? `You have ${unanswered} unanswered question${unanswered > 1 ? "s" : ""}.` : "All questions are answered."} Submit the exam? You cannot change your answers afterwards.</p>
            <Btn onClick={finish} className="bg-[#0b2a4a] text-white mr-2">Yes, submit</Btn><Btn onClick={() => setConfirm(false)} className="border border-slate-300">Continue exam</Btn></Card>}
      </div>
    </main></>);
}

function Results({ s, restart }: { s: Session; restart: () => void }) {
  const qs = s.ids.map(byId);
  const correct = qs.filter((q) => isCorrect(q, s.answers[q.id])).length;
  const blank = qs.filter((q) => !s.answers[q.id]?.length).length;
  const wrong = N - correct - blank, pct = Math.round((correct / N) * 100), passed = correct / N >= PASS;
  const used = Math.min((s.finishedAt ?? s.startedAt) - s.startedAt, DURATION);
  const show = (q: Q, a: string[] = []) => a.length ? a.map((c) => `${c}. ${q.options[L.indexOf(c)]}`).join(" | ") : "No answer";
  return (<><Header><span className="text-sm">{s.name}</span></Header>
    <main className="max-w-3xl mx-auto pt-20 px-4 pb-16">
      <Card>
        <h1 className="text-xl font-bold text-[#0b2a4a] mb-3">Exam results</h1>
        <p className="text-sm text-slate-600 mb-4">{s.name} · {new Date(s.finishedAt ?? s.startedAt).toLocaleString("en-GB")}</p>
        <p className={`inline-block px-4 py-1 rounded font-bold text-white mb-4 ${passed ? "bg-green-700" : "bg-red-700"}`}>{passed ? "PASSED" : "FAILED"}</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
          {[["Score", `${correct} / ${N}`], ["Percentage", `${pct}%`], ["Time used", fmt(used)], ["Correct", correct], ["Incorrect", wrong], ["Unanswered", blank]].map(([k, v]) => (
            <div key={k as string} className="border border-slate-200 rounded p-3"><div className="text-slate-500 text-xs">{k}</div><div className="text-lg font-bold text-[#0b2a4a]">{v}</div></div>))}
        </div>
        <p className="text-xs text-slate-500 mt-3">Pass mark: 60% (at least 15 correct answers out of 25).</p>
      </Card>
      <h2 className="font-bold text-[#0b2a4a] mb-3">Detailed correction</h2>
      {qs.map((q, i) => { const a = s.answers[q.id]; const ok = isCorrect(q, a); return (
        <Card key={q.id}>
          <p className="text-sm font-bold mb-1"><span className="text-[#00a7e1]">Question {i + 1}</span> · <span className={ok ? "text-green-700" : "text-red-700"}>{ok ? "Correct" : a?.length ? "Incorrect" : "Unanswered"}</span></p>
          <p className="whitespace-pre-line font-medium mb-2">{q.question}</p>
          {q.code && <pre className="bg-slate-100 border border-slate-200 rounded p-3 text-xs overflow-x-auto mb-2">{q.code}</pre>}
          <p className="text-sm"><b>Your answer:</b> {show(q, a)}</p>
          <p className="text-sm"><b>Correct answer:</b> {show(q, [...q.answer])}</p>
          <p className="text-sm mt-2 text-slate-700"><b>Explanation:</b> {q.explanation}</p>
          <p className="text-xs mt-1 text-slate-500">Chapter: {q.chapter}</p>
        </Card>); })}
      <Btn onClick={restart} className="bg-[#0b2a4a] text-white">New exam</Btn>
    </main></>);
}

export default function App() {
  const [s, setS] = useState<Session | null>(() => { const x = load(); return x && x.ids.every((id) => questions.some((q) => q.id === id)) ? x : null; });
  const start = (name: string) => { const n: Session = { name, ids: shuffle(questions).slice(0, N).map((q) => q.id), answers: {}, startedAt: Date.now() }; localStorage.setItem(KEY, JSON.stringify(n)); setS(n); };
  const finish = () => setS((cur) => { if (!cur || cur.finishedAt) return cur; const n = { ...cur, finishedAt: Math.min(Date.now(), cur.startedAt + DURATION) }; localStorage.setItem(KEY, JSON.stringify(n)); return n; });
  if (!s) return <Start onStart={start} />;
  if (s.finishedAt) return <Results s={s} restart={() => { localStorage.removeItem(KEY); setS(null); }} />;
  return <Exam s={s} setS={setS} finish={finish} />;
}
