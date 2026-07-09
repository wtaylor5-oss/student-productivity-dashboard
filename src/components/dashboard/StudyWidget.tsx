"use client";

import { useEffect, useRef, useState } from "react";

interface StudySession {
  id: string;
  subject: string;
  duration: number;
  date: string;
}

interface Props {
  onSessionSaved?: () => void; // lets dashboard refresh analytics
}

export default function StudyWidget({ onSessionSaved }: Props) {
  // --- Timer state ---
  const [isRunning, setIsRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0); // seconds
  const [subject, setSubject] = useState("");
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number | null>(null);

  // --- Manual log state ---
  const [showManual, setShowManual] = useState(false);
  const [manualSubject, setManualSubject] = useState("");
  const [manualMinutes, setManualMinutes] = useState("");
  const [manualDate, setManualDate] = useState(
    new Date().toISOString().split("T")[0]
  );

  // --- Session list ---
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchSessions();
  }, []);

  async function fetchSessions() {
    setLoading(true);
    try {
      const res = await fetch("/api/study-sessions");
      const data = await res.json();
      setSessions(data);
    } catch {
      setError("Failed to load sessions.");
    } finally {
      setLoading(false);
    }
  }

  // --- Timer logic ---
  function startTimer() {
    if (!subject.trim()) {
      setError("Enter a subject before starting.");
      return;
    }
    setError("");
    setIsRunning(true);
    startTimeRef.current = Date.now() - elapsed * 1000;
    intervalRef.current = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTimeRef.current!) / 1000));
    }, 1000);
  }

  function pauseTimer() {
    setIsRunning(false);
    if (intervalRef.current) clearInterval(intervalRef.current);
  }

  async function stopAndSave() {
    pauseTimer();
    const minutes = Math.round(elapsed / 60);
    if (minutes < 1) {
      setError("Session must be at least 1 minute.");
      return;
    }
    await saveSession(subject, minutes, new Date().toISOString());
    setElapsed(0);
    setSubject("");
  }

  function resetTimer() {
    pauseTimer();
    setElapsed(0);
    setError("");
  }

  // --- Save helper ---
  async function saveSession(sub: string, duration: number, date: string) {
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/study-sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject: sub, duration, date }),
      });
      if (!res.ok) {
        const d = await res.json();
        setError(d.error || "Failed to save.");
        return;
      }
      await fetchSessions();
      onSessionSaved?.();
    } catch {
      setError("Network error.");
    } finally {
      setSaving(false);
    }
  }

  // --- Manual log submit ---
  async function handleManualSubmit() {
    const mins = parseInt(manualMinutes);
    if (!manualSubject.trim() || isNaN(mins) || mins < 1) {
      setError("Enter a valid subject and duration.");
      return;
    }
    await saveSession(manualSubject, mins, new Date(manualDate).toISOString());
    setManualSubject("");
    setManualMinutes("");
    setManualDate(new Date().toISOString().split("T")[0]);
    setShowManual(false);
  }

  // --- Delete ---
  async function handleDelete(id: string) {
    try {
      await fetch(`/api/study-sessions/${id}`, { method: "DELETE" });
      setSessions((prev) => prev.filter((s) => s.id !== id));
      onSessionSaved?.();
    } catch {
      setError("Failed to delete.");
    }
  }

  // Format seconds → mm:ss
  function formatElapsed(s: number) {
    const m = Math.floor(s / 60).toString().padStart(2, "0");
    const sec = (s % 60).toString().padStart(2, "0");
    return `${m}:${sec}`;
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6 flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
          Study Timer
        </h2>
        <button
          onClick={() => setShowManual((v) => !v)}
          className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
        >
          {showManual ? "Use timer" : "Log manually"}
        </button>
      </div>

      {error && (
        <p className="text-sm text-red-500">{error}</p>
      )}

      {/* ── Live timer ── */}
      {!showManual && (
        <div className="flex flex-col gap-3">
          <input
            type="text"
            placeholder="Subject (e.g. Algorithms)"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            disabled={isRunning}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 px-3 py-2 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
          />
          <div className="text-4xl font-mono font-bold text-center text-gray-900 dark:text-white tracking-widest py-2">
            {formatElapsed(elapsed)}
          </div>
          <div className="flex gap-2 justify-center">
            {!isRunning ? (
              <button
                onClick={startTimer}
                className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors"
              >
                {elapsed > 0 ? "Resume" : "Start"}
              </button>
            ) : (
              <button
                onClick={pauseTimer}
                className="px-5 py-2 rounded-lg bg-yellow-500 hover:bg-yellow-600 text-white text-sm font-medium transition-colors"
              >
                Pause
              </button>
            )}
            {elapsed > 0 && (
              <>
                <button
                  onClick={stopAndSave}
                  disabled={saving}
                  className="px-5 py-2 rounded-lg bg-green-600 hover:bg-green-700 text-white text-sm font-medium transition-colors disabled:opacity-50"
                >
                  {saving ? "Saving…" : "Save"}
                </button>
                <button
                  onClick={resetTimer}
                  className="px-5 py-2 rounded-lg bg-gray-200 dark:bg-gray-600 hover:bg-gray-300 dark:hover:bg-gray-500 text-gray-700 dark:text-white text-sm font-medium transition-colors"
                >
                  Reset
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* ── Manual log ── */}
      {showManual && (
        <div className="flex flex-col gap-3">
          <input
            type="text"
            placeholder="Subject"
            value={manualSubject}
            onChange={(e) => setManualSubject(e.target.value)}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 px-3 py-2 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <input
            type="number"
            placeholder="Duration (minutes)"
            value={manualMinutes}
            onChange={(e) => setManualMinutes(e.target.value)}
            min={1}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 px-3 py-2 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <input
            type="date"
            value={manualDate}
            onChange={(e) => setManualDate(e.target.value)}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 px-3 py-2 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            onClick={handleManualSubmit}
            disabled={saving}
            className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors disabled:opacity-50"
          >
            {saving ? "Saving…" : "Log Session"}
          </button>
        </div>
      )}

      {/* ── Recent sessions ── */}
      <div>
        <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">
          Recent Sessions
        </h3>
        {loading ? (
          <p className="text-sm text-gray-400">Loading…</p>
        ) : sessions.length === 0 ? (
          <p className="text-sm text-gray-400">No sessions logged yet.</p>
        ) : (
          <ul className="flex flex-col gap-2 max-h-52 overflow-y-auto pr-1">
            {sessions.map((s) => (
              <li
                key={s.id}
                className="flex items-center justify-between text-sm bg-gray-50 dark:bg-gray-700 rounded-lg px-3 py-2"
              >
                <div>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {s.subject}
                  </span>
                  <span className="text-gray-500 dark:text-gray-400 ml-2">
                    {s.duration}m
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-gray-400 text-xs">
                    {new Date(s.date).toLocaleDateString()}
                  </span>
                  <button
                    onClick={() => handleDelete(s.id)}
                    className="text-red-400 hover:text-red-600 text-xs"
                  >
                    ✕
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}