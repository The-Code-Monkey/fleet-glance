import { describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SettingsForm } from './settings-form'

const actionsMock = vi.hoisted(() => ({
  updateAccountName: vi.fn(),
  updateAccountEmail: vi.fn(),
  changePassword: vi.fn(),
  cancelSubscription: vi.fn(),
  deleteAccount: vi.fn(),
}))

vi.mock('@/app/actions/account', () => actionsMock)

const props = { email: 'rowan@co.uk', accountName: 'Rowan & Co.', plan: 'pro', cancelled: false, hasBilling: true }

function section(name: string) {
  const heading = screen.getByRole('heading', { name })
  return within(heading.closest('section') as HTMLElement)
}

describe('SettingsForm', () => {
  beforeEach(() => {
    Object.values(actionsMock).forEach(mock => mock.mockReset())
  })

  it('renders every settings section', () => {
    render(<SettingsForm {...props} />)
    expect(screen.getByRole('heading', { name: 'Account name' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Email address' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Change password' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Subscription' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Delete account' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cancel subscription' })).toBeInTheDocument()
  })

  it('updates the account name with the current password', async () => {
    const user = userEvent.setup()
    actionsMock.updateAccountName.mockResolvedValue({ ok: true, message: 'Account name updated.' })
    render(<SettingsForm {...props} />)
    const form = section('Account name')
    const name = form.getByLabelText('Business name')
    await user.clear(name)
    await user.type(name, 'Green Fleet')
    await user.type(form.getByLabelText('Current password'), 's3cret')
    await user.click(form.getByRole('button', { name: 'Save name' }))
    await waitFor(() => expect(actionsMock.updateAccountName).toHaveBeenCalledWith('Green Fleet', 's3cret'))
    expect(await screen.findByText('Account name updated.')).toBeInTheDocument()
  })

  it('updates the email address with the current password', async () => {
    const user = userEvent.setup()
    actionsMock.updateAccountEmail.mockResolvedValue({ ok: true, message: 'Email address updated.' })
    render(<SettingsForm {...props} />)
    const form = section('Email address')
    const email = form.getByLabelText('Email address')
    await user.clear(email)
    await user.type(email, 'new@co.uk')
    await user.type(form.getByLabelText('Current password'), 's3cret')
    await user.click(form.getByRole('button', { name: 'Save email' }))
    await waitFor(() => expect(actionsMock.updateAccountEmail).toHaveBeenCalledWith('new@co.uk', 's3cret'))
    expect(await screen.findByText('Email address updated.')).toBeInTheDocument()
  })

  it('changes the password against the current password', async () => {
    const user = userEvent.setup()
    actionsMock.changePassword.mockResolvedValue({ ok: true, message: 'Password updated.' })
    render(<SettingsForm {...props} />)
    const form = section('Change password')
    await user.type(form.getByLabelText('New password'), 'newpass')
    await user.type(form.getByLabelText('Current password'), 'oldpass')
    await user.click(form.getByRole('button', { name: 'Update password' }))
    await waitFor(() => expect(actionsMock.changePassword).toHaveBeenCalledWith('oldpass', 'newpass'))
    expect(await screen.findByText('Password updated.')).toBeInTheDocument()
  })

  it('cancels the subscription with the current password', async () => {
    const user = userEvent.setup()
    actionsMock.cancelSubscription.mockResolvedValue({ ok: true, message: 'Subscription cancelled.' })
    render(<SettingsForm {...props} />)
    const form = section('Subscription')
    await user.type(form.getByLabelText('Current password'), 's3cret')
    await user.click(form.getByRole('button', { name: 'Cancel subscription' }))
    await waitFor(() => expect(actionsMock.cancelSubscription).toHaveBeenCalledWith('s3cret'))
    expect(await screen.findByText('Subscription cancelled.')).toBeInTheDocument()
  })

  it('deletes the account with the current password', async () => {
    const user = userEvent.setup()
    actionsMock.deleteAccount.mockResolvedValue({ ok: true, message: 'Account deleted.' })
    render(<SettingsForm {...props} />)
    const form = section('Delete account')
    await user.type(form.getByLabelText('Current password'), 's3cret')
    await user.click(form.getByRole('button', { name: 'Delete account' }))
    await waitFor(() => expect(actionsMock.deleteAccount).toHaveBeenCalledWith('s3cret'))
    expect(await screen.findByText('Account deleted.')).toBeInTheDocument()
  })

  it('shows the failure message when an action is rejected', async () => {
    const user = userEvent.setup()
    actionsMock.updateAccountName.mockResolvedValue({ ok: false, error: 'Incorrect password.' })
    render(<SettingsForm {...props} />)
    const form = section('Account name')
    await user.type(form.getByLabelText('Business name'), 'Green Fleet')
    await user.type(form.getByLabelText('Current password'), 'wrong')
    await user.click(form.getByRole('button', { name: 'Save name' }))
    expect(await screen.findByText('Incorrect password.')).toBeInTheDocument()
  })

  it('shows the cancelled state without a cancel form', () => {
    render(<SettingsForm {...props} cancelled={true} />)
    expect(screen.queryByRole('button', { name: 'Cancel subscription' })).not.toBeInTheDocument()
    expect(screen.getByText(/has been cancelled/)).toBeInTheDocument()
  })
})