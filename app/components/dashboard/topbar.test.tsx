import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { vi } from "vitest"

import { Topbar } from "./topbar"

const { assignMock, supabaseMock } = vi.hoisted(() => {
  const supabaseMock = { auth: { signOut: vi.fn() } }
  const assignMock = vi.fn()

  return { assignMock, supabaseMock }
})

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => supabaseMock,
}))

function stubLocation() {
  const original = globalThis.location

  Object.defineProperty(globalThis, "location", {
     

    // eslint-disable-next-line @typescript-eslint/naming-convention -- external wire contract (cannot rename)
    configurable: true,
    value: { ...original, assign: assignMock },
     

    // eslint-disable-next-line @typescript-eslint/naming-convention -- external wire contract (cannot rename)
    writable: true,
  })
}

const props = { accountInitial: "RC", accountName: "Rowan & Co.", date: "Tuesday, 22 October 2024", heading: "Good morning, Rowan." }

describe("Topbar", () => {
  beforeEach(() => {
    assignMock.mockClear()
    supabaseMock.auth.signOut.mockReset()
    supabaseMock.auth.signOut.mockResolvedValue({ error: null })
    stubLocation()
  })

  it("renders the greeting, date and profile", () => {
    render(<Topbar {...props} />)
    expect(screen.getByRole("heading", { name: "Good morning, Rowan." })).toBeInTheDocument()
    expect(screen.getByText("Tuesday, 22 October 2024")).toBeInTheDocument()
    expect(screen.getByText("Rowan & Co.")).toBeInTheDocument()
    expect(screen.getByText("RC")).toBeInTheDocument()
  })

  it("opens the menu from the profile button", async () => {
    const user = userEvent.setup()

    render(<Topbar {...props} />)
    await user.click(screen.getByRole("button", { name: /Rowan & Co\./v }))
    expect(screen.getByRole("menuitem", { name: /Account settings/v })).toHaveAttribute("href", "/dashboard/settings")
    expect(screen.getByRole("menuitem", { name: "Log out" })).toBeInTheDocument()
  })

  it("signs out and returns to the login page", async () => {
    const user = userEvent.setup()

    render(<Topbar {...props} />)
    await user.click(screen.getByRole("button", { name: /Rowan & Co\./v }))
    await user.click(screen.getByRole("menuitem", { name: "Log out" }))
    expect(supabaseMock.auth.signOut).toHaveBeenCalledTimes(1)
    expect(assignMock).toHaveBeenCalledWith("/auth/login")
  })
})