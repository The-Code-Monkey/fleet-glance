"use client";

import React from "react";

export default function MarketingHome() {
  return (
    <main className="marketing-shell">
      <nav aria-label="Main navigation" className="marketing-nav">
        <a className="marketing-brand" href="#top">
          <span className="brand-mark">F</span>
          <span>
            <strong>FleetGlance</strong>
            <small>Vehicle operations</small>
          </span>
        </a>
        <div className="marketing-links">
          <a href="#how-it-works">How it works</a>
          <a href="#features">Features</a>
          <a href="#pricing">Pricing</a>
        </div>
        <div className="marketing-nav-actions">
          <a className="text-button" href="/auth/login">Sign in</a>
          <a className="lime-button" href="/auth/signup">Start tracking</a>
        </div>
      </nav>

      <section className="marketing-hero" id="top">
        <div className="hero-copy">
          <p className="eyebrow light-eyebrow">Fleet compliance, without the chase</p>
          <h1>
            Keep your fleet<br />
            <em>moving forward.</em>
          </h1>
          <p className="hero-lede">
            FleetGlance gives growing businesses one clear view of MOTs, servicing, tax and recalls — so nothing gets
            missed and every vehicle stays on the road.
          </p>
          <div className="hero-actions">
            <a className="lime-button large-button" href="/auth/signup">Get started today <span>→</span></a>
            <a className="hero-secondary" href="#how-it-works">See how it works <span>↓</span></a>
          </div>
          <div className="hero-proof">
            <span className="proof-avatars">
              <i>J</i>
              <i>M</i>
              <i>A</i>
            </span>
            <span>
              <strong>Built for busy fleet teams</strong>
              <small>Simple enough to use from day one</small>
            </span>
          </div>
        </div>
        <div aria-label="Fleet overview preview" className="hero-visual">
          <div className="visual-top">
            <span>Fleet overview</span>
            <span className="sync-pill"><i />Live data</span>
          </div>
          <div className="visual-title">
            <strong>Good morning, Rowan.</strong>
            <small>Tuesday, 22 October 2024</small>
          </div>
          <div className="visual-stats">
            <span>
              <small>Total vehicles</small>
              <b>24</b>
            </span>
            <span>
              <small>MOT compliant</small>
              <b>22<em>/24</em></b>
            </span>
          </div>
          <div className="visual-alert">
            <span className="alert-icon">!</span>
            <span>
              <strong>3 vehicles need attention</strong>
              <small>Upcoming MOTs and an open recall</small>
            </span>
            <b>→</b>
          </div>
          <div className="mini-table">
            <div>
              <span>LK21 XPT</span>
              <i>Valid</i>
              <small>Ford Transit Custom</small>
            </div>
            <div>
              <span>YR19 KDV</span>
              <i className="warn">Due soon</i>
              <small>Mercedes-Benz Sprinter</small>
            </div>
            <div>
              <span>BD68 LHF</span>
              <i className="danger">Expired</i>
              <small>Peugeot Boxer</small>
            </div>
          </div>
        </div>
      </section>

      <section className="logo-strip">
        <span>For the teams keeping Britain moving</span>
        <div>
          <b>CONSTRUCTION</b>
          <b>FIELD SERVICES</b>
          <b>DELIVERY</b>
          <b>CARE SERVICES</b>
        </div>
      </section>

      <section className="story-section" id="how-it-works">
        <div className="section-kicker">Less admin. More road.</div>
        <div>
          <h2>
            The calm in your<br />
            <em>busy fleet.</em>
          </h2>
          <p>
            Fleet management should not mean chasing spreadsheets, digging through inboxes or remembering every renewal
            date. FleetGlance brings the important details together and tells you what to do next.
          </p>
          <a className="dark-button" href="/auth/signup">Explore FleetGlance <span>→</span></a>
        </div>
      </section>

      <section className="feature-section" id="features">
        <div className="feature-heading">
          <div>
            <p className="section-kicker">Everything in one glance</p>
            <h2>
              Stay ahead of<br />
              <em>every deadline.</em>
            </h2>
          </div>
          <p>From one van to a growing fleet, FleetGlance turns compliance into a clear, manageable routine.</p>
        </div>
        <div className="feature-grid">
          <article>
            <span className="feature-number">01</span>
            <div className="feature-symbol">◷</div>
            <h3>Never miss an MOT</h3>
            <p>See upcoming tests before they become urgent, with clear status for every vehicle.</p>
          </article>
          <article>
            <span className="feature-number">02</span>
            <div className="feature-symbol">⌁</div>
            <h3>Know what needs attention</h3>
            <p>One focused view of servicing, tax and recalls, without the spreadsheet overhead.</p>
          </article>
          <article>
            <span className="feature-number">03</span>
            <div className="feature-symbol">↗</div>
            <h3>Keep your team moving</h3>
            <p>Give everyone the confidence that the fleet is safe, compliant and ready to work.</p>
          </article>
        </div>
      </section>

      <section className="pricing-banner" id="pricing">
        <div>
          <p className="section-kicker">Straightforward pricing</p>
          <h2>
            Small fleet or<br />
            <em>scaling fast?</em>
          </h2>
        </div>
        <div className="pricing-copy">
          <p>
            Plans start at just <strong>£5 per month</strong> for up to five vehicles. Add vehicles as you grow, with no
            complicated setup or hidden fees.
          </p>
          <a className="lime-button large-button" href="/auth/signup">Choose your plan <span>→</span></a>
        </div>
      </section>

      <footer className="marketing-footer">
        <a className="marketing-brand" href="#top">
          <span className="brand-mark">F</span>
          <span>
            <strong>FleetGlance</strong>
            <small>Vehicle operations</small>
          </span>
        </a>
        <span>© {new Date().getFullYear()} FleetGlance.co.uk</span>
        <span className="legal-links">
          <a href="/terms">Terms</a>
          <a href="/privacy">Privacy</a>
          <a href="/cookies">Cookies</a>
        </span>
      </footer>
    </main>
  );
}
