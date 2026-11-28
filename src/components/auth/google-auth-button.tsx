"use client";

import { useToast } from "./toast-notification";

export function GoogleAuthButton({ className }: { className?: string }) {
  const { showToast } = useToast();

  function handleClick() {
    showToast("Google authentication is not implemented yet.", "info");
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className={className}
    >
      <svg className="mr-2 size-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
          fill="#4285F4"
        />
        <path
          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.94H1.27v3.15C3.33 21.43 7.37 24 12 24z"
          fill="#34A853"
        />
        <path
          d="M5.28 14.26c-.25-.72-.38-1.49-.38-2.26s.13-1.54.38-2.26V6.59H1.27C.46 8.21 0 10.05 0 12s.46 3.79 1.27 5.41l4.01-3.15z"
          fill="#FBBC05"
        />
        <path
          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.37 0 3.33 2.57 1.27 6.59l4.01 3.15c.95-2.84 3.6-4.99 6.72-4.99z"
          fill="#EA4335"
        />
      </svg>
      Continue with Google
    </button>
  );
}
