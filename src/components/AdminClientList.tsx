import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowUpRight, Phone, MessageSquare, Bell, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { ClientWorkState } from "@/lib/clientWorkQueue";

interface ListClient {
  id: string;
  name: string | null;
  phone: string;
  email: string;
  amount: string | null;
  status: string;
  created_at: string;
  assigned_to?: string | null;
  next_action?: string | null;
  tags?: string[] | null;
}

interface Props<T extends ListClient> {
  clients: T[];
  statuses: { value: string; label: string; color: string }[];
  onOpen: (client: T) => void;
  commentCount: (id: string) => number;
  reminderCount: (id: string) => number;
  workState: (client: T) => ClientWorkState;
  operator: string | null;
}

/** Uses the board's filtered clients; opening a row retains the existing detail and approval flows. */
export default function AdminClientList<T extends ListClient>({ clients, statuses, onOpen, commentCount, reminderCount, workState, operator }: Props<T>) {
  const [params, setParams] = useSearchParams();
  const status = params.get("clientStatus") || "all";
  const mode = params.get("clientMode") || "all";
  const [limit, setLimit] = useState(30);
  const matching = clients.filter(client => {
    const work = workState(client);
    return (status === "all" || client.status === status) && (mode === "mine" ? work.mine : mode === "attention" ? work.overdue || work.dueToday || work.stale : true);
  }).sort((a, b) => mode === "all" ? 0 : workState(a).priority - workState(b).priority);
  useEffect(() => { setLimit(30); }, [clients, status, mode]);

  return (
    <section aria-label="Klientų sąrašas" className="rounded-2xl border bg-card shadow-sm overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4 sm:p-5">
        <div>
          <h2 className="font-semibold text-lg">Klientai <span className="ml-1 text-sm font-normal text-muted-foreground tabular-nums">{matching.length}</span></h2>
          <p className="text-xs text-muted-foreground mt-1">Atidarykite klientą, kad matytumėte visą istoriją ir veiksmus.</p>
        </div>
        <Select value={status} onValueChange={value => setParams(previous => {
          const next = new URLSearchParams(previous);
          if (value === "all") next.delete("clientStatus"); else next.set("clientStatus", value);
          return next;
        }, { replace: true })}>
          <SelectTrigger aria-label="Klientų statusas" className="w-full sm:w-[240px] h-11 text-base sm:text-sm"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Visi statusai</SelectItem>
            {statuses.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-wrap gap-2 px-4 py-3 border-b">
        {([{ value: "all", label: "Visi klientai" }, { value: "mine", label: "Mano darbo eilė" }, { value: "attention", label: "Reikia dėmesio" }]).map(item => (
          <Button key={item.value} variant={mode === item.value ? "default" : "outline"} className="min-h-11" disabled={item.value === "mine" && !operator} onClick={() => setParams(previous => {
            const next = new URLSearchParams(previous);
            if (item.value === "all") next.delete("clientMode"); else next.set("clientMode", item.value);
            return next;
          }, { replace: true })}>{item.label}</Button>
        ))}
        <p className="w-full text-xs text-muted-foreground">{mode === "mine" ? `Jūsų klientai ir priminimai (${operator}). Pirmiausia — vėluojantys, šiandienos ir ilgiau nejudinti.` : mode === "attention" ? "Šiandienos / vėluojantys priminimai ir aktyvūs klientai be veiksmo bent 3 dienas." : "Naujausi klientai viršuje. Perdavimo ir sumos patvirtinimo veiksmai — kliento lange."}</p>
      </div>
      <div className="hidden lg:grid grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)_minmax(0,1.5fr)_100px_100px] gap-4 px-5 py-3 bg-muted/40 text-xs text-muted-foreground font-medium">
        <span>Klientas / kontaktai</span><span>Statusas</span><span>Kolega / kitas veiksmas</span><span>Suma</span><span>Istorija</span>
      </div>
      {matching.length === 0 ? (
        <div className="p-12 text-center text-muted-foreground"><Users className="mx-auto mb-3 h-8 w-8 opacity-40" /><p>Pagal pasirinktus filtrus klientų nėra.</p></div>
      ) : matching.slice(0, limit).map(client => {
        const config = statuses.find(item => item.value === client.status);
        const work = workState(client);
        return (
          <article key={client.id} className="group relative border-b last:border-b-0 p-4 sm:px-5 hover:bg-muted/30 transition-colors">
            <div className="grid lg:grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)_minmax(0,1.5fr)_100px_100px] gap-3 lg:gap-4 lg:items-center">
              <div className="min-w-0">
                <button onClick={() => onOpen(client)} className="text-left font-semibold text-base break-words hover:text-primary min-h-11 flex items-center gap-2" aria-label={`Atidaryti klientą ${client.name || "Nežinomas"}`}>
                  {client.name || "Nežinomas"}<ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                </button>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                  {client.phone && <a href={`tel:${client.phone}`} className="inline-flex items-center gap-1.5 min-h-11 lg:min-h-0 text-primary hover:underline"><Phone className="h-3.5 w-3.5" />{client.phone}</a>}
                  <span className="text-xs">{new Date(client.created_at).toLocaleDateString("lt-LT")}</span>
                </div>
                {client.tags?.length ? <div className="mt-2 flex flex-wrap gap-1">{client.tags.map(tag => <Badge key={tag} variant="secondary" className="text-[11px]">{tag}</Badge>)}</div> : null}
                {(work.overdue || work.dueToday || work.stale) && <Badge variant={work.overdue ? "destructive" : "outline"} className="mt-2 text-[11px]">{work.overdue ? "Vėluoja priminimas" : work.dueToday ? "Priminti šiandien" : "Be veiksmo 3+ d."}</Badge>}
              </div>
              <div className="flex items-center gap-2 text-sm min-w-0"><span className={`h-2 w-2 rounded-full shrink-0 ${config?.color || "bg-muted"}`} /><span className="break-words">{config?.label || client.status}</span></div>
              <div className="text-sm min-w-0"><span className={client.assigned_to ? "font-medium" : "text-muted-foreground"}>{client.assigned_to || "Nepriskirta"}</span><p className="text-xs text-muted-foreground mt-1 break-words">{client.next_action || "Kitas veiksmas nenurodytas"}</p></div>
              <div className="text-sm font-semibold tabular-nums">{client.amount ? `${client.amount} €` : "—"}</div>
              <button onClick={() => onOpen(client)} aria-label={`Kliento ${client.name || "Nežinomas"} istorija`} className="flex items-center gap-3 text-xs text-muted-foreground min-h-11 hover:text-primary">
                <span className="inline-flex items-center gap-1"><MessageSquare className="h-4 w-4" />{commentCount(client.id)}</span>
                <span className="inline-flex items-center gap-1"><Bell className="h-4 w-4" />{reminderCount(client.id)}</span>
              </button>
            </div>
          </article>
        );
      })}
      {matching.length > limit && <div className="p-4 flex items-center justify-between gap-3"><span className="text-xs text-muted-foreground">Rodoma {limit} iš {matching.length}</span><Button variant="outline" className="min-h-11" onClick={() => setLimit(value => value + 30)}>Rodyti daugiau</Button></div>}
    </section>
  );
}