export default function Card({ className = "", ...props }) {
  return (
    <div
      className={`bg-[var(--panel)] border-[var(--border)] rounded-[var(--radius)] shadow-[var(--softShadow)] ${className}`}
      {...props}
    />
  );
}
