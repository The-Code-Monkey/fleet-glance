import { render } from "@testing-library/react"
import { vi } from "vitest"

import LoginPage from "./page"

const authFormMock = vi.hoisted(() => vi.fn(() => null))

vi.mock("@/app/components/auth-form", () => ({ // eslint-disable-next-line @typescript-eslint/naming-convention
AuthForm: authFormMock }))

describe("LoginPage", () => {
  it("passes login mode to AuthForm", () => {
    render(<LoginPage />)
    expect(authFormMock).toHaveBeenCalledWith({ mode: "login" }, undefined)
  })
})