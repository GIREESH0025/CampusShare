import { Link } from 'react-router-dom'
import { PublicHeader } from '../components/PublicHeader.jsx'
import { PublicFooter } from '../components/PublicFooter.jsx'

const BANNED_ITEMS = [
  'Alcohol, tobacco, and vapes',
  'Medicines',
  'Weapons',
  'Stolen items',
  'Leaked exam papers or answer keys',
  'Anything illegal under Indian law',
  'Anything that is not a physical item or study material',
]

export function Rules() {
  return (
    <div className="public-page">
      <PublicHeader />

      <main className="public-main static-section">
        <div className="container">
          <div className="static-wrap">
            <div>
              <h1 className="static-title">Rules</h1>
              <p className="static-lead">
                Keep listings honest, physical, and safe for campus meetups.
              </p>
            </div>

            <section className="static-card" aria-labelledby="banned-heading">
              <h2 id="banned-heading">What you cannot list</h2>
              <ul className="static-list">
                {BANNED_ITEMS.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <p>
                Listings that break these rules are removed and the user can be blocked.
              </p>
            </section>

            <section className="static-card" aria-labelledby="meetup-rules-heading">
              <h2 id="meetup-rules-heading">Campus meetups</h2>
              <p>
                Meet in public campus spots during daytime hours. CampusShare does not
                process payments or arrange delivery.
              </p>
            </section>

            <div>
              <Link to="/" className="static-back">
                Back to home
              </Link>
            </div>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  )
}
