import { beforeEach, describe, expect, it, vi } from 'vitest'
import { updateAccountName, updateAccountEmail, changePassword, cancelSubscription, deleteAccount } from './account'

const { supabaseMock, adminMock, anonClientMock, StripeMock, subscriptionsListMock, subscriptionsCancelMock } = vi.hoisted(() => {
  const supabaseMock = { auth: { getUser: vi.fn() } }
  const adminMock = {
    from: vi.fn(),
    auth: { admin: { updateUserById: vi.fn(), deleteUser: vi.fn() } },
  }
  const anonClientMock = { auth: { signInWithPassword: vi.fn() } }
  const subscriptionsCancelMock = vi.fn()
  const subscriptionsListMock = vi.fn()
  const StripeMock = vi.fn(function () {
    return {
      subscriptions: {
        list: subscriptionsListMock,
        cancel: subscriptionsCancelMock,
      },
    }
  })
  return { supabaseMock, adminMock, anonClientMock, StripeMock, subscriptionsListMock, subscriptionsCancelMock }
})

vi.mock('@/lib/supabase/server', () => ({ createClient: () => supabaseMock }))
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => adminMock }))
vi.mock('@supabase/supabase-js', () => ({ createClient: () => anonClientMock }))
vi.mock('stripe', () => ({ default: StripeMock }))

type RowBuilder<T> = { data: T; error: null }

function from(selects: { profiles: RowBuilder<{ email: string | null; account_id: string } | null>; accounts: RowBuilder<{ stripe_customer_id: string | null } | null> | ((value: string) => RowBuilder<{ stripe_customer_id: string | null } | null>) }) {
  return (table: string) => {
    if (table === 'profiles') {
      return {
        select: vi.fn().mockReturnValue({ eq: vi.fn().mockReturnValue({ single: vi.fn().mockResolvedValue(selects.profiles) }) }),
        update: vi.fn().mockReturnValue({ eq: vi.fn().mockResolvedValue({ error: null }) }),
      }
    }
    return {
      select: vi.fn((value: string) => ({
        eq: vi.fn().mockReturnValue({ single: vi.fn().mockResolvedValue(typeof selects.accounts === 'function' ? selects.accounts(value) : selects.accounts) }),
      })),
      update: vi.fn().mockReturnValue({ eq: vi.fn().mockResolvedValue({ error: null }) }),
    }
  }
}

const activeUser = { id: 'user-1', auth: undefined }

function setUp(overrides: { profileEmail?: string | null; cancelledCustomer?: string | null } = {}) {
  adminMock.from.mockImplementation(from({
    profiles: { data: { email: overrides.profileEmail ?? 'rowan@co.uk', account_id: 'acct-1' }, error: null },
    accounts: { data: { stripe_customer_id: overrides.cancelledCustomer !== undefined ? overrides.cancelledCustomer : 'cus_123' }, error: null },
  }))
  anonClientMock.auth.signInWithPassword.mockResolvedValue({ error: null })
}

describe('settings account actions', () => {
  beforeEach(() => {
    supabaseMock.auth.getUser.mockReset()
    adminMock.from.mockReset()
    adminMock.auth.admin.updateUserById.mockReset()
    adminMock.auth.admin.deleteUser.mockReset()
    anonClientMock.auth.signInWithPassword.mockReset()
    subscriptionsListMock.mockReset()
    subscriptionsCancelMock.mockReset()
    subscriptionsListMock.mockResolvedValue({ data: [] })
    supabaseMock.auth.getUser.mockResolvedValue({ data: { user: activeUser } })
    setProcessEnv()
  })

  afterEach(() => {
    delete process.env.STRIPE_SECRET_KEY
    delete process.env.NEXT_PUBLIC_SUPABASE_URL
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  })

  function setProcessEnv() {
    process.env.STRIPE_SECRET_KEY = 'sk_test_123'
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co'
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'anon-key'
  }

  it('updates the account name after verifying the password', async () => {
    setUp()
    const result = await updateAccountName('  Green Fleet ', 's3cret')
    expect(result).toEqual({ ok: true, message: 'Account name updated.' })
    expect(anonClientMock.auth.signInWithPassword).toHaveBeenCalledWith({ email: 'rowan@co.uk', password: 's3cret' })
    expect(adminMock.from).toHaveBeenCalledWith('accounts')
  })

  it('rejects a name update with the wrong password', async () => {
    setUp()
    anonClientMock.auth.signInWithPassword.mockResolvedValue({ error: { message: 'Invalid login' } })
    const result = await updateAccountName('Green Fleet', 'wrong')
    expect(result).toEqual({ ok: false, error: 'Incorrect password.' })
  })

  it('rejects an empty account name', async () => {
    setUp()
    const result = await updateAccountName('   ', 's3cret')
    expect(result).toEqual({ ok: false, error: 'Enter an account name.' })
  })

  it('updates the auth email and profile email after verifying the password', async () => {
    setUp()
    adminMock.auth.admin.updateUserById.mockResolvedValue({ error: null })
    const result = await updateAccountEmail('NEW@CO.UK ', 's3cret')
    expect(result).toEqual({ ok: true, message: 'Email address updated.' })
    expect(adminMock.auth.admin.updateUserById).toHaveBeenCalledWith('user-1', { email: 'new@co.uk' })
  })

  it('rejects an invalid email address', async () => {
    setUp()
    const result = await updateAccountEmail('not-an-email', 's3cret')
    expect(result).toEqual({ ok: false, error: 'Enter a valid email address.' })
  })

  it('changes the password after verifying the current password', async () => {
    setUp()
    adminMock.auth.admin.updateUserById.mockResolvedValue({ error: null })
    const result = await changePassword('oldpass', 'newpass1')
    expect(result).toEqual({ ok: true, message: 'Password updated.' })
    expect(adminMock.auth.admin.updateUserById).toHaveBeenCalledWith('user-1', { password: 'newpass1' })
  })

  it('rejects a short new password', async () => {
    setUp()
    const result = await changePassword('oldpass', '123')
    expect(result).toEqual({ ok: false, error: 'New password must be at least 6 characters.' })
  })

  it('cancels stripe subscriptions and marks the account cancelled', async () => {
    setUp()
    subscriptionsListMock.mockResolvedValue({ data: [{ id: 'sub_1' }, { id: 'sub_2' }] })
    const result = await cancelSubscription('s3cret')
    expect(result).toEqual({ ok: true, message: 'Subscription cancelled.' })
    expect(subscriptionsListMock).toHaveBeenCalledWith({ customer: 'cus_123', status: 'all' })
    expect(subscriptionsCancelMock).toHaveBeenCalledTimes(2)
  })

  it('marks the account cancelled even without a stripe customer', async () => {
    setUp({ cancelledCustomer: null })
    const result = await cancelSubscription('s3cret')
    expect(result).toEqual({ ok: true, message: 'Subscription cancelled.' })
    expect(subscriptionsListMock).not.toHaveBeenCalled()
  })

  it('deletes the user and their subscriptions', async () => {
    setUp()
    subscriptionsListMock.mockResolvedValue({ data: [{ id: 'sub_1' }] })
    adminMock.auth.admin.deleteUser.mockResolvedValue({ error: null })
    const result = await deleteAccount('s3cret')
    expect(result).toEqual({ ok: true, message: 'Account deleted.' })
    expect(adminMock.auth.admin.deleteUser).toHaveBeenCalledWith('user-1')
  })
})