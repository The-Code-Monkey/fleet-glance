export interface MonthlyAlertItem {
  detail?: string;
  dueDate?: string;
  item: "MOT" | "Service" | "Recall";
  registration: string;
  vehicle: string;
}

export function buildMonthlyAlertEmail(items: MonthlyAlertItem[]) {
  const rows = items
    .map(
      (item) => `
    <tr>
      <td style="padding:14px 16px;border-bottom:1px solid #e5e7eb;font-weight:700;color:#17202a">${escapeHtml(item.registration)}</td>
      <td style="padding:14px 16px;border-bottom:1px solid #e5e7eb;color:#44505c">${escapeHtml(item.vehicle)}</td>
      <td style="padding:14px 16px;border-bottom:1px solid #e5e7eb;color:#44505c">${escapeHtml(item.item)}</td>
      <td style="padding:14px 16px;border-bottom:1px solid #e5e7eb;color:#44505c">${escapeHtml(item.dueDate ?? "Review soon")}</td>
    </tr>`
    )
    .join("");

  return `<!doctype html><html><body style="margin:0;background:#f4f7f8;font-family:Arial,sans-serif;color:#17202a"><div style="max-width:640px;margin:0 auto;padding:32px 18px"><div style="background:#173f3b;color:#fff;padding:24px 28px;border-radius:18px 18px 0 0"><div style="font-size:22px;font-weight:800;letter-spacing:-.03em">FleetGlance</div><div style="margin-top:20px;font-size:28px;font-weight:800;line-height:1.1">Your monthly fleet check-in</div></div><div style="background:#fff;padding:28px;border-radius:0 0 18px 18px"><p style="font-size:16px;line-height:1.6;margin-top:0">Here are the vehicles with MOT, service or recall items that need your attention.</p><table style="width:100%;border-collapse:collapse;font-size:14px;margin:24px 0"><thead><tr style="background:#f0f4f3;text-align:left"><th style="padding:12px 16px">Registration</th><th style="padding:12px 16px">Vehicle</th><th style="padding:12px 16px">Item</th><th style="padding:12px 16px">Due</th></tr></thead><tbody>${rows}</tbody></table><a href="https://fleetglance.co.uk" style="display:inline-block;background:#f0a45b;color:#17202a;text-decoration:none;font-weight:800;padding:13px 18px;border-radius:10px">Open FleetGlance</a><p style="font-size:12px;color:#71808a;line-height:1.5;margin:28px 0 0">You are receiving this operational alert because your FleetGlance account has upcoming vehicle items. This is a monthly summary; you may still want to act sooner.</p></div></div></body></html>`;
}

const htmlEscapes: { [key: string]: string } = { '"': "&quot;", "&": "&amp;", "'": "&#039;", "<": "&lt;", ">": "&gt;" };

export function buildMonthlyAlertSubject(items: MonthlyAlertItem[]) {
  return `${items.length} fleet item${items.length === 1 ? " needs" : "s need"} your attention`;
}

export function buildMonthlyAlertText(items: MonthlyAlertItem[]) {
  return [
    "Your monthly FleetGlance fleet check-in",
    "",
    ...items.map((item) => `${item.registration} · ${item.vehicle} · ${item.item} · ${item.dueDate ?? "Review soon"}`),
    "",
    "Open FleetGlance: https://fleetglance.co.uk",
  ].join("\n");
}

function escapeHtml(value: string) {
  return value.replaceAll(/[&<>"']/gv, (character) => htmlEscapes[character] ?? character);
}
