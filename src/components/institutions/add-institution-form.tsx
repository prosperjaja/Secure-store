"use client";

import { useState } from "react";
import { CopyButton, TextInput, Textarea } from "@mantine/core";
import { Buildings2, Copy, People, TickCircle } from "iconsax-reactjs";

import { AdminUserCredentials, TenantType } from "@/src/api/types/admin-global";
import { useCreateTenant } from "@/src/hooks/admin-global/use-tenants";
import { extractApiConflict } from "@/src/lib/api-conflict";
import {
  ActionButton,
  CredentialsCard,
  DrawerShell,
  SectionCard,
  fieldClasses,
  textareaClasses,
} from "../shared/collateral-ui";

type Props = { onClose: () => void };

const slugify = (raw: string) =>
  raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/**
 * Global Admin onboards a collateral-management institution (tenant) plus
 * its first Tenant Admin. The temporary password comes back exactly once,
 * so the drawer switches to a hand-off view instead of closing.
 */
export const AddInstitutionForm = ({ onClose }: Props) => {
  const createTenant = useCreateTenant();

  const [type, setType] = useState<TenantType>("EXTERNAL");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [contactEmail, setContactEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [address, setAddress] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [credentials, setCredentials] = useState<AdminUserCredentials | null>(
    null,
  );
  const [createdName, setCreatedName] = useState("");
  /** Inline errors from the BE's structured 409 (TENANT_NAME/SLUG_TAKEN). */
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    slug?: string;
  }>({});

  const effectiveSlug = slugTouched ? slug : slugify(name);

  const canSubmit =
    name.trim().length > 1 &&
    firstName.trim().length > 0 &&
    lastName.trim().length > 0 &&
    /\S+@\S+\.\S+/.test(email.trim());

  const submit = () => {
    if (!canSubmit) return;
    setFieldErrors({});
    createTenant.mutate(
      {
        name: name.trim(),
        type,
        slug: effectiveSlug || undefined,
        contactEmail: contactEmail.trim() || undefined,
        phoneNumber: phoneNumber.trim() || undefined,
        address: address.trim() || undefined,
        firstAdmin: {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
        },
      },
      {
        onSuccess: (res) => {
          setCreatedName(res.tenant.name);
          setCredentials(res.credentials);
        },
        onError: (error) => {
          const conflict = extractApiConflict(error);
          if (conflict?.field === "name" || conflict?.field === "slug") {
            setFieldErrors({
              [conflict.field]:
                conflict.message ??
                `That ${conflict.field} is already in use.`,
            });
          }
        },
      },
    );
  };

  /* ── Hand-off view: one-time credentials ── */
  if (credentials) {
    return (
      <DrawerShell
        eyebrow="Institution created"
        title={createdName}
        subtitle="Share these credentials with their administrator now — the password is shown once and cannot be retrieved later."
        icon={<TickCircle size={20} color="#fff" variant="Bold" />}
        onClose={onClose}
        footer={
          <ActionButton variant="primary" onClick={onClose}>
            Done
          </ActionButton>
        }
      >
        <CredentialsCard
          email={credentials.email}
          temporaryPassword={credentials.temporaryPassword}
          copyControl={
            <CopyButton
              value={`Email: ${credentials.email}\nTemporary password: ${credentials.temporaryPassword}`}
            >
              {({ copied, copy }) => (
                <ActionButton variant="subtle" size="sm" onClick={copy}>
                  <Copy size={14} color="#344054" />
                  {copied ? "Copied" : "Copy both"}
                </ActionButton>
              )}
            </CopyButton>
          }
        />
      </DrawerShell>
    );
  }

  /* ── Create form ── */
  return (
    <DrawerShell
      eyebrow="New institution"
      title="Onboard a collateral manager"
      subtitle="Create the institution and its first administrator. They'll then set up their own warehouses, managers and clients."
      icon={<Buildings2 size={20} color="#fff" variant="Bold" />}
      onClose={onClose}
      closeDisabled={createTenant.isPending}
      footer={
        <>
          <ActionButton
            variant="subtle"
            onClick={onClose}
            disabled={createTenant.isPending}
          >
            Cancel
          </ActionButton>
          <ActionButton
            variant="primary"
            onClick={submit}
            disabled={!canSubmit || createTenant.isPending}
          >
            {createTenant.isPending ? "Creating…" : "Create Institution"}
          </ActionButton>
        </>
      }
    >
      <SectionCard
        icon={<Buildings2 size={16} color="currentColor" variant="Bold" />}
        iconColor="#5925DC"
        iconBg="bg-[#F4F3FF]"
        tint="bg-[radial-gradient(120%_120%_at_100%_0%,#F4F3FF_0%,#FFFFFF_55%)]"
        ring="ring-[#E0DDFF]/60"
        title="Institution"
        subtitle="The collateral-management business operating the warehouses."
      >
        {/* Who is this for? Drives whether the org can ever be suspended. */}
        <div className="flex flex-col gap-1.5">
          <span className="text-[12px] font-semibold text-[#344054]">
            Operated by
          </span>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                {
                  value: "EXTERNAL" as TenantType,
                  label: "A customer",
                  hint: "Licenses the platform",
                },
                {
                  value: "INTERNAL" as TenantType,
                  label: "SecureStore",
                  hint: "Our own operation",
                },
              ] as const
            ).map((opt) => {
              const active = type === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setType(opt.value)}
                  className={`flex flex-col items-start gap-0.5 rounded-xl border px-3.5 py-2.5 text-left transition-all cursor-pointer ${
                    active
                      ? "border-[#7a4cff] ring-2 ring-[#7a4cff]/15 bg-white shadow-[0_4px_12px_-6px_rgba(122,76,255,0.35)]"
                      : "border-gray-200 bg-white hover:border-[#E0DDFF]"
                  }`}
                >
                  <span
                    className={`text-sm font-semibold ${active ? "text-[#5925DC]" : "text-[#344054]"}`}
                  >
                    {opt.label}
                  </span>
                  <span className="text-[11px] text-[#98A2B3]">
                    {opt.hint}
                  </span>
                </button>
              );
            })}
          </div>
          <span className="text-[11px] text-[#98A2B3]">
            {type === "INTERNAL"
              ? "Internal operations can't be suspended — the commercial lever doesn't apply to us."
              : "Customer organisations can be suspended if they go delinquent."}
          </span>
        </div>

        <TextInput
          label="Institution name"
          withAsterisk
          placeholder="e.g. Sahel Collateral Managers Ltd"
          value={name}
          error={fieldErrors.name}
          onChange={(e) => {
            setName(e.currentTarget.value);
            if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: undefined }));
          }}
          classNames={fieldClasses}
        />
        <TextInput
          label="Workspace slug"
          description="Used in sign-in links. Derived from the name unless you change it."
          placeholder="sahel-collateral"
          value={effectiveSlug}
          error={fieldErrors.slug}
          onChange={(e) => {
            setSlugTouched(true);
            setSlug(slugify(e.currentTarget.value));
            if (fieldErrors.slug)
              setFieldErrors((p) => ({ ...p, slug: undefined }));
          }}
          classNames={{
            ...fieldClasses,
            input: `${fieldClasses.input} font-mono tracking-wide`,
          }}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <TextInput
            label="Contact email"
            placeholder="ops@institution.com"
            value={contactEmail}
            onChange={(e) => setContactEmail(e.currentTarget.value)}
            classNames={fieldClasses}
          />
          <TextInput
            label="Phone number"
            placeholder="+234…"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.currentTarget.value)}
            classNames={fieldClasses}
          />
        </div>
        <Textarea
          label="Head office address"
          placeholder="Street, city, state"
          minRows={2}
          value={address}
          onChange={(e) => setAddress(e.currentTarget.value)}
          classNames={textareaClasses}
        />
      </SectionCard>

      <SectionCard
        icon={<People size={16} color="currentColor" variant="Bold" />}
        iconColor="#175CD3"
        iconBg="bg-[#EFF8FF]"
        tint="bg-[radial-gradient(120%_120%_at_100%_0%,#EFF8FF_0%,#FFFFFF_55%)]"
        ring="ring-[#B2DDFF]/40"
        title="First administrator"
        subtitle="Their Tenant Admin account is created with the institution."
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <TextInput
            label="First name"
            withAsterisk
            placeholder="e.g. Amina"
            value={firstName}
            onChange={(e) => setFirstName(e.currentTarget.value)}
            classNames={fieldClasses}
          />
          <TextInput
            label="Last name"
            withAsterisk
            placeholder="e.g. Yusuf"
            value={lastName}
            onChange={(e) => setLastName(e.currentTarget.value)}
            classNames={fieldClasses}
          />
        </div>
        <TextInput
          label="Work email"
          withAsterisk
          placeholder="name@institution.com"
          value={email}
          onChange={(e) => setEmail(e.currentTarget.value)}
          classNames={fieldClasses}
        />
      </SectionCard>
    </DrawerShell>
  );
};
