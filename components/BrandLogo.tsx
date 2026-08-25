export function BrandLogo({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg
      className={`${className} shrink-0`}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="9" fill="#0B2A20" stroke="#1B4537" strokeWidth="1.2" />
      <path
        d="M9 25V11L18 20L27 11V25"
        stroke="#10B981"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="18" cy="24.5" r="1.8" fill="#C9922E" />
    </svg>
  );
}
