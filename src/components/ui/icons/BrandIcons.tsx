import React from "react";

export function EtherlinkLogo({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <rect width="32" height="32" rx="8" fill="#0052FF" />
      <path d="M16 6.5L24 16L16 25.5L8 16L16 6.5Z" fill="white" />
      <path d="M16 11.2L20 16L16 20.8L12 16L16 11.2Z" fill="#0052FF" />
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
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <circle cx="16" cy="16" r="16" fill="#2775CA" />
      <path
        d="M16 6C10.48 6 6 10.48 6 16s4.48 10 10 10 10-4.48 10-10S21.52 6 16 6zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z"
        fill="#FFFFFF"
        fillOpacity="0.4"
      />
      <path
        d="M16.5 10.5c-2.2 0-3.7 1.1-4.2 2.7h2c.3-.7 1-1.1 2.2-1.1 1.2 0 2 .6 2 1.5 0 .8-.5 1.2-1.9 1.5l-1.5.3c-2.3.4-3.5 1.5-3.5 3.2 0 1.9 1.6 3.1 4 3.1 2.5 0 4-1.2 4.5-2.9h-2c-.3.8-1.2 1.3-2.5 1.3-1.3 0-2.1-.6-2.1-1.5 0-.8.6-1.3 2-1.6l1.5-.3c2.4-.4 3.6-1.5 3.6-3.3 0-1.9-1.5-3-4.1-3zM16 8.5v2h-1v-2h1zm0 13v2h-1v-2h1z"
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
        d="M9 10h14v2.5h-5.2v10.5h-3.6V12.5H9V10zm2.7 6.5h8.6v2.8h-5.6l5.6 4.7H16.4l-4.7-4.7v-2.8z"
        fill="#FFFFFF"
      />
    </svg>
  );
}
