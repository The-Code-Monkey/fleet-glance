import { redirect } from "next/navigation";

import { Sidebar } from "@/app/components/dashboard/sidebar";
import { SettingsForm } from "@/app/components/settings-form";
import { createClient } from "@/lib/supabase/server";

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user?.id === undefined || user.id === "") {
    redirect("/auth/login");
  }

  const { data: profile } = await supabase.from("profiles").select("email, accountId:account_id").eq("id", user.id).single();
  const { data: account } =
    profile?.accountId !== undefined && profile.accountId !== null && profile.accountId !== ""
      ? await supabase
          .from("accounts")
          .select("name, accountType:account_type, stripeCustomerId:stripe_customer_id, cancelledAt:cancelled_at")
          .eq("id", profile.accountId)
          .single()
      : { data: null };

  return (
    <div className="app-shell">
      <Sidebar active="settings" />
      <main className="main-content">
        <header className="topbar">
          <p className="eyebrow">Account</p>
            <h1>Settings</h1>
        </header>
        <SettingsForm
          accountName={typeof account?.name === "string" ? account.name : ""}
          email={typeof profile?.email === "string" ? profile.email : ""}
          hasBilling={Boolean(account?.stripeCustomerId)}
          isCancelled={Boolean(account?.cancelledAt)}
          plan={typeof account?.accountType === "string" ? account.accountType : "standard"}
        />
      </main>
    </div>
  );
}
