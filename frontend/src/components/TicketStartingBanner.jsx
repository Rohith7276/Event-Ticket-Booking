export default function TicketStartingBanner({
  priceText,
  upcomingCount,
  totalOpenSeats,
  onBookNow,
  disabled = false,
}) {
  return (
    <div className="booking-hero-grid">
      <div className="ticket-ad-banner">
        <div className="ad-left">
          <div className="logo-backdrop">
            <svg
              viewBox="0 0 190 124"
              width="150"
              height="98"
              aria-label="Ticket Logo"
            >
              <path
                d="M 10,10 H 180 V 42 A 20,20 0 0,0 180,82 V 114 H 10 V 82 A 20,20 0 0,0 10,42 Z"
                fill="#F8F7F2"
                stroke="#C82323"
                strokeWidth="7"
                strokeLinejoin="round"
              />
              <text
                x="95"
                y="64"
                fontFamily="system-ui, sans-serif"
                fontSize="28"
                fontWeight="900"
                letterSpacing="2"
                textAnchor="middle"
                fill="none"
                stroke="#C82323"
                strokeWidth="2.2"
              >
                TICKET
              </text>
              <line
                x1="48"
                y1="84"
                x2="108"
                y2="84"
                stroke="#C82323"
                strokeWidth="5"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>

        <div className="ad-divider" />

        <div className="ad-right">
          <span className="ad-badge">LIMITED OFFER</span>
          <h2 className="ad-heading">Ticket starting from</h2>
          <div className="ad-price">{priceText}</div>
          <button
            className="ad-cta"
            type="button"
            disabled={disabled}
            onClick={onBookNow}
          >
            Book Now &rarr;
          </button>
        </div>
      </div>

      <div className="stats-stack">
        <div className="stat-card">
          <div className="stat-content">
            <span className="stat-label">UPCOMING EVENTS</span>
            <div className="stat-value">{upcomingCount}</div>
            <span className="stat-sub">Live &amp; scheduled</span>
          </div>
          <div className="stat-icon-box stat-icon-crimson" aria-hidden="true">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#C82323"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="4" width="18" height="18" rx="3" ry="3" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-content">
            <span className="stat-label">OPEN SEATS</span>
            <div className="stat-value stat-value-green">
              {totalOpenSeats.toLocaleString("en-IN")}
            </div>
            <span className="stat-sub">Available to book</span>
          </div>
          <div className="stat-icon-box stat-icon-green" aria-hidden="true">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#1B7A43"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M19 9V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v3" />
              <path d="M3 16a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v2H7v-2a2 2 0 0 0-4 0Z" />
              <path d="M5 18v2" />
              <path d="M19 18v2" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
