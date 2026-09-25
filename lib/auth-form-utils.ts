export function confirmationMessage(error: { message: string } | null | undefined): string {
  return error !== null && error !== undefined && error.message.toLowerCase().includes("confirm")
    ? "Check your email to confirm your account."
    : "Invalid email or password.";
}

export function submitButtonLabel(mode: "login" | "signup"): string {
  return mode === "login" ? "Sign in to FleetGlance" : "Create account";
}