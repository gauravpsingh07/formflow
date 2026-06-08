export default function Button({
  variant = "primary",
  className = "",
  ...props
}) {
  const base =
    "inline-flex items-center justify-center rounded-full px-5 py-2.5 text-sm font-semibold transition active:translate-y-[1px] disabled:opacity-50 disabled:pointer-events-none";

  const styles = {
    primary: "bg-[var(--lime)] text-black border border-black shadow-[0_6px_0_rgba(0,0,0,0.85)] hover:brightness-95",
    secondary: "bg-white text-black border border-black hover:bg-black hover:text-white",
    ghost: "bg-transparent text-black hover:bg-black/5",
    danger: "bg-[#ff4d4d] text-black border border-black shadow-[0_6px_0_rgba(0,0,0,0.85)] hover:brightness-95",
  };

  return <button className={`${base} ${styles[variant]} ${className}`} {...props} />;
}
