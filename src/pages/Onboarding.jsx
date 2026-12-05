import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../components/Button.jsx'
import { Chips } from '../components/Chips.jsx'
import { Field } from '../components/Field.jsx'
import { PublicFooter } from '../components/PublicFooter.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { consumeNextPath } from '../lib/authRedirect.js'
import { supabase } from '../lib/supabase.js'
import './Login.css'

const YEAR_OPTIONS = [
  '1st year',
  '2nd year',
  '3rd year',
  '4th year',
  'PG',
  'PhD',
  'Other',
]

const RESIDENCE_OPTIONS = [
  { value: 'hostel', label: 'Hostel' },
  { value: 'day_scholar', label: 'Day scholar' },
]

export function Onboarding() {
  const { user, profile, refreshProfile, signOut } = useAuth()
  const navigate = useNavigate()

  const initialName =
    profile?.full_name || user?.user_metadata?.full_name || user?.user_metadata?.name || ''

  const [fullName, setFullName] = useState(initialName)
  const [year, setYear] = useState(profile?.year || '')
  const [department, setDepartment] = useState(profile?.department || '')
  const [residence, setResidence] = useState(profile?.residence || '')
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)

  function validate() {
    const nextErrors = {}
    const cleanName = fullName.trim()
    const cleanDept = department.trim()

    if (cleanName.length < 2 || cleanName.length > 80) {
      nextErrors.fullName = 'Enter your name (2 to 80 characters).'
    }
    if (!YEAR_OPTIONS.includes(year)) {
      nextErrors.year = 'Choose your year.'
    }
    if (cleanDept.length < 2 || cleanDept.length > 80) {
      nextErrors.department = 'Enter your department (for example, CSE or ECE).'
    }
    if (residence !== 'hostel' && residence !== 'day_scholar') {
      nextErrors.residence = 'Choose hostel or day scholar.'
    }
    return nextErrors
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitError('')
    const nextErrors = validate()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    if (!supabase || !user) {
      setSubmitError('Sign in again to save your profile.')
      return
    }

    setSaving(true)
    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: fullName.trim(),
        year,
        department: department.trim(),
        residence,
      })
      .eq('id', user.id)
      .select()
      .single()

    if (error) {
      setSaving(false)
      setSubmitError(error.message || 'Could not save your profile.')
      return
    }

    await refreshProfile()
    setSaving(false)
    navigate(consumeNextPath('/home'), { replace: true })
  }

  return (
    <div className="public-page">
      <header className="public-header">
        <div className="container public-header-inner">
          <span className="public-logo">CampusShare</span>
          <Button variant="ghost" onClick={signOut}>
            Sign out
          </Button>
        </div>
      </header>

      <main className="login-main">
        <div className="container">
          <section className="login-card" aria-labelledby="onboarding-heading">
            <div>
              <h1 id="onboarding-heading" className="login-title">
                Finish your profile
              </h1>
              <p className="login-subtitle">
                Other students see your name, year, and department on listings.
              </p>
            </div>

            {submitError ? (
              <p className="login-error" role="alert">
                {submitError}
              </p>
            ) : null}

            <form className="login-form" onSubmit={handleSubmit} noValidate>
              <Field
                label="Full name"
                type="text"
                autoComplete="name"
                placeholder="Your name"
                value={fullName}
                error={errors.fullName}
                disabled={saving}
                onChange={(event) => setFullName(event.target.value)}
              />

              <Field
                label="Year"
                as="select"
                value={year}
                error={errors.year}
                disabled={saving}
                onChange={(event) => setYear(event.target.value)}
              >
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
                placeholder="CSE, ECE, Mechanical..."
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
                  onChange={(value) => setResidence(value)}
                />
                {errors.residence ? (
                  <p className="field-error" role="alert">
                    {errors.residence}
                  </p>
                ) : null}
              </div>

              <Button type="submit" variant="primary" fullWidth disabled={saving}>
                {saving ? 'Saving...' : 'Continue'}
              </Button>
            </form>
          </section>
        </div>
      </main>

      <PublicFooter />
    </div>
  )
}
