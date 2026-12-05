import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PublicHeader } from '../components/PublicHeader.jsx'
import { PublicFooter } from '../components/PublicFooter.jsx'
import { COLLEGE } from '../config/college.js'
import './Landing.css'

const STEPS = [
  {
    number: '1',
    title: 'List it.',
    body: 'Add photos and pick sell, give free, or swap.',
  },
  {
    number: '2',
    title: 'Chat and agree.',
    body: 'Make an offer and settle the price.',
  },
  {
    number: '3',
    title: 'Meet on campus.',
    body: 'Hand it over and rate each other.',
  },
]

export function Landing() {
  const [heroMissing, setHeroMissing] = useState(false)

  return (
    <div className="public-page">
      <PublicHeader />

      <main className="public-main">
        <section className="hero-section">
          <div className="container hero-grid">
            <div>
              <h1 className="hero-headline">
                <span className="hero-headline-line">Give your stuff a</span>
                <span className="hero-headline-line">
                  <span className="hero-highlight">second</span>
                </span>
                <span className="hero-headline-line">semester.</span>
              </h1>

              <div className="hero-subwrap">
                <p className="hero-subline">
                  Buy, sell, and share with fellow students.
                </p>
                <svg
                  className="hero-underline"
                  viewBox="0 0 260 12"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M2 8.5C68 2.5 178 2 258 6.5"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </div>

              <div className="hero-cta-row">
                <Link to="/login" className="btn btn-primary">
                  Continue with Google
                </Link>
                <Link to="/login?mode=email" className="hero-email-link">
                  Use an email code
                </Link>
              </div>

              <p className="hero-college-note">
                Made for students of {COLLEGE.name}.
              </p>

              <ul className="hero-tags" aria-label="Listing types">
                <li className="hero-tag">Sell</li>
                <li className="hero-tag">Give free</li>
                <li className="hero-tag">Swap</li>
              </ul>
            </div>

            <div className="hero-media">
              {heroMissing ? (
                <div className="hero-placeholder">
                  <span>Hero image goes here</span>
                </div>
              ) : (
                <img
                  src="/hero.png"
                  width={640}
                  height={480}
                  alt="Students exchanging a textbook on campus"
                  className="hero-image"
                  onError={() => setHeroMissing(true)}
                />
              )}
            </div>
          </div>
        </section>

        <section className="how-section" aria-labelledby="how-it-works-heading">
          <div className="container">
            <h2 id="how-it-works-heading" className="how-heading">
              How it works
            </h2>
            <ol className="how-grid">
              {STEPS.map((step) => (
                <li key={step.number} className="how-card">
                  <span className="how-step-num" aria-hidden="true">
                    {step.number}
                  </span>
                  <h3 className="how-card-title">{step.title}</h3>
                  <p className="how-card-body">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  )
}
