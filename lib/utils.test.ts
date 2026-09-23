import { describe, expect, it } from 'vitest'
import { cn } from './utils'

describe('cn', () => {
  it('joins class names', () => {
    expect(cn('a', 'b', 'c')).toBe('a b c')
  })

  it('ignores falsy values', () => {
    expect(cn('a', undefined, null, false, '', 0, 'b')).toBe('a b')
  })

  it('keeps simple strings', () => {
    expect(cn('px-2 py-1')).toBe('px-2 py-1')
  })

  it('merges conflicting tailwind classes keeping the last one', () => {
    expect(cn('px-2', 'px-4')).toBe('px-4')
    expect(cn('text-red-500', 'text-blue-500')).toBe('text-blue-500')
    expect(cn('bg-primary p-2', 'p-4')).toBe('bg-primary p-4')
  })

  it('handles a single empty value', () => {
    expect(cn(null)).toBe('')
    expect(cn()).toBe('')
  })
})