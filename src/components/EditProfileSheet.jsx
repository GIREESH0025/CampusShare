import { useEffect, useState } from 'react'
import { BottomSheet } from './BottomSheet.jsx'
import { Button } from './Button.jsx'
import { Chips } from './Chips.jsx'
import { Field } from './Field.jsx'
import {
  RESIDENCE_OPTIONS,
  validateProfileFields,
  YEAR_OPTIONS,
} from '../config/profile.js'
import { updateMyProfile } from '../lib/profilesApi.js'

export function EditProfileSheet({ open, userId, profile, onClose, onSaved }) {
  const [fullName, setFullName] = useState('')
  const [year, setYear] = useState('')
  const [department, setDepartment] = useState('')
  const [residence, setResidence] = useState('')
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open || !profile) return
    setFullName(profile.full_name || '')
    setYear(profile.year || '')
    setDepartment(profile.department || '')
    setResidence(profile.residence || '')
    setErrors({})
    setSubmitError('')
  }, [open, profile])

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitError('')

    const nextErrors = validateProfileFields({
      fullName,
      year,
      department,
      residence,
    })
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSaving(true)
    try {
      await updateMyProfile(userId, {
        full_name: fullName.trim(),
        year,
        department: department.trim(),
        residence,
      })
      await onSaved()
      onClose()
    } catch (err) {
      setSubmitError(err.message || 'Could not update profile.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <BottomSheet open={open} title="Edit profile" onClose={onClose}>
      <form className="filter-sheet-form" onSubmit={handleSubmit} noValidate>
        {submitError ? (
          <p className="item-form-error" role="alert">
            {submitError}
          </p>
        ) : null}

        <Field
          label="Full name"
          type="text"
          value={fullName}
          error={errors.fullName}
          disabled={saving}
          onChange={(event) => setFullName(event.target.value)}
        />

        <Field label="Year" error={errors.year}>
          {({ id, className, ...ariaProps }) => (
            <select
              id={id}
              className={className}
              value={year}
              disabled={saving}
              onChange={(event) => setYear(event.target.value)}
              {...ariaProps}
            >
              <option value="">Select year</option>
              {YEAR_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          )}
        </Field>

        <Field
          label="Department"
          type="text"
          value={department}
          error={errors.department}
          disabled={saving}
          onChange={(event) => setDepartment(event.target.value)}
        />

        <div className="field">
          <span className="field-label">Stay</span>
          <Chips
            label="Stay"
            options={RESIDENCE_OPTIONS}
            value={residence}
            wrap
            onChange={setResidence}
          />
          {errors.residence ? (
            <p className="field-error" role="alert">
              {errors.residence}
            </p>
          ) : null}
        </div>

        <div className="filter-sheet-actions">
          <Button variant="secondary" disabled={saving} onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save'}
          </Button>
        </div>
      </form>
    </BottomSheet>
  )
}
