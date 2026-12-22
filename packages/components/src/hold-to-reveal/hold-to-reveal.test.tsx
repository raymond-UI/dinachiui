import { afterEach, beforeEach, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MotionConfig } from 'motion/react'
import { HoldToReveal } from './hold-to-reveal'
import { Field, FieldLabel } from '../field'
import { AgentProvider, createAgent } from '../agent'
import { agentConformance } from '../test/agent-conformance'

// jsdom has no pointer capture, which keeps the hold alive when the finger drifts.
beforeEach(() => {
  Element.prototype.setPointerCapture = vi.fn()
  Element.prototype.releasePointerCapture = vi.fn()
})

afterEach(() => {
  vi.restoreAllMocks()
})

/** Real timers: the ring rides on animation frames, which a faked clock does not drive. */
const HOLD = 60
const SECRET = 'sk_live_51Hq8vT2eZvKYlo2C'

const inputOf = () => document.querySelector('input')!
const toggleOf = () => screen.getByRole('button', { name: 'Hold to reveal' })
const groupOf = () => document.querySelector('[data-slot="hold-to-reveal"]')!
const wait = (ms: number) => act(() => new Promise((r) => setTimeout(r, ms)))

function press(node: HTMLElement) {
  fireEvent.pointerDown(node, { button: 0, pointerId: 1 })
}

function release(node: HTMLElement) {
  fireEvent.pointerUp(node, { button: 0, pointerId: 1 })
}

describe('HoldToReveal', () => {
  it('starts masked and read-only', () => {
    render(<HoldToReveal aria-label="Secret key" value={SECRET} />)
    expect(inputOf()).toHaveAttribute('type', 'password')
    expect(inputOf()).toHaveAttribute('readonly')
    expect(inputOf()).toHaveValue(SECRET)
    expect(toggleOf()).toHaveAttribute('aria-pressed', 'false')
    expect(toggleOf()).toHaveAccessibleDescription('Press and hold to show')
  })

  it('shows the secret only after the hold completes, and hides it on release', async () => {
    const onRevealedChange = vi.fn()
    render(<HoldToReveal aria-label="Secret key" value={SECRET} duration={HOLD} onRevealedChange={onRevealedChange} />)
    press(toggleOf())
    expect(toggleOf()).toHaveAttribute('data-holding')
    expect(inputOf()).toHaveAttribute('type', 'password')

    await waitFor(() => expect(inputOf()).toHaveAttribute('type', 'text'))
    expect(groupOf()).toHaveAttribute('data-revealed')
    expect(toggleOf()).toHaveAttribute('aria-pressed', 'true')
    expect(onRevealedChange).toHaveBeenLastCalledWith(true)

    release(toggleOf())
    expect(inputOf()).toHaveAttribute('type', 'password')
    expect(toggleOf()).not.toHaveAttribute('data-holding')
    expect(onRevealedChange).toHaveBeenLastCalledWith(false)
    expect(onRevealedChange).toHaveBeenCalledTimes(2)
  })

  it('reveals nothing when released early', async () => {
    const onRevealedChange = vi.fn()
    render(<HoldToReveal aria-label="Secret key" value={SECRET} duration={HOLD * 4} onRevealedChange={onRevealedChange} />)
    press(toggleOf())
    await wait(HOLD)
    release(toggleOf())
    await wait(HOLD * 5)
    expect(inputOf()).toHaveAttribute('type', 'password')
    expect(onRevealedChange).not.toHaveBeenCalled()
  })

  it('reveals nothing on a click', async () => {
    render(<HoldToReveal aria-label="Secret key" value={SECRET} duration={HOLD} />)
    fireEvent.click(toggleOf())
    await wait(HOLD * 2)
    expect(inputOf()).toHaveAttribute('type', 'password')
  })

  it('ignores a secondary button', async () => {
    render(<HoldToReveal aria-label="Secret key" value={SECRET} duration={HOLD} />)
    fireEvent.pointerDown(toggleOf(), { button: 2, pointerId: 1 })
    await wait(HOLD * 2)
    expect(inputOf()).toHaveAttribute('type', 'password')
  })

  it('holds with Space, ignoring key repeat', async () => {
    render(<HoldToReveal aria-label="Secret key" value={SECRET} duration={HOLD} />)
    toggleOf().focus()
    fireEvent.keyDown(toggleOf(), { key: ' ' })
    fireEvent.keyDown(toggleOf(), { key: ' ', repeat: true })
    await waitFor(() => expect(inputOf()).toHaveAttribute('type', 'text'))
    fireEvent.keyUp(toggleOf(), { key: ' ' })
    expect(inputOf()).toHaveAttribute('type', 'password')
  })

  it('hides again when focus leaves mid-hold', async () => {
    render(<HoldToReveal aria-label="Secret key" value={SECRET} duration={HOLD} />)
    toggleOf().focus()
    fireEvent.keyDown(toggleOf(), { key: ' ' })
    await waitFor(() => expect(inputOf()).toHaveAttribute('type', 'text'))
    fireEvent.blur(toggleOf())
    expect(inputOf()).toHaveAttribute('type', 'password')
  })

  it('keeps the full hold with reduced motion', async () => {
    render(
      <MotionConfig reducedMotion="always">
        <HoldToReveal aria-label="Secret key" value={SECRET} duration={HOLD * 3} />
      </MotionConfig>
    )
    expect(toggleOf().querySelector('svg[viewBox="0 0 28 28"]')).not.toBeNull()
    press(toggleOf())
    await wait(HOLD)
    expect(inputOf()).toHaveAttribute('type', 'password')
    await waitFor(() => expect(inputOf()).toHaveAttribute('type', 'text'))
    release(toggleOf())
    expect(inputOf()).toHaveAttribute('type', 'password')
  })

  it('keeps focus visible on the box, and tells password managers to skip the input', () => {
    render(<HoldToReveal aria-label="Secret key" value={SECRET} />)
    expect(groupOf().className).toContain('has-[:focus-visible]:ring-[3px]')
    expect(toggleOf().className).not.toContain('focus-visible:ring')
    expect(inputOf()).toHaveAttribute('data-1p-ignore')
    expect(inputOf()).toHaveAttribute('data-lpignore', 'true')
    expect(inputOf()).toHaveAttribute('data-bwignore')
  })

  it('does nothing while disabled', async () => {
    render(<HoldToReveal aria-label="Secret key" value={SECRET} duration={HOLD} disabled />)
    expect(toggleOf()).toBeDisabled()
    press(toggleOf())
    await wait(HOLD * 2)
    expect(inputOf()).toHaveAttribute('type', 'password')
  })

  it('takes its label from a Field', () => {
    render(
      <Field>
        <FieldLabel>Secret key</FieldLabel>
        <HoldToReveal value={SECRET} />
      </Field>
    )
    expect(screen.getByLabelText('Secret key')).toBe(inputOf())
  })

  describe('with an agent', () => {
    it('reports a secret with no actions, and hides the toggle', async () => {
      const agent = createAgent()
      render(
        <AgentProvider agent={agent}>
          <HoldToReveal aria-label="Secret key" value={SECRET} duration={HOLD} />
        </AgentProvider>
      )
      const snapshot = agent.snapshot()
      expect(snapshot).toHaveLength(1)
      expect(snapshot[0]).toMatchObject({ label: 'Secret key', component: 'input', value: '[redacted]', actions: [] })

      press(toggleOf())
      await waitFor(() => expect(inputOf()).toHaveAttribute('type', 'text'))
      expect(JSON.stringify(agent.snapshot())).not.toContain(SECRET)
      release(toggleOf())
    })

    it('without a provider, redacts the secret during a hold, and a press reveals nothing', async () => {
      const agent = createAgent()
      render(<HoldToReveal aria-label="Secret key" value={SECRET} duration={HOLD} />)
      const result = await act(() => agent.act({ steps: [{ ref: 'Hold to reveal', action: 'press' }] }))
      expect(result.ok).toBe(true)
      await wait(HOLD * 2)
      expect(inputOf()).toHaveAttribute('type', 'password')

      press(toggleOf())
      await waitFor(() => expect(inputOf()).toHaveAttribute('type', 'text'))
      expect(JSON.stringify(agent.snapshot())).not.toContain(SECRET)
      expect(agent.snapshot().find((c) => c.label === 'Secret key')?.value).toBe('[redacted]')
      release(toggleOf())
    })
  })
})

agentConformance({
  name: 'HoldToReveal',
  label: 'Secret key',
  render: ({ onChange, disabled }) => (
    <HoldToReveal
      aria-label="Secret key"
      value={SECRET}
      duration={HOLD}
      disabled={disabled}
      onRevealedChange={(revealed) => onChange(revealed, undefined)}
    />
  ),
  entry: { component: 'input', value: '[redacted]', actions: [] },
  person: async () => {
    press(toggleOf())
  },
})
