export const destinations = [
  ["/portfolio","Portfolio","Portfolio overview"], ["/","Synthetic cases","Synthetic cases"],
  ["/real-reconciliation","Original invoices","Original invoice reconciliation"], ["/camden","Camden","Camden source review"],
  ["/charge-diagnostic","Charge diagnostic","Charge interpretation diagnostic"], ["/evaluation","Evaluation","Real-document evaluation"]
] as const;

export function masthead(path: string) {
  const links = destinations.map(([href,label,name]) =>
    `<a href="${href}" aria-label="${name}"${path === href ? ' aria-current="page"' : ""}>${label}</a>`).join("");
  return `<a class="skip" href="#content">Skip to content</a><header class="mast"><div class="bar"><strong class="brand">AuditBridge</strong><nav aria-label="Workspace">${links}</nav></div></header>`;
}
export function pageStart(title: string, path: string, category: string) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>AuditBridge · ${title}</title><link rel="stylesheet" href="/design.css"></head><body>${masthead(path)}<main id="content" class="sheet"><p class="kicker">${category}</p>`;
}
export const pageEnd = "</main></body></html>";

