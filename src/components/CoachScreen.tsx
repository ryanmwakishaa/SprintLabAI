import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Sparkles, TrendingUp, TriangleAlert } from 'lucide-react';
import { useData, todayStr } from '../lib/data';
import { assessReadiness, analyseMetricProgress, shouldRecommendDeload } from '../lib/coach';
import { currentPhase, PHASE_DESCRIPTIONS } from '../lib/periodisation';
import { Card, PageHeader, SectionTitle } from './ui';
import type { PerformanceMetric } from '../lib/types';

interface ChatMessage { role: 'user' | 'assistant'; content: string }

interface Insight {
  tone: 'good' | 'warn' | 'bad' | 'info';
  title: string;
  body: string;
}

export default function CoachScreen() {
  const { sessions, readinessLogs, results, phases, profile } = useData();
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [voiceStatus, setVoiceStatus] = useState('Browser voice');

  async function speakReply(text: string) {
    if (!voiceEnabled || typeof window === 'undefined') return;
    window.speechSynthesis?.cancel();
    try {
      const response = await fetch('http://127.0.0.1:8000/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.detail || 'Piper is not ready');
      }
      const audioUrl = URL.createObjectURL(await response.blob());
      const audio = new Audio(audioUrl);
      audio.onended = () => URL.revokeObjectURL(audioUrl);
      audio.onerror = () => URL.revokeObjectURL(audioUrl);
      await audio.play();
      setVoiceStatus('Piper local voice');
    } catch {
      if (!('speechSynthesis' in window)) {
        setVoiceStatus('Voice unavailable');
        return;
      }
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1;
      utterance.pitch = 1;
      window.speechSynthesis.speak(utterance);
      setVoiceStatus('Browser voice (Piper not installed yet)');
    }
  }
  const today = todayStr();

  async function sendMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = message.trim();
    if (!trimmed || sending) return;
    const nextChat: ChatMessage[] = [...chat, { role: 'user', content: trimmed }];
    setChat(nextChat);
    setMessage('');
    setSending(true);
    setChatError(null);
    try {
      const todayReadiness = readinessLogs.find((r) => r.log_date === today);
      const recentSessions = sessions.slice(0, 7).map((s) => ({
        date: s.session_date,
        title: s.title,
        day_type: s.day_type,
        status: s.status,
        intensity: s.intensity,
        objective: s.objective,
      }));
      const response = await fetch('http://127.0.0.1:8000/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          athlete_context: profile ? {
            name: profile.display_name,
            events: profile.events,
            level: profile.level,
            background: profile.background,
            ambition: profile.ambition,
            height_cm: profile.height_cm,
            weight_kg: profile.weight_kg,
            personal_best_100m: profile.pb_100,
            personal_best_200m: profile.pb_200,
            gym_access: false,
            available_equipment: ['speed bands', 'resistance bands', 'ankle weights'],
          } : { gym_access: false, available_equipment: ['speed bands', 'resistance bands', 'ankle weights'] },
          session_context: {
            date: today,
            readiness: todayReadiness ? {
              score: todayReadiness.readiness_score,
              sleep_hours: todayReadiness.sleep_hours,
              soreness: todayReadiness.soreness,
              fatigue: todayReadiness.fatigue,
              energy: todayReadiness.energy,
            } : null,
            recent_sessions: recentSessions,
          },
          conversation_history: chat.slice(-10),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'The local coach could not respond.');
      setChat([...nextChat, { role: 'assistant', content: data.reply }]);
      speakReply(data.reply);
    } catch (error) {
      setChatError(error instanceof Error ? error.message : 'Could not reach the local coach.');
    } finally {
      setSending(false);
    }
  }

  const insights = useMemo<Insight[]>(() => {
    const out: Insight[] = [];
    const todayReadiness = readinessLogs.find((r) => r.log_date === today);
    const assessment = todayReadiness ? assessReadiness(todayReadiness, sessions) : null;

    // 1. Readiness insight
    if (assessment) {
      out.push({
        tone: assessment.status === 'ready' ? 'good' : assessment.status === 'modify' ? 'warn' : 'bad',
        title: `Readiness: ${assessment.headline}`,
        body: assessment.reasons.join(' '),
      });
    } else {
      out.push({
        tone: 'info',
        title: 'No readiness check logged today',
        body: 'Log your sleep, soreness and energy in the Recovery tab — my adjustments are only as good as the data you give me.',
      });
    }

    // 2. Consistency insight (last 7 days)
    const week = sessions.filter((s) => {
      const d = new Date();
      d.setDate(d.getDate() - 7);
      return s.session_date >= d.toISOString().slice(0, 10);
    });
    const completedCount = week.filter((s) => s.status === 'completed').length;
    const skippedCount = week.filter((s) => s.status === 'skipped').length;
    if (completedCount >= 5) {
      out.push({
        tone: 'good',
        title: `Strong week — ${completedCount} sessions completed`,
        body: 'Consistency is the biggest driver of adaptation. Keep the same rhythm next week; do not add extra volume on top of it.',
      });
    } else if (skippedCount >= 3) {
      out.push({
        tone: 'warn',
        title: `${skippedCount} sessions skipped in the last 7 days`,
        body: 'After time away, consistency matters more than intensity. If the planned sessions feel too big, tell me — reducing volume slightly and completing every session builds fitness faster than restarting after skipped days.',
      });
    }

    // 3. Deload recommendation
    if (shouldRecommendDeload(sessions)) {
      out.push({
        tone: 'warn',
        title: 'Deload recommended this week',
        body: 'You have accumulated a lot of high-intensity work recently. A deload week (volume down ~40%, intensity maintained at 90%+) lets your nervous system and tissues catch up so the next block builds on fresh legs.',
      });
    }

    // 4. Metric progress / plateau detection
    const keyMetrics: PerformanceMetric[] = ['10m', '20m', '30m', '60m', '100m', '200m', 'flying_20m'];
    for (const m of keyMetrics) {
      const a = analyseMetricProgress(results, m);
      if (a && a.plateau) {
        out.push({
          tone: 'warn',
          title: `Plateau detected in ${m}`,
          body: `${a.message} If this continues for another 2-3 weeks, we should change the stimulus: vary start positions, adjust rep ranges, or schedule a short deload before restarting progression.`,
        });
        break; // one plateau message is enough
      }
      if (a && a.improving && m === '100m') {
        out.push({
          tone: 'good',
          title: '100m is trending the right way',
          body: a.message,
        });
        break;
      }
    }

    // 5. Phase context
    const phase = currentPhase(phases, today);
    if (phase) {
      out.push({
        tone: 'info',
        title: `Current phase: ${phase}`,
        body: PHASE_DESCRIPTIONS[phase],
      });
    }

    // 6. Strength-to-weight context
    const bw = results.filter((r) => r.metric === 'bodyweight').sort((a, b) => (a.result_date < b.result_date ? 1 : -1))[0];
    const squat = results.filter((r) => r.metric === 'squat_1rm').sort((a, b) => (a.result_date < b.result_date ? 1 : -1))[0];
    if (bw && squat) {
      const ratio = squat.value / bw.value;
      if (ratio < 1.8) {
        out.push({
          tone: 'warn',
          title: 'Strength-to-weight ratio needs work',
          body: `Your squat is ${ratio.toFixed(2)}× bodyweight. Elite sprinters are typically 2.0-2.5×. With your gym background this is very trainable — keep progressing the trap bar deadlift and squat while holding bodyweight steady.`,
        });
      } else {
        out.push({
          tone: 'good',
          title: 'Solid strength base',
          body: `Squat at ${ratio.toFixed(2)}× bodyweight — strong for sprinting. Maintain this while speed work becomes the priority.`,
        });
      }
    }

    return out;
  }, [sessions, readinessLogs, results, phases, today]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Coach AI"
        subtitle="What I'm seeing across your training, recovery and results"
      />

      {profile && (
        <Card className="border-emerald-500/20 bg-emerald-500/5">
          <div className="flex items-start gap-3">
            <Sparkles size={18} className="mt-0.5 shrink-0 text-emerald-400" />
            <p className="text-sm leading-relaxed text-zinc-300">
              Coaching {profile.display_name} — {profile.level}, {profile.events}. {profile.background}.
              Goal: {profile.ambition}.
            </p>
          </div>
        </Card>
      )}

      <Card className="border-sky-500/20 bg-sky-500/[0.04]">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-white">Talk to your local AI coach</h2>
            <p className="mt-1 text-xs text-zinc-500">Powered by Qwen running on your computer. No OpenAI API required.</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (voiceEnabled) window.speechSynthesis?.cancel();
                setVoiceEnabled((enabled) => !enabled);
              }}
              className="rounded-full border border-white/10 px-2 py-1 text-[10px] font-medium text-zinc-300 hover:bg-white/5"
            >
              Voice: {voiceEnabled ? 'On' : 'Off'}
            </button>
            <span className="rounded-full border border-emerald-500/30 px-2 py-1 text-[10px] font-medium text-emerald-400">LOCAL</span>
          </div>
        </div>
        <div className="mb-3 max-h-80 space-y-3 overflow-y-auto rounded-xl bg-black/20 p-3">
          {chat.length === 0 && (
            <p className="text-sm leading-relaxed text-zinc-400">Ask about today's session, sprint mechanics, recovery, or how to adapt training around your available equipment.</p>
          )}
          {chat.map((item, index) => (
            <div key={index} className={item.role === 'user' ? 'ml-6 rounded-xl bg-emerald-500/10 p-3' : 'mr-4 rounded-xl bg-white/5 p-3'}>
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-zinc-500">{item.role === 'user' ? 'You' : 'SprintLabAI Coach'}</p>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-200">{item.content}</p>
            </div>
          ))}
          {sending && <p className="text-xs text-sky-300">Coach is thinking…</p>}
        </div>
        {chatError && <p className="mb-3 text-xs text-red-400">{chatError} Make sure the local Python backend and Ollama are running.</p>}
        <form onSubmit={sendMessage} className="flex gap-2">
          <input
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Ask your coach something…"
            maxLength={4000}
            className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/30 px-3 py-3 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-emerald-500/50"
            disabled={sending}
          />
          <button type="submit" disabled={sending || !message.trim()} className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 disabled:cursor-not-allowed disabled:opacity-40">
            {sending ? '…' : 'Send'}
          </button>
        </form>
        <p className="mt-2 text-[10px] text-zinc-600">Voice engine: {voiceStatus}. Piper is preferred when installed; browser speech is the fallback. The local backend is for development on this computer only.</p>
      </Card>

      <SectionTitle>Coaching insights</SectionTitle>
      <div className="space-y-2">
        {insights.map((insight, i) => {
          const toneStyles = {
            good: 'border-emerald-500/30 bg-emerald-500/5',
            warn: 'border-amber-500/30 bg-amber-500/5',
            bad: 'border-red-500/30 bg-red-500/5',
            info: 'border-sky-500/30 bg-sky-500/5',
          };
          const icons = { good: CheckCircle2, warn: AlertTriangle, bad: TriangleAlert, info: TrendingUp };
          const Icon = icons[insight.tone];
          return (
            <Card key={i} className={toneStyles[insight.tone]}>
              <div className="flex items-start gap-3">
                <Icon
                  size={17}
                  className={`mt-0.5 shrink-0 ${
                    insight.tone === 'good' ? 'text-emerald-400' : insight.tone === 'warn' ? 'text-amber-400' : insight.tone === 'bad' ? 'text-red-400' : 'text-sky-400'
                  }`}
                />
                <div>
                  <p className="font-medium text-zinc-100">{insight.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-zinc-400">{insight.body}</p>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <Card>
        <p className="text-xs leading-relaxed text-zinc-500">
          <strong className="text-zinc-400">How I coach:</strong> every planned session reflects your current phase,
          your last 7 days of training, and today's readiness check-in. I never raise intensity just because you
          finished a workout — progression comes from adaptation, tracked through your logged times and freshness.
          You can always override my recommendation by re-planning the week or completing sessions as written.
        </p>
      </Card>
    </div>
  );
}
