import { Link } from 'react-router-dom'
import { PublicHeader } from '../components/PublicHeader.jsx'
import { PublicFooter } from '../components/PublicFooter.jsx'

const COLLECTED_DATA = [
  'Sign-in email and Google account name',
  'Name, year, department, and residence type (hostel or day scholar)',
  'Listings and photos you upload',
  'Chat messages, offers, and ratings',
]

export function Privacy() {
  return (
    <div className="public-page">
      <PublicHeader />

      <main className="public-main static-section">
        <div className="container">
          <div className="static-wrap">
            <div>
              <h1 className="static-title">Privacy and Terms</h1>
              <p className="static-lead">
                Plain summary of what we store, how long messages stay, and basic terms.
              </p>
            </div>

            <section className="static-card" aria-labelledby="collected-heading">
              <h2 id="collected-heading">What is collected</h2>
              <ul className="static-list">
                {COLLECTED_DATA.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>

            <section className="static-card" aria-labelledby="messages-heading">
              <h2 id="messages-heading">Messages and reports</h2>
              <p>
                Chat messages are deleted 7 days after the last message in a thread,
                except while an item is reserved.
              </p>
              <p>
                If a conversation is reported, the last 50 messages are copied into the
                report and kept as evidence for admin review.
              </p>
              <p>
                The app owner can technically access the database to run the service and
                handle safety reports.
              </p>
            </section>

            <section className="static-card" aria-labelledby="deletion-heading">
              <h2 id="deletion-heading">Account deletion</h2>
              <p>
                To delete your account and remove your profile or listings, contact the
                campus admin using the email address listed in your sign-in notice or ask
                through a support report.
              </p>
            </section>

            <section className="static-card" aria-labelledby="terms-heading">
              <h2 id="terms-heading">Basic terms</h2>
              <p>
                CampusShare is a campus-focused listing board. Only list physical items
                or study materials that follow the Rules. Users arrange meetups and
                handovers directly on campus.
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
