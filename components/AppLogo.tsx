import type { AppInfo } from "../lib/apps";

export default function AppLogo({
  app,
  fill,
  className,
}: {
  app: AppInfo;
  fill?: string; // override the brand color (e.g. white logo on a dark bar)
  className?: string;
}) {
  return (
    <svg viewBox="0 0 24 24" role="img" aria-label={app.name} className={className} fill={fill ?? app.color}>
      <path d={app.path} />
    </svg>
  );
}

/** Logo on a white circle so dark brand logos stay visible in dark mode. */
export function LogoBadge({ app }: { app: AppInfo }) {
  return (
    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white ring-1 ring-black/10">
      <AppLogo app={app} className="h-4 w-4" />
    </span>
  );
}
