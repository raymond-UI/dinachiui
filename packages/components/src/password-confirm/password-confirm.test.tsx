import * as React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import { PasswordConfirm } from './password-confirm'
import { AgentProvider, createAgent } from '../agent'
import { agentConformance } from '../test/agent-conformance'

const passwordOf = () => screen.getByLabelText('New password') as HTMLInputElement
const confirmOf = () => screen.getByLabelText('Confirm password') as HTMLInputElement
const switchOf = () => screen.getByRole('switch')
const errorOf = () => screen.queryByText("Passwords don't match")

describe('PasswordConfirm', () => {
  it('labels both fields and starts masked', () => {
    render(<PasswordConfirm />)
    expect(passwordOf()).toHaveAttribute('type', 'password')
    expect(confirmOf()).toHaveAttribute('type', 'password')
    expect(passwordOf()).toHaveAttribute('autocomplete', 'new-password')
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('reveals both fields with one switch', async () => {
    const user = userEvent.setup()
    const onRevealedChange = vi.fn()
    render(<PasswordConfirm onRevealedChange={onRevealedChange} />)
    await user.click(switchOf())
    expect(passwordOf()).toHaveAttribute('type', 'text')
    expect(confirmOf()).toHaveAttribute('type', 'text')
    expect(switchOf()).toHaveAttribute('aria-checked', 'true')
    expect(onRevealedChange).toHaveBeenCalledTimes(1)
    expect(onRevealedChange).toHaveBeenCalledWith(true)
  })

  it('shows a mismatch only after the confirm field is left, then live', async () => {
    const user = userEvent.setup()
    render(<PasswordConfirm defaultValue="Saffron-river-82" />)
    await user.type(confirmOf(), 'Saffron')
    expect(errorOf()).toBeNull()
    expect(confirmOf()).not.toHaveAttribute('aria-invalid')

    await user.tab()
    expect(errorOf()).toBeInTheDocument()
    expect(confirmOf()).toHaveAttribute('aria-invalid', 'true')
    expect(confirmOf().getAttribute('aria-describedby')).toContain(errorOf()!.id)

    await user.type(confirmOf(), '-river-82')
    expect(errorOf()).toBeNull()
    expect(confirmOf()).not.toHaveAttribute('aria-invalid')

    await user.type(passwordOf(), '!')
    expect(errorOf()).toBeInTheDocument()
  })

  it('hides both again when the form submits', async () => {
    const user = userEvent.setup()
    render(
      <form onSubmit={(e) => e.preventDefault()} data-testid="form">
        <PasswordConfirm defaultRevealed />
      </form>
    )
    expect(passwordOf()).toHaveAttribute('type', 'text')
    fireEvent.submit(screen.getByTestId('form'))
    expect(passwordOf()).toHaveAttribute('type', 'password')
    expect(confirmOf()).toHaveAttribute('type', 'password')
    expect(switchOf()).toHaveAttribute('aria-checked', 'false')
    await user.click(switchOf())
    expect(confirmOf()).toHaveAttribute('type', 'text')
  })

  it('submits both values under their names', () => {
    render(
      <form data-testid="form">
        <PasswordConfirm name="password" confirmName="confirm" defaultValue="a" defaultConfirmValue="b" />
      </form>
    )
    const data = new FormData(screen.getByTestId('form') as HTMLFormElement)
    expect(data.get('password')).toBe('a')
    expect(data.get('confirm')).toBe('b')
  })

  it('disables both fields and the switch', () => {
    render(<PasswordConfirm disabled />)
    expect(passwordOf()).toBeDisabled()
    expect(confirmOf()).toBeDisabled()
    expect(switchOf()).toHaveAttribute('data-disabled')
  })

  it('sends the ref to the new-password input', () => {
    const ref = React.createRef<HTMLInputElement>()
    render(<PasswordConfirm ref={ref} />)
    expect(ref.current).toBe(passwordOf())
  })

  describe('with an agent', () => {
    it('offers both fields as secrets and never the switch', () => {
      const agent = createAgent()
      render(
        <AgentProvider agent={agent}>
          <PasswordConfirm defaultValue="Saffron-river-82" defaultConfirmValue="Saffron-river-82" />
        </AgentProvider>
      )
      const snapshot = agent.snapshot()
      expect(snapshot.map((c) => [c.label, c.component, c.actions])).toEqual([
        ['New password', 'input', ['setValue', 'clear']],
        ['Confirm password', 'input', ['setValue', 'clear']],
        ['Show passwords', 'switch', []],
      ])
      expect(JSON.stringify(snapshot)).not.toContain('Saffron')
    })

    it("reports a mismatch as soon as the agent fills the confirm field", async () => {
      const agent = createAgent()
      render(
        <AgentProvider agent={agent}>
          <PasswordConfirm />
        </AgentProvider>
      )
      await agent.act({
        steps: [
          { ref: 'New password', action: 'setValue', args: ['Saffron-river-82'] },
          { ref: 'Confirm password', action: 'setValue', args: ['Saffron-river-28'] },
        ],
      })
      const confirm = agent.snapshot().find((c) => c.label === 'Confirm password')!
      expect(confirm.invalid).toBe(true)
      expect(confirm.errors).toEqual(["Passwords don't match"])

      await agent.act({ steps: [{ ref: 'Confirm password', action: 'setValue', args: ['Saffron-river-82'] }] })
      expect(agent.snapshot().find((c) => c.label === 'Confirm password')!.invalid).toBeFalsy()
    })

    it('cannot show the passwords', async () => {
      const agent = createAgent()
      render(
        <AgentProvider agent={agent}>
          <PasswordConfirm />
        </AgentProvider>
      )
      const result = await agent.act({ steps: [{ ref: 'Show passwords', action: 'toggle' }] })
      expect(result.ok).toBe(false)
      expect(passwordOf()).toHaveAttribute('type', 'password')
    })
  })
})

agentConformance({
  name: 'PasswordConfirm',
  label: 'Show passwords',
  render: ({ onChange, disabled }) => (
    <PasswordConfirm disabled={disabled} onRevealedChange={(revealed) => onChange(revealed, undefined)} />
  ),
  entry: { component: 'switch', checked: false, actions: [] },
  // Two Base UI Fields holding PasswordFields, beside a Switch, commit three times bare.
  commits: 3,
  person: async (user) => {
    await user.click(screen.getByRole('switch'))
  },
})
