"use client";

import { useState } from "react";
import { CopyButton, TextInput, Textarea } from "@mantine/core";
import { Buildings2, Copy, People, TickCircle } from "iconsax-reactjs";

import { SentLink } from "@/src/api/types/auth";
import {
  CreateTenantResponse,
  TenantType,
} from "@/src/api/types/admin-global";
import { useSendPasswordReset } from "@/src/hooks/admin-global/use-admin-users";
import {
  TENANT_INLINE_CONFLICT_FIELDS,
  useCreateTenant,
} from "@/src/hooks/admin-global/use-tenants";
import { extractApiConflict } from "@/src/lib/api-conflict";
import { messageForCode } from "@/src/lib/error-copy";
import {
  CredentialsCard,
  DrawerShell,
  SectionCard,
  fieldClasses,
  textareaClasses,
} from "../shared/collateral-ui";
import { Button } from "../ui/mantine/button";
import { brand, gray } from "../ui/tokens";

type Props = { onClose: () => void };

const slugify = (raw: string) =>
  raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/**
 * Global Admin onboards a collateral-management institution (tenant) plus
 * its first Tenant Admin, who sets their own password from an emailed link.
 * The drawer then switches to a hand-off view: their sign-in email, and
 * whether the link went.
 */
export const AddInstitutionForm = ({ onClose }: Props) => {
  const createTenant = useCreateTenant();
  const sendReset = useSendPasswordReset();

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
  const [created, setCreated] = useState<CreateTenantResponse | null>(null);
  // Where the link to set a password went: the invite, or one sent again.
  const [link, setLink] = useState<SentLink | null>(null);
  // The first admin, for "Send link again".
  const firstAdminId = created?.credentials.userId;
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
          setCreated(res);
          setLink(res.invite);
        },
        onError: (error) => {
          const conflict = extractApiConflict(error);
          if (
            conflict?.field &&
            TENANT_INLINE_CONFLICT_FIELDS.has(conflict.field)
          ) {
            setFieldErrors({
              [conflict.field]:
                messageForCode(conflict.code, { field: conflict.field }) ??
                `That ${conflict.field} is already in use.`,
            });
          }
        },
      },
    );
  };

  /* ── Hand-off view: sign-in email and the link ── */
  if (created) {
    return (
      <DrawerShell
        eyebrow="Institution created"
        title={created.tenant.name}
        subtitle="Their administrator sets their own password from a link we email them, then signs in with the email below."
        icon={<TickCircle size={20} color="#fff" />}
        onClose={onClose}
        footer={
          <Button variant="primary" onClick={onClose}>
            Done
          </Button>
        }
      >
        <CredentialsCard
          email={created.credentials.email}
          link={link}
          onResend={
            firstAdminId
              ? () =>
                  sendReset.mutate(firstAdminId, {
                    onSuccess: (sent) => setLink(sent),
                  })
              : undefined
          }
          resending={sendReset.isPending}
          copyControl={
            <CopyButton value={created.credentials.email}>
              {({ copied, copy }) => (
                <Button
                  variant="default"
                  size="sm"
                  onClick={copy}
                  leftSection={<Copy size={14} color={gray[600]} />}
                >
                  {copied ? "Copied" : "Copy email"}
                </Button>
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
      icon={<Buildings2 size={20} color="#fff" />}
      onClose={onClose}
      closeDisabled={createTenant.isPending}
      footer={
        <>
          <Button
            variant="default"
            onClick={onClose}
            disabled={createTenant.isPending}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={submit}
            disabled={!canSubmit}
            loading={createTenant.isPending}
          >
            Create institution
          </Button>
        </>
      }
    >
      <SectionCard
        icon={<Buildings2 size={16} color={brand[700]} />}
        iconColor={brand[700]}
        iconBg="bg-brand-50"
        tint="bg-white"
        ring="ring-gray-200"
        title="Institution"
        subtitle="The collateral-management business operating the warehouses."
      >
        {/* Who is this for? Drives whether the org can ever be suspended. */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-gray-700">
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
                  aria-pressed={active}
                  className={`flex flex-col items-start gap-0.5 rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                    active
                      ? "border-brand-500 bg-brand-25 ring-2 ring-brand-600/10"
                      : "border-gray-200 bg-white hover:border-gray-300"
                  }`}
                >
                  <span
                    className={`text-sm font-medium ${active ? "text-brand-800" : "text-gray-700"}`}
                  >
                    {opt.label}
                  </span>
                  <span className="text-xs text-gray-500">
                    {opt.hint}
                  </span>
                </button>
              );
            })}
          </div>
          <span className="text-xs text-gray-500">
            {type === "INTERNAL"
              ? "Internal operations can't be suspended. The commercial lever doesn't apply to us."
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
            input: `${fieldClasses.input} font-mono`,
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
        icon={<People size={16} color={brand[700]} />}
        iconColor={brand[700]}
        iconBg="bg-brand-50"
        tint="bg-white"
        ring="ring-gray-200"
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
