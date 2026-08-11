import React from "react";

export function EtherlinkLogo({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <circle cx="50" cy="50" r="50" fill="#26E289" />
      <circle cx="50" cy="50" r="37.5" fill="#18181B" />
      <path
        d="M22.5 50C22.5 34.8 34.8 22.5 50 22.5C54.8 22.5 59.3 23.7 63.3 25.9L55.8 33.4C54 32.8 52 32.5 50 32.5C40.3 32.5 32.5 40.3 32.5 50C32.5 52 32.8 54 33.4 55.8L25.9 63.3C23.7 59.3 22.5 54.8 22.5 50Z"
        fill="#26E289"
      />
      <path
        d="M77.5 50C77.5 65.2 65.2 77.5 50 77.5C45.2 77.5 40.7 76.3 36.7 74.1L44.2 66.6C46 67.2 48 67.5 50 67.5C59.7 67.5 67.5 59.7 67.5 50C67.5 48 67.2 46 66.6 44.2L74.1 36.7C76.3 40.7 77.5 45.2 77.5 50Z"
        fill="#26E289"
      />
      <rect
        x="36"
        y="32"
        width="40"
        height="11"
        rx="5.5"
        transform="rotate(-45 36 32)"
        fill="#26E289"
      />
      <rect
        x="18"
        y="50"
        width="40"
        height="11"
        rx="5.5"
        transform="rotate(-45 18 50)"
        fill="#26E289"
      />
    </svg>
  );
}

export function EthLogo({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <circle cx="16" cy="16" r="16" fill="#627EEA" />
      <path d="M16.498 4v8.87l7.497 3.35L16.498 4z" fill="#C0CBF6" />
      <path d="M16.498 4L9 16.22l7.498-3.35V4z" fill="#FFFFFF" />
      <path d="M16.498 21.968v6.027L24 17.616l-7.502 4.352z" fill="#C0CBF6" />
      <path d="M16.498 27.995v-6.028L9 17.616l7.498 10.379z" fill="#FFFFFF" />
      <path d="M16.498 20.573l7.497-4.353-7.497-3.348v7.701z" fill="#8197E6" />
      <path d="M9 16.22l7.498 4.353v-7.701L9 16.22z" fill="#C0CBF6" />
    </svg>
  );
}

export function UsdcLogo({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <circle cx="50" cy="50" r="50" fill="#155EEF" />
      <path
        d="M40 20.5C28.2 24.8 19.5 36.3 19.5 50C19.5 63.7 28.2 75.2 40 79.5"
        stroke="white"
        strokeWidth="7"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M60 20.5C71.8 24.8 80.5 36.3 80.5 50C80.5 63.7 71.8 75.2 60 79.5"
        stroke="white"
        strokeWidth="7"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M50 17.5V82.5"
        stroke="white"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M59 34C59 29 55 25.5 50 25.5C45 25.5 41 29 41 34C41 40 45 42.5 50 44.5C55 46.5 59 49 59 55.5C59 62 54.5 65.5 50 65.5C44.5 65.5 41 61.5 41 56.5"
        stroke="white"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

export function BtcLogo({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <circle cx="16" cy="16" r="16" fill="#F7931A" />
      <path
        d="M22.3 13.5c.3-2-1.2-3.1-3.3-3.8l.7-2.7-1.7-.4-.6 2.6c-.4-.1-.9-.2-1.4-.3l.7-2.6-1.7-.4-.7 2.7c-.4-.1-.7-.2-1.1-.3l-2.3-.6-.5 1.8s1.2.3 1.2.3c.7.2.8.7.6 1.1l-.8 3.3c0 .1.1.1.1.2l.1-.1-1.2 4.8c-.1.3-.4.7-1 .5 0 0-1.2-.3-1.2-.3l-.9 2 2.2.6c.4.1.8.2 1.2.3l-.7 2.8 1.7.4.7-2.7c.5.1.9.2 1.4.3l-.7 2.7 1.7.4.7-2.8c2.9.5 5.1.3 6-2.3.8-2-.1-3.1-1.5-3.8 1.1-.3 1.9-1.1 2.1-2.7zm-3.8 5.6c-.5 2.1-4 1-5.1.7l.9-3.7c1.1.3 4.8.8 4.2 3zm.5-5.7c-.5 1.9-3.4.9-4.4.7l.8-3.3c1 .3 4.1.8 3.6 2.6z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export function TezosLogo({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <circle cx="16" cy="16" r="16" fill="#2C7DF7" />
      <path
        d="M9 10h14v2.5h-5.2v10.5h-3.6V12.5H9V10zm2.7 6.5h8.6v2.8h-5.6l5.6 4.7H16.4l-4.7-4.7v-2.8z"
        fill="#FFFFFF"
      />
    </svg>
  );
}
