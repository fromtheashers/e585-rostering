import { CheckCircle2 } from "lucide-react";
import { CopyButton, ShareButtons } from "@/components/client";

/**
 * Shown to admins once every required role for a Friday has someone: a ready-made message
 * listing who is serving, to paste into the group chat so people confirm their roles.
 */
export function ConfirmPanel({ text, id }: { text: string; id: string }) {
  return (
    <section className="panel stack" aria-labelledby={id}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <CheckCircle2 size={18} aria-hidden />
        <h2 id={id} style={{ fontSize: "var(--fs-md)", fontWeight: 600 }}>
          Every role is filled
        </h2>
      </div>
      <p className="small muted">Send this to the group chat so everyone confirms their role.</p>
      <pre className="copybox">{text}</pre>
      <div className="actions">
        <CopyButton text={text} label="Copy confirmation" className="btn sm primary" />
        <ShareButtons text={text} />
      </div>
    </section>
  );
}
