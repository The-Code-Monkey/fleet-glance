import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Button, buttonVariants } from './button'

describe('Button', () => {
  it('renders a native button with a data-slot attribute', () => {
    render(<Button>Hello</Button>)
    const button = screen.getByRole('button', { name: 'Hello' })
    expect(button.tagName).toBe('BUTTON')
    expect(button).toHaveAttribute('data-slot', 'button')
  })

  it.each([
    ['default', 'bg-primary text-primary-foreground'],
    ['outline', 'border-border bg-background'],
    ['secondary', 'bg-secondary text-secondary-foreground'],
    ['ghost', 'hover:bg-muted'],
    ['destructive', 'bg-destructive/10 text-destructive'],
    ['link', 'text-primary underline-offset-4'],
  ] as const)('applies the %s variant classes', (variant, expected) => {
    const { rerender } = render(<Button variant={variant}>Go</Button>)
    const button = screen.getByRole('button', { name: 'Go' })
    expect(button).toHaveClass('font-medium')
    expect(button.className).toContain(expected)
    rerender(<Button>Go</Button>)
  })

  it.each([
    ['default', 'h-8'],
    ['xs', 'h-6'],
    ['sm', 'h-7'],
    ['lg', 'h-9'],
    ['icon', 'size-8'],
    ['icon-xs', 'size-6'],
    ['icon-sm', 'size-7'],
    ['icon-lg', 'size-9'],
  ] as const)('applies the %s size classes', (size, expected) => {
    render(<Button size={size}>Go</Button>)
    const button = screen.getByRole('button', { name: 'Go' })
    expect(button.className).toContain(expected)
  })

  it('merges a custom className, with the last conflicting class winning', () => {
    render(<Button className="px-2 px-10">Go</Button>)
    const button = screen.getByRole('button', { name: 'Go' })
    expect(button.className).toContain('px-10')
    expect(button.className).not.toContain('px-2 px-10')
  })

  it('passes through native button props', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(<Button type="submit" disabled onClick={onClick}>Send</Button>)
    const button = screen.getByRole('button', { name: 'Send' })
    expect(button).toHaveAttribute('type', 'submit')
    expect(button).toBeDisabled()
    await user.click(button)
    expect(onClick).not.toHaveBeenCalled()
  })

  it('lets consumers override the button type', () => {
    render(<Button type="button">Tap</Button>)
    expect(screen.getByRole('button', { name: 'Tap' })).toHaveAttribute('type', 'button')
  })
})

describe('buttonVariants', () => {
  it('returns the base classes by default', () => {
    const classes = buttonVariants()
    expect(classes).toContain('inline-flex shrink-0 items-center justify-center')
    expect(classes).toContain('bg-primary text-primary-foreground')
    expect(classes).toContain('h-8')
  })

  it('combines variant and size', () => {
    const classes = buttonVariants({ variant: 'destructive', size: 'sm' })
    expect(classes).toContain('bg-destructive/10 text-destructive')
    expect(classes).toContain('h-7')
  })
})