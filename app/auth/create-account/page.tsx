import { redirect } from "next/navigation";

import { AuthForm } from "@/app/components/auth-form";

export default async function CreateAccountPage({
  searchParams: searchParameters,
}: {

  readonly searchParams: Promise<{ email?: string; session_id?: string }>;
}) {
  const parameters = await searchParameters;

  if (parameters.email === undefined || parameters.email === "") {
    redirect("/");
  }

  return <AuthForm initialEmail={parameters.email} mode="signup" sessionId={parameters.session_id} />;
}
