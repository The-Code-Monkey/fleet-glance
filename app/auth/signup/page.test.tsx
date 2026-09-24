import { render } from "@testing-library/react"
import { vi } from "vitest"

import SignupPage from "./page"

const signupPaymentFormMock = vi.hoisted(() => vi.fn(() => null))

vi.mock("@/app/components/signup-payment-form", () => ({
SignupPaymentForm: signupPaymentFormMock }))

describe("SignupPage", () => {
  it("renders the payment form", () => {
    render(<SignupPage />)
    expect(signupPaymentFormMock).toHaveBeenCalledTimes(1)
  })
})