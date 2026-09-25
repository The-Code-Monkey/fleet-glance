import { isUnauthorizedRequest, parsedJsonBody, type Recipient, resendConfig, sendMonthlyAlerts } from "@/lib/cron";

function GET(request: Request) {
  if (isUnauthorizedRequest(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  return Response.json({ message: "Monthly alert job is ready. Connect recipient data to send alerts.", sent: 0 });
}

async function POST(request: Request) {
  if (isUnauthorizedRequest(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const recipients = (((await parsedJsonBody(request)) as { recipients?: Recipient[] } | null)?.recipients ?? []);

  if (recipients.length === 0) {
    return Response.json({ sent: 0 });
  }

  const config = resendConfig();

  if (config.error !== null) {
    return Response.json({ error: config.error }, { status: 503 });
  }

  return Response.json(await sendMonthlyAlerts(recipients, config));
}

export { GET, POST };