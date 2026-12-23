import { Icon } from "@/components/icon";

export function Field({ label, hint, wide, children }: { label: string; hint?: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <label className={`grid content-start gap-1.5 ${wide ? "sm:col-span-full" : ""}`}>
      <span className="text-[13px] font-medium">{label}</span>
      {children}
      {hint ? <span className="text-xs text-muted">{hint}</span> : null}
    </label>
  );
}

export const controlClass =
  "w-full min-h-10 rounded-lg border border-line bg-paper px-3 py-2 text-ink outline-none placeholder:text-muted/70 hover:border-[#b3c4c9] focus:border-data focus:ring-3 focus:ring-data/15 disabled:opacity-60";

const button = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-3.5 text-[13px] font-medium whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-50";

/** Also for links that look like buttons. */
export const buttonClass = {
  primary: `${button} bg-ink text-white hover:bg-[#24404b]`,
  quiet: `${button} border border-line bg-paper text-ink hover:bg-canvas`,
  danger: `${button} border border-danger/30 bg-paper text-danger hover:bg-danger-soft`,
  bare: `${button} text-muted hover:bg-mist hover:text-ink`,
};

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement>;

export const PrimaryButton = (props: ButtonProps) => <button {...props} className={buttonClass.primary} />;
export const QuietButton = (props: ButtonProps) => <button {...props} className={buttonClass.quiet} />;
export const BareButton = (props: ButtonProps) => <button {...props} className={buttonClass.bare} />;
export const DangerButton = (props: ButtonProps) => <button {...props} className={buttonClass.danger} />;

/** An error stays where it is; "saved" passes by at the bottom of the screen. */
export function Notice({ error, saved }: { error: string; saved: string }) {
  return (
    <>
      {error ? (
        <p role="alert" className="flex items-start gap-2.5 rounded-lg bg-danger-soft px-3.5 py-2.5 text-danger">
          <Icon name="alert" className="mt-0.5 size-4" />
          {error}
        </p>
      ) : null}
      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-5 z-50 flex justify-center empty:hidden">
        {saved && !error ? (
          <p className="flex animate-toast items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-white shadow-lg">
            <Icon name="check" />
            {saved}
          </p>
        ) : null}
      </div>
    </>
  );
}
