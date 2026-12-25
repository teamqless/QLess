import type { FormField, FieldType } from '@/types'
import { ArrowDown, ArrowUp, Trash2, Plus } from 'lucide-react'
export const fixed: FormField[] = [
  { id: 'attendee_name', label: 'Full name', type: 'text', required: true },
  { id: 'attendee_email', label: 'Email address', type: 'email', required: true },
]
const options = {
  text: 'Short answer',
  email: 'Email',
  phone: 'Phone',
  number: 'Number',
  textarea: 'Long answer',
  select: 'Dropdown',
  checkbox: 'Checkbox',
  file: 'File link',
}
export default function FormBuilder({
  value,
  onChange,
}: {
  value: FormField[]
  onChange: (fields: FormField[]) => void
}) {
  function update(index: number, patch: Partial<FormField>) {
    onChange(value.map((f, i) => (i === index ? { ...f, ...patch } : f)))
  }
  function move(i: number, j: number) {
    const next = value.slice()
    next.splice(j, 0, ...next.splice(i, 1))
    onChange(next)
  }
  return (
    <div className="stack">
      <h2>Registration questions</h2>
      <p>
        Full name and email are required for every pass. Paid events also collect a bank reference and
        screenshot.
      </p>
      {value.map((f, i) => (
        <fieldset className="line stack" key={f.id}>
          <div className="spread">
            <strong>Question {i + 1}</strong>
            <div className="row">
              <button aria-label="Move up" type="button" disabled={!i} onClick={() => move(i, i - 1)}>
                <ArrowUp />
              </button>
              <button
                aria-label="Move down"
                type="button"
                disabled={i === value.length - 1}
                onClick={() => move(i, i + 1)}
              >
                <ArrowDown />
              </button>
              <button
                type="button"
                aria-label="Remove question"
                onClick={() => onChange(value.filter((x) => x.id !== f.id))}
              >
                <Trash2 />
              </button>
            </div>
          </div>
          <div className="pair">
            <label>
              Question
              <input required value={f.label} onChange={(e) => update(i, { label: e.target.value })} />
            </label>
            <label>
              Answer type
              <select value={f.type} onChange={(e) => update(i, { type: e.target.value as FieldType })}>
                {Object.entries(options).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {f.type === 'select' ? (
            <label>
              Choices, one per line
              <textarea
                required
                value={f.options?.join('\n') || ''}
                onChange={(e) => update(i, { options: e.target.value.split('\n') })}
              />
            </label>
          ) : (
            <label>
              Hint
              <input
                value={f.placeholder || ''}
                onChange={(e) => update(i, { placeholder: e.target.value })}
              />
            </label>
          )}
          <label className="check">
            <input
              type="checkbox"
              checked={f.required}
              onChange={(e) => update(i, { required: e.target.checked })}
            />
            Required answer
          </label>
        </fieldset>
      ))}
      <button
        type="button"
        onClick={() =>
          onChange([...value, { id: crypto.randomUUID(), label: '', type: 'text', required: false }])
        }
      >
        <Plus />
        Add question
      </button>
    </div>
  )
}
