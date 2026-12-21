type IconProps = { size?: number };

export function LineIcon({ size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M24 10.3C24 5 18.62.65 12 .65S0 5 0 10.3c0 4.78 4.27 8.78 10.04 9.54.39.09.92.26 1.06.59.12.3.08.78.04 1.08l-.17 1.02c-.06.3-.24 1.18 1.03.65 1.28-.54 6.91-4.07 9.43-6.97C23.14 14.32 24 12.42 24 10.3Z" />
      <path d="M4.5 8.1v4.5H7m1.7-4.5v4.5m2.2 0V8.1l3.4 4.5V8.1m5.1 0h-2.8v4.5h2.8m-2.8-2.25h2.6"
        fill="none" stroke="#fff" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function FacebookIcon({ size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M24 12a12 12 0 1 0-13.875 11.854v-8.385H7.078V12h3.047V9.356c0-3.008 1.792-4.669 4.533-4.669 1.313 0 2.686.235 2.686.235v2.953H15.83c-1.49 0-1.955.925-1.955 1.874V12h3.328l-.532 3.469h-2.796v8.385A12.003 12.003 0 0 0 24 12Z" />
    </svg>
  );
}
