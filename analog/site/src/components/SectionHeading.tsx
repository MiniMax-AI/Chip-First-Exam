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
      <h2 className="text-xl leading-8 font-[650] tracking-[-0.03em] sm:text-2xl">{title}</h2>
      {subtitle && <p className="mt-1 text-sm leading-[22px] text-muted">{subtitle}</p>}
    </div>
  );
}
