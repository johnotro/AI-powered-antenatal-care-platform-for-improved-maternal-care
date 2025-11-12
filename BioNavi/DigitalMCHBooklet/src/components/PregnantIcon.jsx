// Custom Pregnancy Icon Component
export default function PregnantIcon({ size = 24, strokeWidth = 2, className = "" }) {
  return (
    <svg 
      width={size} 
      height={size} 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
      strokeLinejoin="round"
      className={className}
    >
      {/* Head */}
      <circle cx="12" cy="7" r="2.5" />
      {/* Body */}
      <path d="M12 9.5v6" />
      <path d="M9 15.5h6" />
      {/* Pregnancy bump */}
      <ellipse cx="12" cy="15" rx="4" ry="3" />
    </svg>
  )
}









