"use client";

import { FormEvent, useState } from "react";
import clsx from "clsx";

const TOPICS = [
  { value: "warehouse", label: "Warehouse company" },
  { value: "bank", label: "Bank or lender" },
  { value: "depositor", label: "Farmer or trader" },
  { value: "other", label: "Something else" },
] as const;

type Topic = (typeof TOPICS)[number]["value"];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const inputClass = (invalid: boolean) =>
  clsx(
    "block w-full rounded-lg bg-white px-3.5 py-2.5 text-[15px] text-gray-900 ring-1 ring-inset placeholder:text-gray-400 focus:outline-none focus:ring-2",
    invalid
      ? "ring-danger-300 focus:ring-danger-500"
      : "ring-gray-300 focus:ring-brand-600",
  );

const Field = ({
  id,
  label,
  optional,
  error,
  children,
}: {
  id: string;
  label: string;
  optional?: boolean;
  error?: string;
  children: React.ReactNode;
}) => (
  <div className="flex flex-col gap-1.5">
    <label htmlFor={id} className="text-[14px] font-medium text-gray-900">
      {label}
      {optional && <span className="font-normal text-gray-400"> (optional)</span>}
    </label>
    {children}
    {error && (
      <p id={`${id}-error`} className="text-[13px] text-danger-600">
        {error}
      </p>
    )}
  </div>
);

const CopyAddress = ({ email }: { email: string }) => {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(email).then(
          () => {
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
          },
          () => {},
        );
      }}
      className="rounded-md px-2 py-1 text-[13px] font-medium text-brand-700 ring-1 ring-inset ring-gray-300 transition-colors hover:bg-gray-50"
    >
      {copied ? "Copied" : "Copy"}
    </button>
  );
};

/**
 * There's no form inbox on the backend yet, so sending opens the visitor's
 * own email app with the message written out, addressed to our team. The
 * address is always shown too, for anyone without an email app set up.
 */
export const ContactForm = ({ email }: { email: string }) => {
  const [name, setName] = useState("");
  const [from, setFrom] = useState("");
  const [organisation, setOrganisation] = useState("");
  const [topic, setTopic] = useState<Topic>("warehouse");
  const [message, setMessage] = useState("");
  const [tried, setTried] = useState(false);
  const [opened, setOpened] = useState(false);

  const errors = {
    name: name.trim() ? undefined : "Enter your name.",
    from: EMAIL_RE.test(from.trim()) ? undefined : "Enter an email we can reply to.",
    message: message.trim() ? undefined : "Tell us what you'd like to talk about.",
  };
  const shown = (key: keyof typeof errors) => (tried ? errors[key] : undefined);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (errors.name || errors.from || errors.message) return;
    const topicLabel = TOPICS.find((t) => t.value === topic)!.label;
    const org = organisation.trim();
    const subject = `${topicLabel}: ${name.trim()}${org ? `, ${org}` : ""}`;
    const body = [
      message.trim(),
      "",
      "--",
      name.trim(),
      org,
      from.trim(),
    ]
      .filter((line, i) => line || i < 3)
      .join("\n");
    window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setOpened(true);
  };

  return (
    <form
      onSubmit={submit}
      noValidate
      className="flex flex-col gap-5 rounded-xl border border-gray-200 bg-white p-6 shadow-[0_24px_48px_-36px_rgba(6,36,30,0.3)] sm:p-8"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="contact-name" label="Your name" error={shown("name")}>
          <input
            id="contact-name"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={Boolean(shown("name"))}
            aria-describedby={shown("name") ? "contact-name-error" : undefined}
            className={inputClass(Boolean(shown("name")))}
          />
        </Field>
        <Field id="contact-email" label="Work email" error={shown("from")}>
          <input
            id="contact-email"
            type="email"
            autoComplete="email"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            aria-invalid={Boolean(shown("from"))}
            aria-describedby={shown("from") ? "contact-email-error" : undefined}
            className={inputClass(Boolean(shown("from")))}
          />
        </Field>
      </div>

      <Field id="contact-organisation" label="Organisation" optional>
        <input
          id="contact-organisation"
          autoComplete="organization"
          value={organisation}
          onChange={(e) => setOrganisation(e.target.value)}
          className={inputClass(false)}
        />
      </Field>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-[14px] font-medium text-gray-900">
          You&apos;re with
        </legend>
        <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
          {TOPICS.map((t) => (
            <label
              key={t.value}
              className={clsx(
                "flex cursor-pointer items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-[14px] ring-1 ring-inset transition-colors",
                topic === t.value
                  ? "bg-brand-25 font-medium text-brand-900 ring-brand-600"
                  : "text-gray-700 ring-gray-300 hover:bg-gray-50",
              )}
            >
              <input
                type="radio"
                name="topic"
                value={t.value}
                checked={topic === t.value}
                onChange={() => setTopic(t.value)}
                className="size-4 accent-brand-700"
              />
              {t.label}
            </label>
          ))}
        </div>
        {topic === "depositor" && (
          <p className="mt-1 text-[13.5px] leading-relaxed text-gray-600">
            Your account comes from the warehouse that stores your commodity,
            so they&apos;re the quickest way in. Write to us if they
            aren&apos;t on SecureStore yet.
          </p>
        )}
      </fieldset>

      <Field id="contact-message" label="Message" error={shown("message")}>
        <textarea
          id="contact-message"
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          aria-invalid={Boolean(shown("message"))}
          aria-describedby={shown("message") ? "contact-message-error" : undefined}
          className={clsx(inputClass(Boolean(shown("message"))), "resize-y")}
        />
      </Field>

      <div className="flex flex-col gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:items-center sm:gap-5">
        <button
          type="submit"
          className="inline-flex h-12 items-center justify-center rounded-lg bg-brand-900 px-6 text-[15px] font-medium text-white transition-colors hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
        >
          Send via email
        </button>
        <p className="text-[13px] leading-relaxed text-gray-500">
          Opens in your email app, ready to send.
        </p>
      </div>

      <div
        role="status"
        className={clsx(
          "flex flex-wrap items-center justify-between gap-3 rounded-lg px-4 py-3 text-[14px]",
          opened ? "bg-brand-25 text-brand-900 ring-1 ring-inset ring-brand-100" : "bg-gray-50 text-gray-600",
        )}
      >
        <span className="min-w-0">
          {opened ? "Didn't open? Email us at " : "Or email us at "}
          <span className="select-all break-all font-medium text-gray-900">
            {email}
          </span>
        </span>
        <CopyAddress email={email} />
      </div>
    </form>
  );
};
