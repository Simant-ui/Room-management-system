export function BrandLogo({
  size = 36,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/logo.png"
      alt="RentSathi Logo"
      width={size}
      height={size}
      className={`rounded-xl object-contain shrink-0 ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
