export function MiseLogo({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const iconDim = size === 'sm' ? 24 : size === 'lg' ? 44 : 30;
  const textClass =
    size === 'sm'
      ? 'text-lg'
      : size === 'lg'
        ? 'text-3xl'
        : 'text-xl';

  return (
    <span className="inline-flex items-center gap-2 select-none whitespace-nowrap shrink-0">
      <svg
        width={iconDim}
        height={iconDim}
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M13 18C13 12.5 16.5 9 20 7C21.5 11 20.5 15 18 18H13Z"
          fill="#63A328"
        />
        <path
          d="M22 18C22.5 13 26 10 30 9.5C29.5 13.5 27 16.5 24 18H22Z"
          fill="#9AD92A"
        />
        <circle cx="15.5" cy="13.5" r="2.2" fill="#F28C38" />
        <path
          d="M6 19.5C6 18.6716 6.67157 18 7.5 18H32.5C33.3284 18 34 18.6716 34 19.5C34 27.5081 27.732 34 20 34C12.268 34 6 27.5081 6 19.5Z"
          fill="#9AD92A"
        />
        <path
          d="M11 23C11.5 26.5 14.5 29 18 29.5"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.7"
        />
      </svg>
      <span
        className={`font-display font-bold tracking-tight text-[#174E31] ${textClass}`}
      >
        mise
      </span>
    </span>
  );
}
