import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Check, Loader2 } from "lucide-react";

export interface CompletionLead {
  id: string;
  name: string | null;
  amount: string | null;
}

export function CompletionAmountDialog({ lead, count, saving, onCancel, onApprove }: {
  lead: CompletionLead;
  count: number;
  saving: boolean;
  onCancel: () => void;
  onApprove: (amount: string) => Promise<void>;
}) {
  const [amount, setAmount] = useState(lead.amount ?? "");
  return (
    <Dialog open onOpenChange={(open) => { if (!open && !saving) onCancel(); }}>
      <DialogContent className="sm:max-w-md" onEscapeKeyDown={(event) => { if (saving) event.preventDefault(); }} onInteractOutside={(event) => { if (saving) event.preventDefault(); }}>
        <DialogHeader>
          <DialogTitle>Patvirtinkite sumą</DialogTitle>
          <DialogDescription>Prieš perkeliant į „Užbaigti“, patvirtinkite arba pakeiskite kliento sumą.</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); if (!saving && amount.trim()) void onApprove(amount); }}>
          <p className="font-medium break-words">{lead.name || "Klientas"}</p>
          {count > 1 && <p className="text-sm text-muted-foreground">Liko patvirtinti: {count}</p>}
          <div className="space-y-2">
            <label htmlFor="completion-amount" className="text-sm font-medium">Suma (€)</label>
            <Input id="completion-amount" value={amount} onChange={(event) => setAmount(event.target.value)} className="text-base" inputMode="decimal" maxLength={20} disabled={saving} autoFocus required />
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" disabled={saving} onClick={onCancel}>Atšaukti</Button>
            <Button type="submit" disabled={saving || !amount.trim()}>
              {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
              Patvirtinti ir užbaigti
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}