import React from "react";

export function EtherlinkLogo({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <rect width="24" height="24" rx="6" fill="#0052FF" />
      <path
        d="M12 4.5L18.5 12L12 19.5L5.5 12L12 4.5Z"
        fill="white"
      />
      <path
        d="M12 8L15.5 12L12 16L8.5 12L12 8Z"
        fill="#0052FF"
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
      <path
        d="M16.498 4v8.87l7.497 3.35L16.498 4z"
        fill="#C0CBF6"
      />
      <path
        d="M16.498 4L9 16.22l7.498-3.35V4z"
        fill="#FFFFFF"
      />
      <path
        d="M16.498 21.968v6.027L24 17.616l-7.502 4.352z"
        fill="#C0CBF6"
      />
      <path
        d="M16.498 27.995v-6.028L9 17.616l7.498 10.379z"
        fill="#FFFFFF"
      />
      <path
        d="M16.498 20.573l7.497-4.353-7.497-3.348v7.701z"
        fill="#8197E6"
      />
      <path
        d="M9 16.22l7.498 4.353v-7.701L9 16.22z"
        fill="#C0CBF6"
      />
    </svg>
  );
}

export function UsdcLogo({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <circle cx="16" cy="16" r="16" fill="#2775CA" />
      <path
        d="M16 7c-4.97 0-9 4.03-9 9s4.03 9 9 9 9-4.03 9-9-4.03-9-9-9zm.5 14.5v1.5h-1v-1.5c-2.02-.28-3.5-1.74-3.5-3.6 0-2.1 1.6-3.2 4.3-3.7 2.1-.38 2.7-.8 2.7-1.7 0-.9-.8-1.5-2.2-1.5-1.4 0-2.3.5-2.7 1.5h-2c.4-2 2.1-3.3 4.4-3.5V7.5h1v1.5c2 .28 3.5 1.6 3.5 3.5 0 2-1.5 3.1-4.2 3.6-2.2.4-2.8.9-2.8 1.8 0 .9.9 1.6 2.3 1.6 1.6 0 2.6-.7 3-1.8h2c-.4 2.1-2.2 3.5-4.8 3.8z"
        fill="#FFFFFF"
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
        d="M10 9h12v3h-4.5v11h-3V12H10V9zm2 7.5h8v3h-8v-3z"
        fill="#FFFFFF"
      />
    </svg>
  );
}
