export function LogoMark({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <rect width="40" height="40" rx="10" fill="#0F172A" />
      <g strokeWidth="4.5" strokeLinecap="round" fill="none">
        <path d="M12 29V11M28 29V11" stroke="#FFFFFF" />
        <path d="M12 11L28 29" stroke="#10B981" />
      </g>
    </svg>
  );
}

export default function Logo({ size = 32, text = 'text-xl' }) {
  return (
    <div className="flex items-center gap-2">
      <LogoMark size={size} />
      <span className={`${text} font-extrabold tracking-tight text-navy`}>Neta.</span>
    </div>
  );
}
