type IconProps = {
  className?: string;
};

const BASE_PROPS = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: "1.75",
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true as const,
};

export function BowlIcon({ className = "" }: IconProps) {
  return (
    <svg {...BASE_PROPS} className={className}>
      <path d="M4 11h16a8 8 0 0 1-16 0Z" />
      <path d="M8.5 7.5c0-1.2 1-1.7 1-2.8" />
      <path d="M12 7.5c0-1.4 1.1-2 1.1-3.2" />
      <path d="M15.5 7.5c0-1.2 1-1.7 1-2.8" />
    </svg>
  );
}

export function PantryIcon({ className = "" }: IconProps) {
  return (
    <svg {...BASE_PROPS} className={className}>
      <path d="M4 7.5 12 3l8 4.5v9L12 21l-8-4.5v-9Z" />
      <path d="M4 7.5 12 12l8-4.5" />
      <path d="M12 12v9" />
    </svg>
  );
}

export function ChevronRightIcon({ className = "" }: IconProps) {
  return (
    <svg {...BASE_PROPS} className={className}>
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}

export function CardIcon({ className = "" }: IconProps) {
  return (
    <svg {...BASE_PROPS} className={className}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 10h18" />
      <path d="M7 15h4" />
    </svg>
  );
}

export function BankIcon({ className = "" }: IconProps) {
  return (
    <svg {...BASE_PROPS} className={className}>
      <path d="M3 9 12 4l9 5" />
      <path d="M5 10v7M9 10v7M15 10v7M19 10v7" />
      <path d="M3 20h18" />
    </svg>
  );
}

export function PhoneIcon({ className = "" }: IconProps) {
  return (
    <svg {...BASE_PROPS} className={className}>
      <rect x="7" y="3" width="10" height="18" rx="2" />
      <path d="M11 18h2" />
    </svg>
  );
}

export function CashIcon({ className = "" }: IconProps) {
  return (
    <svg {...BASE_PROPS} className={className}>
      <rect x="3" y="6" width="18" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="M6 9h.01M18 15h.01" />
    </svg>
  );
}

export function LockIcon({ className = "" }: IconProps) {
  return (
    <svg {...BASE_PROPS} className={className}>
      <rect x="5" y="10" width="14" height="10" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

export function CheckIcon({ className = "" }: IconProps) {
  return (
    <svg {...BASE_PROPS} className={className}>
      <path d="m5 12 4 4L19 6" />
    </svg>
  );
}

export function PinIcon({ className = "" }: IconProps) {
  return (
    <svg {...BASE_PROPS} className={className}>
      <path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11Z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  );
}

export function CalendarIcon({ className = "" }: IconProps) {
  return (
    <svg {...BASE_PROPS} className={className}>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </svg>
  );
}

export function ClockIcon({ className = "" }: IconProps) {
  return (
    <svg {...BASE_PROPS} className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

export function ArrowLeftIcon({ className = "" }: IconProps) {
  return (
    <svg {...BASE_PROPS} className={className}>
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}

export function TrashIcon({ className = "" }: IconProps) {
  return (
    <svg {...BASE_PROPS} className={className}>
      <path d="M4 7h16" />
      <path d="M9 7V4h6v3" />
      <path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12" />
      <path d="M10 11v6M14 11v6" />
    </svg>
  );
}

export function CartIcon({ className = "" }: IconProps) {
  return (
    <svg {...BASE_PROPS} className={className} width="24" height="24">
      <circle cx="9" cy="20" r="1.5" />
      <circle cx="18" cy="20" r="1.5" />
      <path d="M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h9.8a1 1 0 0 0 1-.8L21 8H6" />
    </svg>
  );
}

export function ReceiptIcon({ className = "" }: IconProps) {
  return (
    <svg {...BASE_PROPS} className={className}>
      <path d="M5 4h14v17l-2.5-1.5L14 21l-2-1.5L10 21l-2.5-1.5L5 21V4Z" />
      <path d="M9 9h6M9 13h4" />
    </svg>
  );
}
