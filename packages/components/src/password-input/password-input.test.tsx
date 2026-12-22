import * as React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import { PasswordInput } from './password-input'
import { Field, FieldDescription, FieldError, FieldLabel } from '../field'
import { AgentProvider, createAgent, isAgentChange } from '../agent'
import { agentConformance } from '../test/agent-conformance'

const inputOf = () => document.querySelector('input')!
const toggleOf = () => screen.getByRole('button', { name: 'Show password' })

describe('PasswordInput', () => {
  it('starts masked and shows the password while the toggle is pressed', async () => {
    const user = userEvent.setup()
    render(<PasswordInput aria-label="Password" defaultValue="hunter2" />)
    expect(inputOf()).toHaveAttribute('type', 'password')
    expect(toggleOf()).toHaveAttribute('aria-pressed', 'false')
    expect(document.querySelector('.lucide-eye')).not.toBeNull()

    await user.click(toggleOf())
    expect(inputOf()).toHaveAttribute('type', 'text')
    expect(toggleOf()).toHaveAttribute('aria-pressed', 'true')
    expect(document.querySelector('[data-slot="password-input"]')).toHaveAttribute('data-revealed')
    expect(document.querySelector('.lucide-eye-off')).not.toBeNull()
  })

  it('hides the password again when its form submits', async () => {
    const user = userEvent.setup()
    render(
      <form onSubmit={(e) => e.preventDefault()} data-testid="form">
        <PasswordInput aria-label="Password" defaultRevealed />
      </form>
    )
    expect(inputOf()).toHaveAttribute('type', 'text')
    fireEvent.submit(screen.getByTestId('form'))
    expect(inputOf()).toHaveAttribute('type', 'password')
    await user.click(toggleOf())
    expect(inputOf()).toHaveAttribute('type', 'text')
  })

  it('follows a controlled revealed state', async () => {
    const user = userEvent.setup()
    const onRevealedChange = vi.fn()
    render(<PasswordInput aria-label="Password" revealed={false} onRevealedChange={onRevealedChange} />)
    await user.click(toggleOf())
    expect(onRevealedChange).toHaveBeenCalledWith(true, expect.anything())
    expect(inputOf()).toHaveAttribute('type', 'password')
  })

  it('works inside a Field', () => {
    render(
      <Field invalid data-testid="field">
        <FieldLabel>Password</FieldLabel>
        <PasswordInput />
        <FieldDescription>At least 12 characters.</FieldDescription>
        <FieldError match>Enter your password.</FieldError>
      </Field>
    )
    const input = screen.getByLabelText('Password')
    expect(input).toBe(inputOf())
    expect(input.getAttribute('aria-describedby')).toContain(screen.getByText('At least 12 characters.').id)
    expect(screen.getByText('Enter your password.')).toBeInTheDocument()
    expect(document.querySelector('[data-slot="password-input"]')).toHaveAttribute('data-invalid')
  })

  it('disables the input and the toggle together', () => {
    render(<PasswordInput aria-label="Password" disabled />)
    expect(inputOf()).toBeDisabled()
    expect(toggleOf()).toBeDisabled()
  })

  it('leaves the toggle out with hideToggle', () => {
    render(<PasswordInput aria-label="Password" hideToggle />)
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('forwards the ref to the input', () => {
    const ref = React.createRef<HTMLInputElement>()
    render(<PasswordInput aria-label="Password" ref={ref} />)
    expect(ref.current).toBe(inputOf())
  })

  it('defaults autocomplete to current-password and takes new-password', () => {
    const { rerender } = render(<PasswordInput aria-label="Password" />)
    expect(inputOf()).toHaveAttribute('autocomplete', 'current-password')
    rerender(<PasswordInput aria-label="Password" autoComplete="new-password" />)
    expect(inputOf()).toHaveAttribute('autocomplete', 'new-password')
  })
})

agentConformance({
  name: 'PasswordInput',
  label: 'Password',
  render: ({ onChange, disabled }) => (
    <PasswordInput aria-label="Password" defaultValue="hunter2" disabled={disabled} onValueChange={onChange} />
  ),
  entry: { component: 'input', value: '[redacted]', actions: ['setValue', 'clear'] },
  act: { action: 'setValue', args: ['correct-horse'], result: { value: '[redacted]' } },
  person: async (user) => {
    await user.type(inputOf(), 'x')
  },
})

describe('PasswordInput with an agent', () => {
  it('without a provider, an agent that reveals the password still reads it redacted', async () => {
    const agent = createAgent()
    render(<PasswordInput aria-label="Password" defaultValue="hunter2" />)
    const result = await agent.act({ steps: [{ ref: 'Show password', action: 'press' }] })
    expect(result.ok).toBe(true)
    expect(inputOf()).toHaveAttribute('type', 'text')
    expect(JSON.stringify(agent.snapshot())).not.toContain('hunter2')
    expect(agent.snapshot().find((c) => c.label === 'Password')?.value).toBe('[redacted]')
  })

  it('never reports the value, even while it is revealed', async () => {
    const user = userEvent.setup()
    const agent = createAgent()
    render(
      <AgentProvider agent={agent}>
        <PasswordInput aria-label="Password" defaultValue="hunter2" />
      </AgentProvider>
    )
    await user.click(toggleOf())
    expect(inputOf()).toHaveAttribute('type', 'text')
    expect(JSON.stringify(agent.snapshot())).not.toContain('hunter2')
    expect(agent.snapshot().find((c) => c.label === 'Password')?.value).toBe('[redacted]')
  })

  it('does not offer the reveal toggle to the agent', () => {
    const agent = createAgent()
    render(
      <AgentProvider agent={agent}>
        <PasswordInput aria-label="Password" />
      </AgentProvider>
    )
    expect(agent.snapshot().map((c) => c.component)).toEqual(['input'])
  })

  it('writes through a real input event, marked as the agent', async () => {
    const agent = createAgent()
    const onValueChange = vi.fn()
    const onChange = vi.fn()
    render(
      <AgentProvider agent={agent}>
        <PasswordInput aria-label="Password" onValueChange={onValueChange} onChange={onChange} />
      </AgentProvider>
    )
    const result = await agent.act({ steps: [{ ref: 'Password', action: 'setValue', args: ['correct-horse'] }] })
    expect(result.ok).toBe(true)
    expect(inputOf()).toHaveValue('correct-horse')
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onValueChange).toHaveBeenCalledTimes(1)
    expect(isAgentChange(onValueChange.mock.calls[0][1])).toBe(true)
  })

  it('passes agentHint to the agent', () => {
    const agent = createAgent()
    render(
      <AgentProvider agent={agent}>
        <PasswordInput aria-label="Password" agentHint="At least 12 characters." />
      </AgentProvider>
    )
    expect(agent.snapshot()[0]).toMatchObject({ hint: 'At least 12 characters.' })
  })
})
