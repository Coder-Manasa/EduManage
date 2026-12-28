const AVATAR_TONES = [
  'bg-[#E0E7FF] text-[#1E3A8A]',
  'bg-[#DBEAFE] text-[#1D4ED8]',
  'bg-[#E2E8F0] text-[#0F172A]',
  'bg-[#DCFCE7] text-[#166534]',
  'bg-[#FEF3C7] text-[#92400E]',
  'bg-[#F1F5F9] text-[#334155]',
];

function getInitials(name: string): string {
  const cleaned = name.replace(/^(Dr|Prof|Mr|Mrs|Ms)\.\s+/i, '').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'EM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getToneIndex(name: string): number {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) % AVATAR_TONES.length;
  }
  return Math.abs(hash);
}

export function AvatarInitials({
  name,
  size = 'sm',
  dark = false,
}: {
  name: string;
  size?: 'sm' | 'md';
  dark?: boolean;
}) {
  const dims = size === 'md' ? 'w-9 h-9 text-xs' : 'w-8 h-8 text-[11px]';
  const tone = dark
    ? 'bg-[#1D4ED8]/30 text-[#BFDBFE] border border-[#60A5FA]/25'
    : AVATAR_TONES[getToneIndex(name)];

  return (
    <span
      aria-hidden="true"
      className={`${dims} ${tone} rounded-full inline-flex items-center justify-center font-display font-semibold tracking-tight shrink-0 select-none`}
    >
      {getInitials(name)}
    </span>
  );
}

export function BrandMark({ light = false }: { light?: boolean }) {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        width="28"
        height="28"
        rx="7"
        fill={light ? '#1D4ED8' : '#0C1829'}
      />
      <path
        d="M7 10.5L14 7L21 10.5L14 14L7 10.5Z"
        stroke="white"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M9.5 13V17.5C9.5 18.6 11.5 20 14 20C16.5 20 18.5 18.6 18.5 17.5V13"
        stroke="white"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
