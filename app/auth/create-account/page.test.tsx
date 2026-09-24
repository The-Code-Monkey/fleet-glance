import { render } from "@testing-library/react"
import { vi } from "vitest"

import CreateAccountPage from "./page"

const authFormMock = vi.hoisted(() => vi.fn(() => null))

vi.mock("next/navigation", () => ({ redirect: redirectMock }))

const redirectMock = vi.hoisted(() => vi.fn(() => { throw new Error("NEXT_REDIRECT:missing email") }))

vi.mock("@/app/components/auth-form", () => ({ // eslint-disable-next-line @typescript-eslint/naming-convention
AuthForm: authFormMock }))


describe("CreateAccountPage", () => {
  beforeEach(() => {
    redirectMock.mockClear()
    authFormMock.mockClear()
  })

  it("redirects to the home page when no email is provided", async () => {
    await expect(CreateAccountPage({ searchParams: (async () => ({}))() })).rejects.toThrow("NEXT_REDIRECT")
    expect(redirectMock).toHaveBeenCalledWith("/")
  })

  it("passes the email and signup mode to AuthForm", async () => {
    render(<div />)

    const element = await (CreateAccountPage as any)({ searchParams: (async () => ({ email: "fleet@company.co.uk" }))() })

    expect(authFormMock).not.toHaveBeenCalled()
    expect(element.type).toBe(authFormMock)
    expect(element.props).toEqual({ initialEmail: "fleet@company.co.uk", mode: "signup", sessionId: undefined })
  })

  it("passes the checkout session id through to AuthForm", async () => {
    render(<div />)

    const element = await (CreateAccountPage as any)({ searchParams: (async () => ({ email: "fleet@company.co.uk", // eslint-disable-next-line @typescript-eslint/naming-convention, camelcase
session_id: "cs_live_123" }))() })

    expect(element.props).toEqual({ initialEmail: "fleet@company.co.uk", mode: "signup", sessionId: "cs_live_123" })
  })
})