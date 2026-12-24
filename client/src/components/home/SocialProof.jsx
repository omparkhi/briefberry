import customerAvatar from "../../assets/customer-avatar.jpg";

function G2Icon({ className = "" }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="G2"
      className={className}
    >
      <path
        d="M12 2.5C6.75 2.5 2.5 6.75 2.5 12C2.5 17.25 6.75 21.5 12 21.5C15.95 21.5 19.34 19.09 20.77 15.65H17.15C15.99 17.4 14.13 18.5 12 18.5C8.41 18.5 5.5 15.59 5.5 12C5.5 8.41 8.41 5.5 12 5.5C13.5 5.5 14.88 6.01 15.98 6.86L18.12 4.72C16.45 3.33 14.32 2.5 12 2.5Z"
        fill="currentColor"
      />
      <path
        d="M21.2 11.2H12.4V14.2H17.7C17.45 15.35 16.78 16.33 15.86 16.98L18.65 18.7C20.22 17.25 21.2 15.15 21.2 12.8V11.2Z"
        fill="currentColor"
      />
      <text
        x="16.2"
        y="9.2"
        fill="currentColor"
        fontSize="6.5"
        fontWeight="700"
        fontFamily="system-ui, sans-serif"
      >
        2
      </text>
    </svg>
  );
}

function StarIcon() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="text-brand"
    >
      <path d="M12 2.4c.42 0 .8.24.98.62l2.45 5.08 5.58.78c.42.06.76.35.89.75.13.4.02.84-.29 1.13l-4.06 3.92.98 5.55c.07.42-.1.84-.44 1.09-.35.25-.8.28-1.18.08L12 18.72l-4.91 2.68c-.38.2-.83.17-1.18-.08-.34-.25-.51-.67-.44-1.09l.98-5.55-4.06-3.92a1.08 1.08 0 0 1-.29-1.13c.13-.4.47-.69.89-.75l5.58-.78 2.45-5.08c.18-.38.56-.62.98-.62Z" />
    </svg>
  );
}

// Placeholder testimonial — replace with a verified customer quote, photo, and rating before launch.
const QUOTE_LINE_1 = "Booked 3x more qualified demos";
const QUOTE_LINE_2 = "in our very first week.";
const RATING = "4.8/5";

export function SocialProof() {
  return (
    <div
      id="customers"
      className="mt-9 flex flex-wrap items-center justify-center gap-x-10 gap-y-4 sm:gap-x-14"
    >
      {/* Left: Avatar + two-line quote */}
      <div className="flex items-center gap-3.5 text-left">
        <img
          src={customerAvatar}
          alt="Customer avatar"
          className="h-8 w-8 shrink-0 rounded-full border border-strong object-cover object-top"
        />
        <p className="max-w-[235px] text-[13px] leading-[1.35] text-muted">
          {QUOTE_LINE_1}
          <br />
          {QUOTE_LINE_2}
        </p>
      </div>

      {/* Right: G2 mark + 5 rounded stars + rating */}
      <div className="flex items-center gap-2.5">
        <G2Icon className="text-brand" />
        <div className="flex items-center gap-1" aria-label={`Rated ${RATING} stars`}>
          <StarIcon />
          <StarIcon />
          <StarIcon />
          <StarIcon />
          <StarIcon />
        </div>
        <span className="ml-1 text-[15px] font-medium text-heading">{RATING}</span>
      </div>
    </div>
  );
}

export default SocialProof;
