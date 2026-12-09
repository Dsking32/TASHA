import { useState } from 'react';

/**
 * Form state for admin modals: values, 422 field errors, a form-level error
 * and the saving flag. `submit(fn)` runs the request and returns its result,
 * or null when it failed (errors are already on screen).
 */
export default function useForm(initial) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (key, value) => setValues((v) => ({ ...v, [key]: value }));
  const bind = (key) => ({
    name: key,
    value: values[key] ?? '',
    onChange: (e) => set(key, e.target.type === 'checkbox' ? e.target.checked : e.target.value),
    error: errors[key]?.[0],
  });

  const reset = (next) => {
    setValues(next);
    setErrors({});
    setFormError('');
    setSaving(false);
  };

  const submit = async (fn) => {
    setSaving(true);
    setErrors({});
    setFormError('');
    try {
      return await fn(values);
    } catch (err) {
      const fieldErrors = err.errors || {};
      setErrors(fieldErrors);
      // Errors for fields on the form show under them; anything else (or no
      // field errors at all) shows as one message above the buttons.
      const unmatched = Object.keys(fieldErrors).find((key) => !(key.split('.')[0] in values));
      setFormError(unmatched ? fieldErrors[unmatched][0] : Object.keys(fieldErrors).length ? '' : err.message);
      return null;
    } finally {
      setSaving(false);
    }
  };

  return { values, set, bind, errors, setErrors, formError, setFormError, saving, submit, reset };
}
