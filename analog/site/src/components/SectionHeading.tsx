export default function SectionHeading({
  id,
  title,
  subtitle,
}: {
  id?: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <div id={id} className="mb-3 scroll-mt-16">
      <h2 className="text-lg font-bold tracking-tight sm:text-xl">{title}</h2>
      {subtitle && <p className="mt-1 text-[13px] text-muted">{subtitle}</p>}
    </div>
  );
}
