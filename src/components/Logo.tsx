import React from 'react';

interface LogoProps {
  size?: number;
  showWordmark?: boolean;
  subtitle?: string;
}

export const CatatDuitLogo: React.FC<LogoProps> = ({
  size = 38,
  showWordmark = true,
  subtitle,
}) => {
  const uid = React.useId().replace(/:/g, '');
  return (
    <div className="inline-flex items-center gap-3 shrink-0 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0 drop-shadow-sm"
      >
        <defs>
          <linearGradient id={`bg-${uid}`} x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#065f46" />
            <stop offset="55%" stopColor="#04392b" />
            <stop offset="100%" stopColor="#021f18" />
          </linearGradient>
          <linearGradient id={`flap-${uid}`} x1="14" y1="12" x2="48" y2="30" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#a7f3d0" />
            <stop offset="100%" stopColor="#10b981" />
          </linearGradient>
          <linearGradient id={`pocket-${uid}`} x1="18" y1="22" x2="50" y2="52" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#34d399" />
            <stop offset="100%" stopColor="#059669" />
          </linearGradient>
          <linearGradient id={`coin-${uid}`} x1="35" y1="30" x2="46" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="50%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>
        </defs>

        {/* Precision Squircle Housing */}
        <rect x="2" y="2" width="60" height="60" rx="17" fill={`url(#bg-${uid})`} />
        <rect
          x="2.75"
          y="2.75"
          width="58.5"
          height="58.5"
          rx="16.25"
          stroke="#6ee7b7"
          strokeOpacity="0.26"
          strokeWidth="1.5"
        />

        {/* Back Ledger Page / Folded Note */}
        <path
          d="M14.5 22C14.5 17.3056 18.3056 13.5 23 13.5H43.5C45.7091 13.5 47.5 15.2909 47.5 17.5V21H23C19.4101 21 16.5 23.9101 16.5 27.5V43.5C15.2422 42.3455 14.5 40.7131 14.5 38.9V22Z"
          fill={`url(#flap-${uid})`}
        />

        {/* Foreground Vault Pocket */}
        <rect x="18.5" y="23" width="31" height="26.5" rx="7.5" fill={`url(#pocket-${uid})`} />
        <rect
          x="19.25"
          y="23.75"
          width="29.5"
          height="25"
          rx="6.75"
          stroke="#a7f3d0"
          strokeOpacity="0.35"
          strokeWidth="1.2"
        />

        {/* Geometric Ledger Lines */}
        <path
          d="M24 30.5H31.5M24 36.25H29M24 42H32"
          stroke="#022c22"
          strokeOpacity="0.4"
          strokeWidth="2.2"
          strokeLinecap="round"
        />

        {/* Gold Rupiah Clasp Seal */}
        <circle cx="40.5" cy="36.25" r="6.25" fill="#022c22" />
        <circle cx="40.5" cy="36.25" r="3.6" fill={`url(#coin-${uid})`} />
      </svg>

      {showWordmark && (
        <div className="flex flex-col leading-none">
          <span className="font-display text-lg font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50 whitespace-nowrap">
            Catat<span className="text-emerald-600 dark:text-emerald-400">Duit</span>
          </span>
          {subtitle && (
            <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mt-0.5 whitespace-nowrap">
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
