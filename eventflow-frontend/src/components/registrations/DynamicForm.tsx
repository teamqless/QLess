import type { FormField } from '@/types'
export default function DynamicForm({ fields }: { fields: FormField[] }) {
  return (
    <>
      {fields.map((f) => {
        const attrs = { name: f.id, required: f.required, placeholder: f.placeholder }
        return f.type === 'checkbox' ? (
          <label key={f.id} className="check">
            <input type="checkbox" name={f.id} value="true" required={f.required} />
            {f.label} {f.placeholder} {f.required ? '*' : ''}
          </label>
        ) : (
          <label key={f.id}>
            {f.label}
            {f.required ? ' *' : ''}
            {f.type === 'select' ? (
              <select name={f.id} required={f.required}>
                <option value="">Choose an option</option>
                {f.options?.map((opt) => (
                  <option key={opt}>{opt}</option>
                ))}
              </select>
            ) : f.type === 'textarea' ? (
              <textarea {...attrs} />
            ) : (
              <input {...attrs} type={f.type === 'phone' ? 'tel' : f.type === 'file' ? 'url' : f.type} />
            )}
            {f.type === 'file' && <small>Paste a link the organizer can open.</small>}
          </label>
        )
      })}
    </>
  )
}
