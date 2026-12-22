import * as React from 'react'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import { PasswordStrength, type PasswordRule } from './password-strength'
import { Field, FieldDescription, FieldLabel } from '../field'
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

  it.each([
    [2, ['Fair', 'Strong']],
    [5, ['Weak', 'Fair', 'Fair', 'Good', 'Strong']],
    [7, ['Weak', 'Weak', 'Fair', 'Fair', 'Good', 'Good', 'Strong']],
  ])('with %i rules, reads strong only when every rule passes', (total, words) => {
    // A value of n characters passes the first n rules.
    const rules: PasswordRule[] = Array.from({ length: total }, (_, i) => ({
      id: String(i),
      label: `Rule ${i}`,
      test: (v) => v.length > i,
    }))
    const { rerender } = render(<PasswordStrength aria-label="Password" rules={rules} value="" onValueChange={() => {}} />)
    words.forEach((word, i) => {
      rerender(<PasswordStrength aria-label="Password" rules={rules} value={'x'.repeat(i + 1)} onValueChange={() => {}} />)
      expect(meterOf()).toHaveAttribute('aria-valuetext', `${word}, ${i + 1} of ${total} rules met`)
    })
  })

  it('fills exactly as many segments as rules met', async () => {
    const user = userEvent.setup()
    render(<PasswordStrength aria-label="Password" />)
    const filled = () => document.querySelectorAll('[data-slot="password-strength"] [class*="bg-destructive"], [data-slot="password-strength"] [class*="bg-warning"], [data-slot="password-strength"] [class*="bg-success"]:not([aria-hidden])').length
    await user.type(inputOf(), 'a')
    expect(meterOf()).toHaveAttribute('aria-valuenow', '0')
    expect(filled()).toBe(0)
    await user.type(inputOf(), 'B')
    expect(meterOf()).toHaveAttribute('aria-valuenow', '1')
    expect(filled()).toBe(1)
  })

  it('colours fair and good apart', () => {
    const { rerender } = render(<PasswordStrength aria-label="Password" value="aB1" onValueChange={() => {}} />)
    const first = () => meterOf().querySelector('span')!.className
    const fair = first()
    rerender(<PasswordStrength aria-label="Password" value="aB1!" onValueChange={() => {}} />)
    expect(meterOf()).toHaveAttribute('aria-valuetext', 'Good, 3 of 4 rules met')
    expect(first()).not.toBe(fair)
  })

  it('leaves out the meter and checklist with no rules', () => {
    render(<PasswordStrength aria-label="Password" rules={[]} defaultValue="anything" />)
    expect(screen.queryByRole('meter')).toBeNull()
    expect(screen.queryByRole('list')).toBeNull()
    expect(inputOf()).not.toHaveAttribute('aria-describedby')
  })

  it('counts letters in any script as letters, not symbols', () => {
    render(<PasswordStrength aria-label="Password" defaultValue="Écolé" />)
    expect(ruleOf('Upper and lower case')).toHaveAttribute('data-met')
    expect(ruleOf('A symbol')).not.toHaveAttribute('data-met')
  })

  it('describes the input with the checklist, beside a Field description', () => {
    render(
      <Field>
        <FieldLabel>Create password</FieldLabel>
        <PasswordStrength />
        <FieldDescription>Pick something long.</FieldDescription>
      </Field>
    )
    const ids = inputOf().getAttribute('aria-describedby')!.split(' ')
    expect(ids).toContain(screen.getByRole('list').id)
    expect(ids).toContain(screen.getByText('Pick something long.').id)
  })

  it('starts over when its form resets', async () => {
    const user = userEvent.setup()
    render(
      <form data-testid="form">
        <PasswordStrength aria-label="Password" />
      </form>
    )
    await user.type(inputOf(), 'Abcdefghijk1!')
    expect(meterOf()).toHaveAttribute('aria-valuetext', 'Strong, 4 of 4 rules met')
    act(() => (screen.getByTestId('form') as HTMLFormElement).reset())
    expect(inputOf()).toHaveValue('')
    expect(meterOf()).toHaveAttribute('aria-valuenow', '0')
    expect(document.querySelector('[data-slot="password-strength"]')).not.toHaveAttribute('data-strength')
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
