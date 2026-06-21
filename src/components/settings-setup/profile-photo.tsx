"use client";

import { useState } from "react";
import { Dropzone, FileWithPath, IMAGE_MIME_TYPE } from "@mantine/dropzone";
import { CloseCircle, GalleryAdd, Warning2 } from "iconsax-reactjs";

import { Button } from "../ui/mantine/button";
import { AuthedImage } from "../shared/authed-image";
import {
  useUploadFile,
  validateForKind,
} from "../../hooks/storage/use-upload-file";
import { useUpdateMyProfile } from "../../hooks/users/use-update-my-profile";
import { useAuth } from "../../contexts/auth-context";
import { STORAGE_KIND_LIMITS } from "../../api/types/storage";

/**
 * Settings → Profile photo. Lifecycle:
 *   pick → POST /storage/upload (kind=PROFILE_PHOTO) → URL
 *      → PATCH /users/me { profilePhotoUrl: url }
 *      → success: auth context now holds the new URL; the hero avatar
 *        and any other surface reading `user.profilePhotoUrl` re-render.
 *
 * Clear:
 *   Remove → PATCH /users/me { profilePhotoUrl: "" }
 *      → BE normalises "" → null and the field disappears from the
 *        projection. The same call also mirrors the clear to the
 *        client's `ClientProfile.profilePhotoUrl` row when the user is a
 *        client — so the WM's view stays in sync (per BE contract update).
 *
 * No local-only "dirty" state: every action commits immediately. Avoids
 * the user uploading, navigating away, and losing the change because
 * Save was never pressed.
 */
export const ProfilePhoto = () => {
  const { user, updateUser } = useAuth();
  const upload = useUploadFile();
  const updateProfile = useUpdateMyProfile();
  const limits = STORAGE_KIND_LIMITS.PROFILE_PHOTO;

  const [error, setError] = useState<string | null>(null);
  // Tracks which operation is in flight so we can show a single label
  // when both the upload and the PATCH are part of one user action.
  const [phase, setPhase] = useState<"idle" | "uploading" | "saving" | "clearing">(
    "idle"
  );

  const currentUrl = user?.profilePhotoUrl ?? null;
  const hasPhoto = Boolean(currentUrl);

  const setPhotoEverywhere = (next: string | null) => {
    if (!user) return;
    // Optimistic patch — the next /users/me refetch reconciles. Keeps the
    // hero avatar in sync without waiting for the round-trip.
    updateUser({ ...user, profilePhotoUrl: next });
  };

  const handleDrop = async (files: FileWithPath[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    const validation = validateForKind(file, "PROFILE_PHOTO");
    if (validation) {
      setError(validation);
      return;
    }
    try {
      setPhase("uploading");
      const res = await upload.mutateAsync({ file, kind: "PROFILE_PHOTO" });
      setPhase("saving");
      await updateProfile.mutateAsync({ profilePhotoUrl: res.url });
      setPhotoEverywhere(res.url);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Couldn't save the photo. Try again."
      );
    } finally {
      setPhase("idle");
    }
  };

  const handleReject = () => {
    setError(`Unsupported file. ${limits.hint}.`);
  };

  const handleClear = async () => {
    if (!hasPhoto) return;
    setError(null);
    try {
      setPhase("clearing");
      // Empty string is the BE's clear sentinel. The same call now also
      // mirrors the change to ClientProfile.profilePhotoUrl when the user
      // is a client (BE write-up: $transaction updateMany).
      await updateProfile.mutateAsync({ profilePhotoUrl: "" });
      setPhotoEverywhere(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Couldn't clear the photo."
      );
    } finally {
      setPhase("idle");
    }
  };

  const busy = phase !== "idle";
  const statusLine =
    phase === "uploading"
      ? "Uploading…"
      : phase === "saving"
      ? "Saving…"
      : phase === "clearing"
      ? "Removing…"
      : null;

  return (
    <div className="relative bg-white rounded-2xl border border-gray-100 p-5 flex flex-col gap-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#3850d9] via-[#7a4cff] to-[#3850d9] opacity-60"
      />
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-bold tracking-tight text-[#101828]">
          Change profile photo
        </h2>
        <p className="text-sm text-[#667085]">
          Your profile photo appears on your account and across the site.
          Saves take effect immediately.
        </p>
      </div>

      {hasPhoto ? (
        // ─── Filled state ────────────────────────────────────────────────
        // Show the saved photo + Replace/Remove. The Replace button is a
        // tiny Dropzone wrapper so clicking it (or dropping onto it) opens
        // the file picker — same activation as the empty-state dropzone.
        <div className="relative border-2 border-dashed border-[#D0D5DD] rounded-xl p-8 flex flex-col items-center gap-4 bg-gradient-to-br from-[#FBFAFF] via-white to-[#F4F3FF]/40 overflow-hidden">
          <div className="pointer-events-none absolute -top-12 -right-10 w-40 h-40 rounded-full bg-[#7a4cff]/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-12 -left-10 w-40 h-40 rounded-full bg-[#3850d9]/10 blur-3xl" />
          <AuthedImage
            src={currentUrl}
            alt="Profile photo"
            className="w-32 h-32 rounded-full object-cover border-4 border-white shadow-md"
          />
          <p className="text-sm text-[#667085]">
            {statusLine ?? "Your current photo"}
          </p>
          <div className="relative flex items-center gap-2">
            <Dropzone
              onDrop={handleDrop}
              onReject={handleReject}
              accept={limits.accept}
              maxSize={limits.maxBytes}
              multiple={false}
              loading={phase === "uploading" || phase === "saving"}
              disabled={busy}
              activateOnClick
              className="!p-0 !border-0 !bg-transparent"
            >
              <Button
                variant="primary"
                loading={phase === "uploading" || phase === "saving"}
                disabled={busy}
                classNames={{
                  root: "!bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !rounded-lg cursor-pointer !text-white !shadow-[0_6px_18px_-6px_rgba(74,58,255,0.5)] !border-0 disabled:!opacity-60",
                }}
              >
                Replace photo
              </Button>
            </Dropzone>
            <Button
              variant="outline"
              onClick={handleClear}
              loading={phase === "clearing"}
              disabled={busy}
              leftSection={
                <CloseCircle size={14} color="#B42318" variant="Bold" />
              }
              classNames={{
                root: "!rounded-lg !border-[#FECDCA] !text-[#B42318] hover:!bg-[#FEF3F2] disabled:!opacity-60",
              }}
            >
              Remove
            </Button>
          </div>
        </div>
      ) : (
        // ─── Empty state ─────────────────────────────────────────────────
        // The entire box is a Dropzone — clicking anywhere opens the
        // picker, dragging files in works too. This is what was broken
        // before: a hidden input + label-wrapped Mantine Button didn't
        // trigger the picker because the button intercepted the click
        // before the label could.
        <Dropzone
          onDrop={handleDrop}
          onReject={handleReject}
          accept={IMAGE_MIME_TYPE}
          maxSize={limits.maxBytes}
          multiple={false}
          loading={busy}
          disabled={busy}
          activateOnClick
          className="!relative !border-2 !border-dashed !border-[#D0D5DD] !rounded-xl !p-12 !bg-gradient-to-br !from-[#FBFAFF] !via-white !to-[#F4F3FF]/40 hover:!border-[#C7C0FF] hover:!bg-[#F4F3FF]/60 transition-colors cursor-pointer"
        >
          <div className="pointer-events-none absolute -top-12 -right-10 w-40 h-40 rounded-full bg-[#7a4cff]/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-12 -left-10 w-40 h-40 rounded-full bg-[#3850d9]/10 blur-3xl" />
          <div className="relative flex flex-col items-center justify-center gap-3 text-center">
            <span className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[#F5F3FF] text-[#5925DC]">
              <GalleryAdd size={24} color="currentColor" variant="Bold" />
            </span>
            <div className="flex flex-col gap-0.5">
              <p className="text-sm font-semibold text-[#101828]">
                {statusLine ?? "Drop your image here or click to upload"}
              </p>
              <p className="text-[11px] text-[#667085]">{limits.hint}</p>
            </div>
          </div>
        </Dropzone>
      )}

      {error && (
        <div className="flex items-center gap-1.5 text-xs text-[#B42318]">
          <Warning2 size={12} color="#B42318" variant="Bold" />
          {error}
        </div>
      )}
      {hasPhoto && !busy && !error && (
        <p className="text-[11px] text-[#667085]">
          Replace or remove updates your account immediately — no extra Save
          click needed.
        </p>
      )}
    </div>
  );
};
