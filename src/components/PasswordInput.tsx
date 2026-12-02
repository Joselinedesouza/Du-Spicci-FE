import { useId, useState } from 'react'
import type { InputHTMLAttributes } from 'react'
import Icon from './Icon'

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string
  hint?: string
}

export default function PasswordInput({ label, hint, id, ...inputProps }: Props) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const [visible, setVisible] = useState(false)

  return (
    <div className="field">
      <label htmlFor={inputId}>{label}</label>
      <div className="password-input">
        <input
          {...inputProps}
          id={inputId}
          type={visible ? 'text' : 'password'}
          aria-describedby={hint ? `${inputId}-hint` : undefined}
        />
        <button
          type="button"
          className="password-toggle"
          onClick={() => setVisible(!visible)}
          aria-label={`${visible ? 'Nascondi' : 'Mostra'} ${label.toLowerCase()}`}
          aria-pressed={visible}
          aria-controls={inputId}
          title={visible ? 'Nascondi password' : 'Mostra password'}
          disabled={inputProps.disabled}
        >
          <Icon name={visible ? 'eyeOff' : 'eye'} />
        </button>
      </div>
      {hint && (
        <span className="field-hint" id={`${inputId}-hint`}>
          {hint}
        </span>
      )}
    </div>
  )
}
