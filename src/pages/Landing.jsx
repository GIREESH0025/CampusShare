import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { PublicHeader } from '../components/PublicHeader.jsx'
import { PublicFooter } from '../components/PublicFooter.jsx'
import { useAuth } from '../context/AuthContext.jsx'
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
  const { user, profileComplete, isBlocked, loading } = useAuth()
  const [heroMissing, setHeroMissing] = useState(false)

  if (!loading && user) {
    if (isBlocked) return <Navigate to="/login" replace />
    if (!profileComplete) return <Navigate to="/onboarding" replace />
    return <Navigate to="/home" replace />
  }

  return (
    <div className="public-page">
      <PublicHeader />

      <main className="public-main">
        <section className="hero-section">
          <div className="container hero-grid">
            <div className="hero-copy">
              <h1 className="hero-headline">
                <span className="hero-headline-line">Give your stuff</span>
                <span className="hero-headline-line hero-headline-accent">
                  <span>a</span>{' '}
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
                  viewBox="0 0 320 12"
                  fill="none"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M2 8.5C86 2.5 224 2 318 6.5"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </div>

              <div className="hero-cta-row">
                <Link to="/home" className="btn btn-primary">
                  Browse items
                </Link>
                <Link to="/login" className="btn btn-secondary">
                  Sign in
                </Link>
              </div>

              <p className="hero-college-note">
                Made for students of {COLLEGE.name}.
              </p>
            </div>

            <div className="hero-media">
              <div className="hero-frame">
                {heroMissing ? (
                  <div className="hero-placeholder">
                    <span>Hero image goes here</span>
                  </div>
                ) : (
                  <img
                    src="/hero.png"
                    width={1210}
                    height={824}
                    alt="Two students exchanging a textbook on campus with sell, give free, and swap tags"
                    className="hero-image"
                    decoding="async"
                    onError={() => setHeroMissing(true)}
                  />
                )}
              </div>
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
