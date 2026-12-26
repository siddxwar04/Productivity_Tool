import { PomodoroPhase, PomodoroSettings } from '../../types';

export type FocusStatus = 'idle' | 'running' | 'paused';

/**
 * A timer is stored as the moment it ends, never as a tick count, so it stays
 * right when the app is frozen, reloaded or closed.
 */
export interface FocusTimer {
  phase: PomodoroPhase;
  status: FocusStatus;
  /** Length fixed when the phase starts; later settings changes don't affect it. */
  durationMs: number;
  endsAt: number | null;
  pausedRemainingMs: number | null;
}

export const POMODOROS_PER_CYCLE = 4;

export function phaseMinutes(phase: PomodoroPhase, settings: PomodoroSettings): number {
  if (phase === 'work') return settings.workMinutes;
  return phase === 'shortBreak' ? settings.shortBreak : settings.longBreak;
}

export function idleTimer(phase: PomodoroPhase): FocusTimer {
  return { phase, status: 'idle', durationMs: 0, endsAt: null, pausedRemainingMs: null };
}

export function startTimer(timer: FocusTimer, minutes: number, now: number): FocusTimer {
  if (timer.status === 'running') return timer;
  const resuming = timer.status === 'paused' && timer.pausedRemainingMs !== null;
  const durationMs = resuming ? timer.durationMs : minutes * 60_000;
  const left = resuming ? (timer.pausedRemainingMs as number) : durationMs;
  return { ...timer, status: 'running', durationMs, endsAt: now + left, pausedRemainingMs: null };
}

export function pauseTimer(timer: FocusTimer, now: number): FocusTimer {
  if (timer.status !== 'running') return timer;
  return { ...timer, status: 'paused', endsAt: null, pausedRemainingMs: remainingMs(timer, now) };
}

/** Time left. Capped at the full length in case the device clock is moved back. */
export function remainingMs(timer: FocusTimer, now: number): number {
  if (timer.status === 'paused') return timer.pausedRemainingMs ?? 0;
  if (timer.status !== 'running' || timer.endsAt === null) return timer.durationMs;
  return Math.min(timer.durationMs, Math.max(0, timer.endsAt - now));
}

export function isFinished(timer: FocusTimer, now: number): boolean {
  return timer.status === 'running' && timer.endsAt !== null && now >= timer.endsAt;
}

export function nextPhase(phase: PomodoroPhase, completedToday: number): PomodoroPhase {
  if (phase !== 'work') return 'work';
  return completedToday % POMODOROS_PER_CYCLE === 0 ? 'longBreak' : 'shortBreak';
}

export function formatClock(ms: number): string {
  const total = Math.ceil(ms / 1000);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}
