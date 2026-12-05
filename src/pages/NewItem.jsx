import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ItemForm } from '../components/ItemForm.jsx'

export function NewItem() {
  const navigate = useNavigate()
  const [submitError, setSubmitError] = useState('')

  function handleSubmit() {
    setSubmitError('Publishing will be wired in the next step.')
  }

  return (
    <section className="container item-form-page">
      <div className="item-form-card">
        <h1 className="item-form-title">List an item</h1>
        <ItemForm
          submitLabel="Publish item"
          submitError={submitError}
          onSubmit={handleSubmit}
          onCancel={() => navigate('/home')}
        />
      </div>
    </section>
  )
}
