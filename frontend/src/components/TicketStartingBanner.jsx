export default function TicketStartingBanner({
  priceText,
  onBookNow,
  disabled = false,
}) {
  return (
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
  );
}
