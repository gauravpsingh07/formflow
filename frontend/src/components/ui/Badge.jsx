export default function Badge({ tone = "neutral", className = "", children }) {
  const tones = {
    neutral: "bg-black text-white",
    lime: "bg-[var(--lime)] text-black border border-black",
    outline: "bg-white text-black border border-black",
  };
  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${tones[tone]} ${className}`}>
      {children}
    </span>
  );
}
