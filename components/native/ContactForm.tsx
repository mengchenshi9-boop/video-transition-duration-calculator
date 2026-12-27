"use client";

import { useState } from "react";
import { uiStringsFor } from "../../lib/ui-strings";

// The site's own contact form: posts to the Worker, which stores the message
// in D1 and answers whether it was stored.

export default function ContactForm() {
  const t = uiStringsFor("en");
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setStatus(t.contactSending);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(data.get("name") ?? ""),
          email: String(data.get("email") ?? ""),
          topic: String(data.get("topic") ?? ""),
          message: String(data.get("message") ?? ""),
        }),
      });
      const body = (await response.json().catch(() => ({}))) as { ok?: boolean; stored?: boolean; error?: string };
      if (response.ok && body.ok === true && body.stored === true) {
        setStatus(t.contactStored);
        form.reset();
      } else {
        setStatus(body.error ? `${t.contactFailed}: ${body.error}` : t.contactFailed);
      }
    } catch {
      setStatus(t.contactFailed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="contact-form" data-shipsite-contact onSubmit={onSubmit}>
      <div className="field-row">
        <label htmlFor="contact-email">{t.contactEmailLabel}</label>
        <input id="contact-email" type="email" name="email" required autoComplete="email" />
      </div>
      <div className="field-row">
        <label htmlFor="contact-topic">{t.contactTopicLabel}</label>
        <input id="contact-topic" type="text" name="topic" maxLength={120} />
      </div>
      <div className="field-row">
        <label htmlFor="contact-message">{t.contactMessageLabel}</label>
        <textarea id="contact-message" name="message" rows={6} required />
      </div>
      <p className="status-line contact-retain">{t.contactRetention}</p>
      <div className="capability-actions">
        <button type="submit" className="btn-primary primary" disabled={busy} aria-busy={busy}>
          {busy ? t.contactSending : t.contactSubmit}
        </button>
      </div>
      <p className="status-line" data-shipsite-status role="status" aria-live="polite">
        {status ?? ""}
      </p>
    </form>
  );
}
