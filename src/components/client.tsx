"use client";

import { startTransition, useActionState, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { CalendarDays, Check, Copy, Home, Menu, MessageCircle, Share, UserRound } from "lucide-react";
import type { FormState } from "@/lib/actions";
import { formData, isRedirect, useSaver } from "./optimistic";

export function SubmitButton({
  children,
  pending,
  className = "btn",
  ...rest
}: { children: ReactNode; pending?: string; className?: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const status = useFormStatus();
  return (
    <button type="submit" className={className} disabled={status.pending} aria-busy={status.pending} {...rest}>
      {status.pending && pending ? pending : children}
    </button>
  );
}

/**
 * A Yes / Maybe / No style choice. The new answer shows the moment it's tapped and
 * saves in the background; if the save fails it goes back and a toast says so.
 */
export function AutoSeg({
  action,
  name,
  value,
  options,
  hidden,
  label,
  wide,
}: {
  action: (form: FormData) => Promise<void>;
  name: string;
  value: string | null;
  options: { value: string; label: string }[];
  hidden: Record<string, string | number>;
  label: string;
  wide?: boolean;
}) {
  const [current, pick] = useBackgroundSave(action, name, value, hidden);
  const group = useGlidingPill(current);
  // The form only scopes the radio group, so arrow keys stay within this row. It never submits.
  return (
    <form onSubmit={(e) => e.preventDefault()}>
      <div ref={group} className={`seg${wide ? " wide" : ""}`} role="radiogroup" aria-label={label}>
        <span className="seg-pill" aria-hidden />
        {options.map((o) => (
          <label key={o.value}>
            <input type="radio" name={name} value={o.value} checked={current === o.value} onChange={() => pick(o.value)} />
            {o.label}
          </label>
        ))}
      </div>
    </form>
  );
}

/**
 * One pill sits behind the chosen option and slides to the next choice instead of jumping.
 * Until the page's script runs, the chosen option draws its own background, so nothing is missing.
 */
function useGlidingPill(current: string | null) {
  const group = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const g = group.current;
    const pill = g?.querySelector<HTMLElement>(".seg-pill");
    if (!g || !pill) return;
    const place = (animate: boolean) => {
      const label = g.querySelector("input:checked")?.closest("label");
      if (!label) {
        pill.style.opacity = "0";
        return;
      }
      if (!animate) pill.style.transition = "none";
      pill.style.width = `${label.offsetWidth}px`;
      pill.style.transform = `translateX(${label.offsetLeft}px)`;
      pill.style.opacity = "1";
      if (!animate) {
        void pill.offsetWidth; // apply the jump before turning the slide back on
        pill.style.transition = "";
      }
    };
    // The first placement jumps into position; later choices glide.
    place(g.classList.contains("has-pill"));
    g.classList.add("has-pill");
    // A resize (the phone turning, text getting bigger) moves the pill without a slide. The
    // observer reports once as soon as it starts, so only a real change in width counts.
    let width = g.offsetWidth;
    const ro = new ResizeObserver(() => {
      if (g.offsetWidth === width) return;
      width = g.offsetWidth;
      place(false);
    });
    ro.observe(g);
    return () => ro.disconnect();
  }, [current]);
  return group;
}

/**
 * Keeps a control's value on screen while its save runs. Server props only take
 * over again once nothing is saving, so a reply to an older tap can't undo a newer one.
 */
function useBackgroundSave<T extends string | null>(
  action: (form: FormData) => Promise<void>,
  name: string,
  value: T,
  hidden: Record<string, string | number>,
) {
  const { fail } = useSaver();
  const [current, setCurrent] = useState<T>(value);
  const saving = useRef(0);
  useEffect(() => {
    if (saving.current === 0) setCurrent(value);
  }, [value]);
  function pick(next: T) {
    const before = current;
    setCurrent(next);
    saving.current++;
    startTransition(async () => {
      try {
        await action(formData({ ...hidden, [name]: next ?? "" }));
      } catch (e) {
        if (isRedirect(e)) throw e;
        setCurrent(before);
        fail();
      } finally {
        saving.current--;
      }
    });
  }
  return [current, pick] as const;
}

/** A form for actions that report back (errors or a short confirmation). */
export function StateForm({
  action,
  children,
  className,
  resetOnOk,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  children: ReactNode;
  className?: string;
  resetOnOk?: boolean;
}) {
  const [state, formAction] = useActionState(action, undefined);
  const ref = useRef<HTMLFormElement>(null);
  // Every answer counts as new, even the same error twice, so its notice arrives again and
  // is read out again instead of sitting there unchanged.
  const [seen, setSeen] = useState({ state, n: 0 });
  if (seen.state !== state) setSeen({ state, n: seen.n + 1 });
  useEffect(() => {
    if (state?.ok && resetOnOk) ref.current?.reset();
  }, [state, resetOnOk]);
  return (
    <form ref={ref} action={formAction} className={className}>
      {children}
      {state?.error ? (
        <p key={`e${seen.n}`} className="notice error" role="alert">
          {state.error}
        </p>
      ) : null}
      {state?.ok ? (
        <p key={`o${seen.n}`} className="notice ok" role="status">
          {state.ok}
        </p>
      ) : null}
    </form>
  );
}

export function CopyButton({ text, label = "Copy", done = "Copied", className = "btn sm" }: { text: string; label?: string; done?: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(t);
  }, [copied]);
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
        } catch {
          window.prompt("Copy this text:", text);
        }
      }}
    >
      {/* The tick pops in so a copy that worked is plain to see; the copy icon comes back quietly. */}
      {copied ? <Check key="done" className="copied-tick" size={16} aria-hidden /> : <Copy key="copy" size={16} aria-hidden />}
      <span aria-live="polite">{copied ? done : label}</span>
    </button>
  );
}

/**
 * Sends text straight into a chat: a WhatsApp link that works everywhere, plus the phone's own
 * share sheet (Telegram, Messages…) where the browser has one. The share button only appears
 * after the page loads, once we know the browser supports it.
 */
export function ShareButtons({ text, className = "btn sm" }: { text: string; className?: string }) {
  const [canShare, setCanShare] = useState(false);
  useEffect(() => setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function"), []);
  return (
    <>
      <a className={className} href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer">
        <MessageCircle size={16} aria-hidden />
        Send in WhatsApp
      </a>
      {canShare ? (
        <button
          type="button"
          className={className}
          onClick={() => {
            // Closing the share sheet without picking an app rejects; that's fine.
            navigator.share({ text }).catch(() => {});
          }}
        >
          <Share size={16} aria-hidden />
          Other apps
        </button>
      ) : null}
    </>
  );
}

/** A destructive button that asks once, in place, before submitting. */
export function ConfirmButton({
  children,
  question,
  confirm,
  className = "btn sm ghost",
}: {
  children: ReactNode;
  question: string;
  confirm: string;
  className?: string;
}) {
  const [asking, setAsking] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const ask = useRef<HTMLSpanElement>(null);
  const from = useRef<number | null>(null);
  const previous = useRef(false);
  useEffect(() => {
    if (asking) cancel.current?.focus();
    else if (previous.current) trigger.current?.focus();
    previous.current = asking;
  }, [asking]);
  // The question grows out of the button that was tapped, wherever it sat in the row.
  useLayoutEffect(() => {
    const el = ask.current;
    if (!asking || !el || from.current === null) return;
    el.style.transformOrigin = `${from.current - el.getBoundingClientRect().left}px 50%`;
  }, [asking]);
  if (!asking) {
    return (
      <button
        ref={trigger}
        type="button"
        className={className}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          from.current = r.left + r.width / 2;
          setAsking(true);
        }}
      >
        {children}
      </button>
    );
  }
  return (
    <span ref={ask} className="actions confirm-ask" role="group" aria-label={question} onKeyDown={(e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setAsking(false);
      }
    }}>
      <span className="small">{question}</span>
      <SubmitButton className="btn sm danger" pending="Working…">
        {confirm}
      </SubmitButton>
      <button ref={cancel} type="button" className="btn sm ghost" onClick={() => setAsking(false)}>
        Cancel
      </button>
    </span>
  );
}

const TABS = [
  { href: "", label: "Home", Icon: Home },
  { href: "/calendar", label: "Calendar", Icon: CalendarDays },
  { href: "/me", label: "Me", Icon: UserRound },
  { href: "/more", label: "More", Icon: Menu },
];

function useActiveTab(base: string) {
  const path = usePathname();
  return (href: string) => {
    const full = base + href;
    if (href === "") return path === base || path.startsWith(`${base}/m/`);
    if (href === "/more") return path.startsWith(full) || path.startsWith(`${base}/organiser`);
    return path.startsWith(full);
  };
}

export function TabsInline({ base }: { base: string }) {
  const active = useActiveTab(base);
  return (
    <nav className="tabs-inline" aria-label="Main">
      {TABS.map(({ href, label }) => (
        <Link key={label} href={base + href} aria-current={active(href) ? "page" : undefined}>
          {label}
        </Link>
      ))}
    </nav>
  );
}

export function TabBar({ base }: { base: string }) {
  const active = useActiveTab(base);
  return (
    <nav className="tabbar" aria-label="Main">
      {TABS.map(({ href, label, Icon }) => (
        <Link key={label} href={base + href} aria-current={active(href) ? "page" : undefined}>
          <Icon size={22} strokeWidth={active(href) ? 2.1 : 1.7} aria-hidden />
          {label}
        </Link>
      ))}
    </nav>
  );
}

export function Toast({ message, persistent = false }: { message: string; persistent?: boolean }) {
  const [phase, setPhase] = useState<"shown" | "leaving" | "gone">("shown");
  useEffect(() => {
    if (persistent) return;
    const leave = setTimeout(() => setPhase("leaving"), 2600);
    const gone = setTimeout(() => setPhase("gone"), 2800);
    return () => {
      clearTimeout(leave);
      clearTimeout(gone);
    };
  }, [persistent]);
  if (phase === "gone") return null;
  return (
    <div className={phase === "leaving" ? "toast is-leaving" : "toast"}>
      <span role="status">{message}</span>
      {persistent ? <button type="button" className="toast-dismiss" onClick={() => setPhase("gone")}>Dismiss</button> : null}
    </div>
  );
}

export function TimezoneInput() {
  const [tz, setTz] = useState("UTC");
  useEffect(() => {
    try {
      setTz(Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC");
    } catch {}
  }, []);
  return <input type="hidden" name="timezone" value={tz} />;
}

/** A select that saves as soon as it changes, showing the new choice straight away. */
export function AutoSelect({
  action,
  hidden,
  name,
  value,
  options,
  className,
  label,
  id,
}: {
  action: (form: FormData) => Promise<void>;
  hidden: Record<string, string | number>;
  name: string;
  value: string;
  options: { value: string; label: string }[];
  className?: string;
  label?: string;
  id?: string;
}) {
  const [current, pick] = useBackgroundSave(action, name, value, hidden);
  return (
    <select id={id} className={className} name={name} value={current} aria-label={label} onChange={(e) => pick(e.target.value)}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

/**
 * iOS Safari only shows :active styles once the page has a touch listener,
 * so without this the press scale on buttons never appears on iPhones.
 */
export function TouchActive() {
  useEffect(() => {
    const noop = () => {};
    document.addEventListener("touchstart", noop, { passive: true });
    return () => document.removeEventListener("touchstart", noop);
  }, []);
  return null;
}

const PIN_OK = /^\d{4,6}$/;

/**
 * The fields for making a PIN, with its rules ticking off as you type rather than after
 * pressing the button. The server still checks the same rules.
 */
export function NewPinFields({
  pinLabel = "New PIN",
  confirmLabel = "Type it again",
  confirm = true,
  autoFocus,
  className = "input pin",
}: {
  pinLabel?: string;
  confirmLabel?: string;
  confirm?: boolean;
  autoFocus?: boolean;
  className?: string;
}) {
  const [pin, setPin] = useState("");
  const [again, setAgain] = useState("");
  const pinRef = useRef<HTMLInputElement>(null);
  const rulesId = useId();
  // A form that clears itself after saving clears these too, so the ticks clear with it.
  useEffect(() => {
    const form = pinRef.current?.form;
    if (!form) return;
    const clear = () => {
      setPin("");
      setAgain("");
    };
    form.addEventListener("reset", clear);
    return () => form.removeEventListener("reset", clear);
  }, []);
  const input = { className, type: "password", inputMode: "numeric", pattern: "[0-9]{4,6}", maxLength: 6, required: true, autoComplete: "new-password" } as const;
  const rules = [
    { met: PIN_OK.test(pin), text: "4 to 6 digits" },
    ...(confirm ? [{ met: PIN_OK.test(pin) && pin === again, text: "Both PINs match" }] : []),
  ];
  const pinField = (
    <div className="field">
      <label htmlFor="pin">{pinLabel}</label>
      <input {...input} ref={pinRef} id="pin" name="pin" autoFocus={autoFocus} aria-describedby={rulesId} onInput={(e) => setPin(e.currentTarget.value)} />
    </div>
  );
  return (
    <>
      {confirm ? (
        <div className="field-pair">
          {pinField}
          <div className="field">
            <label htmlFor="confirm">{confirmLabel}</label>
            <input {...input} id="confirm" name="confirm" aria-describedby={rulesId} onInput={(e) => setAgain(e.currentTarget.value)} />
          </div>
        </div>
      ) : (
        pinField
      )}
      <ul className="rules" id={rulesId}>
        {rules.map((r) => (
          <li key={r.text} className={r.met ? "met" : undefined}>
            <span className="rule-tick" aria-hidden>
              {r.met ? <Check size={12} strokeWidth={3} /> : null}
            </span>
            {r.text}
            <span className="visually-hidden">{r.met ? ", done" : ", not yet"}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
