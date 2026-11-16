export function completionNeedsApproval(status: string): boolean {
  return status === "completed";
}

export function approvedCompletionPatch(amount: string, approved: boolean) {
  if (!approved) throw new Error("Suma nepatvirtinta");
  const value = amount.trim();
  if (!value) throw new Error("Įveskite sumą");
  return { status: "completed", amount: value };
}