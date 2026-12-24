interface WorkClient {
  id: string;
  status: string;
  created_at: string;
  updated_at: string;
  assigned_to?: string | null;
}
interface WorkReminder {
  submission_id: string | null;
  call_date: string;
  call_time: string;
  completed: boolean;
  assigned_operator?: string | null;
  notes: string | null;
}
export interface ClientWorkState {
  mine: boolean;
  overdue: boolean;
  dueToday: boolean;
  stale: boolean;
  priority: number;
}
const CLOSED = new Set(['completed','cancelled','not_financed','out_neaktualu','nekelia','nekelia_ragelio','outsource_nekelia','outsource_completed','ateityje']);

export function clientWorkState(client: WorkClient, reminders: WorkReminder[], commentDates: string[], operator: string | null, now = new Date()): ClientWorkState {
  const parts = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Vilnius", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now).split(" ");
  const today = parts[0];
  const time = parts[1];
  const open = reminders.filter(r => r.submission_id === client.id && !r.completed);
  const mine = !!operator && (client.assigned_to === operator || open.some(r => r.assigned_operator === operator || r.notes?.startsWith(`[${operator}] `)));
  const active = !CLOSED.has(client.status);
  const overdue = active && open.some(r => r.call_date < today || (r.call_date === today && r.call_time.slice(0, 5) < time));
  const dueToday = active && open.some(r => r.call_date === today);
  const lastActivity = Math.max(new Date(client.created_at).getTime(), new Date(client.updated_at).getTime(), ...commentDates.map(value => new Date(value).getTime()));
  const stale = active && now.getTime() - lastActivity >= 3 * 24 * 60 * 60 * 1000;
  return { mine: active && mine, overdue, dueToday, stale, priority: overdue ? 0 : dueToday ? 1 : stale ? 2 : mine && active ? 3 : 4 };
}