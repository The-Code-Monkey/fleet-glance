export function buildPaymentReminderEmail(planName: string) {
  return `<!doctype html><html><body style="margin:0;background:#f4f7f8;font-family:Arial,sans-serif;color:#17202a"><div style="max-width:640px;margin:0 auto;padding:32px 18px"><div style="background:#173f3b;color:#fff;padding:24px 28px;border-radius:18px 18px 0 0"><div style="font-size:22px;font-weight:800;letter-spacing:-.03em">FleetGlance</div><div style="margin-top:20px;font-size:28px;font-weight:800;line-height:1.1">A quick check on your payment</div></div><div style="background:#fff;padding:28px;border-radius:0 0 18px 18px"><p style="font-size:16px;line-height:1.6;margin-top:0">We could not take the latest payment for your ${escapeHtml(planName)} plan, so we want to make sure nothing gets in the way of your fleet dashboard.</p><p style="font-size:16px;line-height:1.6">Please check your payment details. Your subscription stays active, so there is nothing else you need to do right now.</p><a href="https://fleetglance.co.uk/dashboard" style="display:inline-block;background:#f0a45b;color:#17202a;text-decoration:none;font-weight:800;padding:13px 18px;border-radius:10px">Open FleetGlance</a><p style="font-size:12px;color:#71808a;line-height:1.5;margin:28px 0 0">If you have already updated your payment method, you can ignore this message.</p></div></div></body></html>`;
}

export function buildPaymentReminderSubject() {
  return "A quick check on your FleetGlance payment";
}

export function buildPaymentReminderText(planName: string) {
  return [
    "Your FleetGlance subscription",
    "",
    `We could not take a payment for your ${planName} plan recently.`,
    "Please check your payment details so your fleet dashboard keeps working without interruption.",
    "",
    "Update payment details: https://fleetglance.co.uk/dashboard",
    "",
    "If you have already updated your payment method, please ignore this message.",
  ].join("\n");
}

const htmlEscapes: { [key: string]: string } = { '"': "&quot;", "&": "&amp;", "'": "&#039;", "<": "&lt;", ">": "&gt;" };

function escapeHtml(value: string) {
  return value.replaceAll(/[&<>"']/gv, (character) => htmlEscapes[character] ?? character);
}
