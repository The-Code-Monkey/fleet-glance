import { redirect } from "next/navigation";

import Dashboard from "@/app/components/dashboard";
import { loadFleetData } from "@/lib/fleet-data";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user?.id === undefined || user.id === "") {
    redirect("/auth/login");
  }

  const fleet = await loadFleetData(supabase, user.id);

  if (!fleet.hasAccountName) {
    redirect("/dashboard/settings");
  }

  return <Dashboard fleet={fleet} />;
}
