export default function Input({ className = "", ...props }) {
  return (
    <input
      className={`w-full rounded-full border border-black px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-black/20 ${className}`}
      {...props}
    />
  );
}
