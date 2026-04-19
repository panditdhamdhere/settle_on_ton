/** Shared gradient backdrop for landing + app routes */
export function AppBackground() {
  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_85%_55%_at_50%_-15%,rgba(16,185,129,0.18),transparent_58%),radial-gradient(ellipse_55%_45%_at_95%_35%,rgba(45,212,191,0.06),transparent),radial-gradient(ellipse_45%_40%_at_5%_85%,rgba(16,185,129,0.07),transparent)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(9,9,11,0)_0%,#09090b_42%,#09090b_100%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.4] [background-image:linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] [background-size:56px_56px]"
      />
    </>
  );
}
