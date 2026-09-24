import { render } from "@testing-library/react"
import { vi } from "vitest"

import ForgotPasswordPage from "./page"

const passwordResetPageMock = vi.hoisted(() => vi.fn(() => null))

vi.mock("@/app/components/password-reset-form", () => ({
PasswordResetPage: passwordResetPageMock }))

describe("ForgotPasswordPage", () => {
  it("renders the request-password reset form", () => {
    render(<ForgotPasswordPage />)
    expect(passwordResetPageMock).toHaveBeenCalledTimes(1)
  })
})