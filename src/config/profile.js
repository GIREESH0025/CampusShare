export const YEAR_OPTIONS = [
  '1st year',
  '2nd year',
  '3rd year',
  '4th year',
  'PG',
  'PhD',
  'Other',
]

export const RESIDENCE_OPTIONS = [
  { value: 'hostel', label: 'Hostel' },
  { value: 'day_scholar', label: 'Day scholar' },
]

export function validateProfileFields({ fullName, year, department, residence }) {
  const errors = {}
  const cleanName = fullName.trim()
  const cleanDept = department.trim()

  if (cleanName.length < 2 || cleanName.length > 80) {
    errors.fullName = 'Enter your name (2 to 80 characters).'
  }
  if (!YEAR_OPTIONS.includes(year)) {
    errors.year = 'Choose your year.'
  }
  if (cleanDept.length < 2 || cleanDept.length > 80) {
    errors.department = 'Enter your department (for example, CSE or ECE).'
  }
  if (residence !== 'hostel' && residence !== 'day_scholar') {
    errors.residence = 'Choose hostel or day scholar.'
  }

  return errors
}
