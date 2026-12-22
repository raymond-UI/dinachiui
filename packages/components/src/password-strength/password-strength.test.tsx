import * as React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import { PasswordStrength, type PasswordRule } from './password-strength'
import { Field, FieldLabel } from '../field'
import { AgentProvider, createAgent } from '../agent'
import { agentConformance } from '../test/agent-conformance'

const inputOf = () => document.querySelector('input')!
const meterOf = () => screen.getByRole('meter', { name: 'Password strength' })
const ruleOf = (label: string) => screen.getByText(label).closest('li')!

describe('PasswordStrength', () => {
  it('starts empty with no word and no rule met', () => {
    render(<PasswordStrength aria-label="Password" />)
    expect(meterOf()).toHaveAttribute('aria-valuenow', '0')
    expect(meterOf()).toHaveAttribute('aria-valuemax', '4')
    expect(document.querySelector('[data-slot="password-strength"]')).not.toHaveAttribute('data-strength')
    expect(document.querySelectorAll('li[data-met]')).toHaveLength(0)
    expect(inputOf()).toHaveAttribute('autocomplete', 'new-password')
    expect(inputOf()).not.toHaveAttribute('placeholder')
  })

  it('ticks rules off and moves the meter as the user types', async () => {
    const user = userEvent.setup()
    render(<PasswordStrength aria-label="Password" />)

    await user.type(inputOf(), 'a')
    expect(meterOf()).toHaveAttribute('aria-valuetext', 'Weak, 0 of 4 rules met')
    expect(document.querySelector('[data-slot="password-strength"]')).toHaveAttribute('data-strength', 'weak')

    await user.type(inputOf(), 'B1')
    expect(ruleOf('Upper and lower case')).toHaveAttribute('data-met')
    expect(ruleOf('A number')).toHaveAttribute('data-met')
    expect(ruleOf('A symbol')).not.toHaveAttribute('data-met')
    expect(meterOf()).toHaveAttribute('aria-valuenow', '2')
    expect(screen.getByText('Fair')).toBeInTheDocument()

    await user.type(inputOf(), '!longer-one')
    expect(document.querySelectorAll('li[data-met]')).toHaveLength(4)
    expect(meterOf()).toHaveAttribute('aria-valuetext', 'Strong, 4 of 4 rules met')
  })

  it('takes custom rules and words', async () => {
    const user = userEvent.setup()
    const rules: PasswordRule[] = [
      { id: 'six', label: 'Six or more', test: (v) => v.length >= 6 },
      { id: 'no-space', label: 'No spaces', test: (v) => !/\s/.test(v) },
    ]
    render(<PasswordStrength aria-label="Password" rules={rules} strengthLabels={['1', '2', '3', '4']} />)
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    await user.type(inputOf(), 'abc')
    expect(meterOf()).toHaveAttribute('aria-valuemax', '2')
    expect(meterOf()).toHaveAttribute('aria-valuetext', '2, 1 of 2 rules met')
  })

  it('follows a controlled value', () => {
    const { rerender } = render(<PasswordStrength aria-label="Password" value="" onValueChange={() => {}} />)
    expect(meterOf()).toHaveAttribute('aria-valuenow', '0')
    rerender(<PasswordStrength aria-label="Password" value="Abcdefghijk1!" onValueChange={() => {}} />)
    expect(meterOf()).toHaveAttribute('aria-valuenow', '4')
  })

  it('calls onValueChange and sends the ref to the input', async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    const ref = React.createRef<HTMLInputElement>()
    render(<PasswordStrength aria-label="Password" ref={ref} onValueChange={onValueChange} />)
    await user.type(inputOf(), 'x')
    expect(onValueChange).toHaveBeenCalledWith('x', expect.anything())
    expect(ref.current).toBe(inputOf())
  })

  it('takes its label from a Field', () => {
    render(
      <Field>
        <FieldLabel>Create password</FieldLabel>
        <PasswordStrength />
      </Field>
    )
    expect(screen.getByLabelText('Create password')).toBe(inputOf())
  })

  it('reports which rules pass and fail to an agent, never the value', async () => {
    const agent = createAgent()
    render(
      <AgentProvider agent={agent}>
        <PasswordStrength aria-label="Password" defaultValue="abcdefghijkl" />
      </AgentProvider>
    )
    const entry = agent.snapshot().find((c) => c.label === 'Password')!
    expect(entry.value).toBe('[redacted]')
    expect(entry.hint).toBe('Rules met: 12+ characters. Rules not met: Upper and lower case, A number, A symbol.')

    await agent.act({ steps: [{ ref: 'Password', action: 'setValue', args: ['Abcdefghijk1!'] }] })
    const after = agent.snapshot().find((c) => c.label === 'Password')!
    expect(after.hint).toBe('Rules met: 12+ characters, Upper and lower case, A number, A symbol.')
    expect(JSON.stringify(agent.snapshot())).not.toContain('Abcdefghijk1!')
    expect(meterOf()).toHaveAttribute('aria-valuenow', '4')
  })
})

agentConformance({
  name: 'PasswordStrength',
  label: 'Password',
  render: ({ onChange, disabled }) => (
    <PasswordStrength aria-label="Password" defaultValue="hunter2" disabled={disabled} onValueChange={onChange} />
  ),
  entry: { component: 'input', value: '[redacted]', actions: ['setValue', 'clear'] },
  act: { action: 'setValue', args: ['correct-horse'], result: { value: '[redacted]' } },
  person: async (user) => {
    await user.type(inputOf(), 'x')
  },
})
