
export default function Home() {
  return (
    <div className="home-container">
      <div className="hero-section">
        <div className="hero-content">
          <h1 className="hero-title">Pickup → Service → Drop</h1>
          <p className="hero-description">
            Book a trusted driver to shuttle your car/bike to a partner service
            center and back. Experience seamless vehicle maintenance with
            complete peace of mind.
          </p>
          <div className="features-grid">
            <div className="feature-item">
              <div className="feature-icon">📋</div>
              <span>Pre/Post photo checklist</span>
            </div>
            <div className="feature-item">
              <div className="feature-icon">🔐</div>
              <span>OTP at pickup & return</span>
            </div>
            <div className="feature-item">
              <div className="feature-icon">📍</div>
              <span>Live status tracking</span>
            </div>
            <div className="feature-item">
              <div className="feature-icon">💰</div>
              <span>Simple transparent pricing</span>
            </div>
          </div>
          <div className="cta-section">
            <button className="button primary-cta">Get Started</button>
            <button className="button secondary learn-more">Learn More</button>
          </div>
        </div>
      </div>
      <div className="info-card">
        <small className="muted">
          🚀 Demo build for validation. Data resets on server restart.
        </small>
      </div>
    </div>
  );
}
