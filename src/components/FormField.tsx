import { useId, type InputHTMLAttributes } from 'react'

interface FormFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> {
  label: string
  value: string
  onChange: (value: string) => void
  hint?: string
  error?: string | null
  // Shows "(optional)" after the label.
  optional?: boolean
}

export const inputClasses =
  'h-12 w-full rounded-md border bg-surface px-4 text-[15px] text-ink placeholder:text-muted/70 ' +
  'transition-colors focus:outline-none focus:ring-2 focus:ring-ink/10'

export default function FormField({
  label,
  type = 'text',
  value,
  onChange,
  hint,
  error,
  optional,
  className = '',
  id: idProp,
  ...inputProps
}: FormFieldProps) {
  const generatedId = useId()
  const id = idProp ?? generatedId
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-[13px] font-medium text-ink">
        {label}
        {optional && <span className="ml-1 font-normal text-muted">(optional)</span>}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`${inputClasses} ${error ? 'border-danger focus:border-danger' : 'border-border focus:border-ink'}`}
        {...inputProps}
      />
      {error ? (
        <p id={`${id}-error`} className="text-[13px] text-danger">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="text-[13px] text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  )
}
