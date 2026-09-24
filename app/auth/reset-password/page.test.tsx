import { render } from "@testing-library/react"
import { vi } from "vitest"

import ResetPasswordPage from "./page"

const passwordUpdatePageMock = vi.hoisted(() => vi.fn(() => null))

vi.mock("@/app/components/password-reset-form", () => ({ // eslint-disable-next-line @typescript-eslint/naming-convention
PasswordUpdatePage: passwordUpdatePageMock }))

describe("ResetPasswordPage", () => {
  it("renders the update-password form", () => {
    render(<ResetPasswordPage />)
    expect(passwordUpdatePageMock).toHaveBeenCalledTimes(1)
  })
})