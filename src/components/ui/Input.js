import { forwardRef, useId } from 'react';
import './Input.css';

export const Input = forwardRef(function Input({
  label,
  hint,
  error,
  leftAddon,
  rightAddon,
  fullWidth = false,
  className = '',
  id: providedId,
  ...props
}, ref) {
  const generatedId = useId();
  const id = providedId || generatedId;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={`input-wrapper ${fullWidth ? 'input-wrapper--full-width' : ''} ${className}`.trim()}>
      {label && (
        <label htmlFor={id} className="input__label">
          {label}
        </label>
      )}
      <div className="input__field-wrapper">
        {leftAddon && (
          <span className="input__addon input__addon--left" aria-hidden="true">
            {leftAddon}
          </span>
        )}
        <input
          ref={ref}
          id={id}
          className={`input ${error ? 'input--error' : ''} ${leftAddon ? 'input--has-left-addon' : ''} ${rightAddon ? 'input--has-right-addon' : ''}`}
          aria-describedby={describedBy}
          aria-invalid={!!error}
          {...props}
        />
        {rightAddon && (
          <span className="input__addon input__addon--right" aria-hidden="true">
            {rightAddon}
          </span>
        )}
      </div>
      {hint && !error && (
        <p id={hintId} className="input__hint" role="status">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="input__error" role="alert" aria-live="polite">
          {error}
        </p>
      )}
    </div>
  );
});

Input.displayName = 'Input';

export function Textarea({ label, hint, error, fullWidth = false, className = '', id: providedId, ...props }) {
  const generatedId = useId();
  const id = providedId || generatedId;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={`input-wrapper ${fullWidth ? 'input-wrapper--full-width' : ''} ${className}`.trim()}>
      {label && (
        <label htmlFor={id} className="input__label">
          {label}
        </label>
      )}
      <textarea
        id={id}
        className={`input input--textarea ${error ? 'input--error' : ''}`}
        aria-describedby={describedBy}
        aria-invalid={!!error}
        {...props}
      />
      {hint && !error && (
        <p id={hintId} className="input__hint" role="status">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="input__error" role="alert" aria-live="polite">
          {error}
        </p>
      )}
    </div>
  );
}

export function Select({ label, hint, error, options, placeholder, fullWidth = false, className = '', id: providedId, ...props }) {
  const generatedId = useId();
  const id = providedId || generatedId;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={`input-wrapper ${fullWidth ? 'input-wrapper--full-width' : ''} ${className}`.trim()}>
      {label && (
        <label htmlFor={id} className="input__label">
          {label}
        </label>
      )}
      <div className="input__select-wrapper">
        <select
          id={id}
          className={`input ${error ? 'input--error' : ''}`}
          aria-describedby={describedBy}
          aria-invalid={!!error}
          {...props}
        >
          {placeholder && <option value="" disabled>{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <span className="input__select-icon" aria-hidden="true">▼</span>
      </div>
      {hint && !error && (
        <p id={hintId} className="input__hint" role="status">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="input__error" role="alert" aria-live="polite">
          {error}
        </p>
      )}
    </div>
  );
}

export default Input;