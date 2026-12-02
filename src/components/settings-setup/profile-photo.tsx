"use client";

import { useState } from "react";
import { Dropzone, FileWithPath, IMAGE_MIME_TYPE } from "@mantine/dropzone";
import { CloseCircle, GalleryAdd, Warning2 } from "iconsax-reactjs";

import { Button } from "../ui/mantine/button";
import { AuthedImage } from "../shared/authed-image";
import { Card } from "../ui/page";
import {
  useUploadFile,
  validateForKind,
} from "../../hooks/storage/use-upload-file";
import { useUpdateMyProfile } from "../../hooks/users/use-update-my-profile";
import { useAuth } from "../../contexts/auth-context";
import { STORAGE_KIND_LIMITS } from "../../api/types/storage";
import { resolveErrorMessage } from "../../lib/notifications";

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
      setError(resolveErrorMessage(err) || "Couldn't save the photo. Try again.");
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
      setError(resolveErrorMessage(err) || "Couldn't clear the photo.");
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
    <Card
      title="Profile photo"
      description="Your photo appears on your account and across the site. Changes save immediately."
      bodyClassName="flex flex-col gap-4"
    >
      {hasPhoto ? (
        // ─── Filled state ────────────────────────────────────────────────
        // Show the saved photo + Replace/Remove. The Replace button is a
        // tiny Dropzone wrapper so clicking it (or dropping onto it) opens
        // the file picker — same activation as the empty-state dropzone.
        <div className="flex flex-col items-center gap-4 rounded-lg border border-gray-200 bg-gray-50 p-6 sm:flex-row sm:items-center sm:gap-5">
          <AuthedImage
            src={currentUrl}
            alt="Profile photo"
            className="h-24 w-24 flex-shrink-0 rounded-full border border-gray-200 bg-white object-cover"
          />
          <div className="flex flex-col items-center gap-3 sm:items-start">
            <p className="text-sm text-gray-500">
              {statusLine ?? "Your current photo"}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Dropzone
                onDrop={handleDrop}
                onReject={handleReject}
                accept={limits.accept}
                maxSize={limits.maxBytes}
                multiple={false}
                loading={phase === "uploading" || phase === "saving"}
                disabled={busy}
                activateOnClick
                className="!border-0 !bg-transparent !p-0"
              >
                <Button
                  variant="default"
                  loading={phase === "uploading" || phase === "saving"}
                  disabled={busy}
                  leftSection={<GalleryAdd size={16} color="currentColor" />}
                >
                  Replace photo
                </Button>
              </Dropzone>
              <Button
                variant="subtle"
                onClick={handleClear}
                loading={phase === "clearing"}
                disabled={busy}
                className={busy ? undefined : "!text-danger-700"}
                leftSection={<CloseCircle size={16} color="currentColor" />}
              >
                Remove
              </Button>
            </div>
          </div>
        </div>
      ) : (
        // ─── Empty state ─────────────────────────────────────────────────
        // The entire box is a Dropzone — clicking anywhere opens the
        // picker, dragging files in works too.
        <Dropzone
          onDrop={handleDrop}
          onReject={handleReject}
          accept={IMAGE_MIME_TYPE}
          maxSize={limits.maxBytes}
          multiple={false}
          loading={busy}
          disabled={busy}
          activateOnClick
          className="!cursor-pointer !rounded-lg !border !border-dashed !border-gray-300 !bg-gray-50 !p-10 transition-colors hover:!border-brand-400 hover:!bg-brand-25"
        >
          <div className="flex flex-col items-center justify-center gap-3 text-center">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-gray-500 shadow-xs ring-1 ring-gray-200">
              <GalleryAdd size={20} color="currentColor" />
            </span>
            <div className="flex flex-col gap-0.5">
              <p className="text-sm font-medium text-gray-900">
                {statusLine ?? (
                  <>
                    <span className="text-brand-700">Click to upload</span> or
                    drag and drop
                  </>
                )}
              </p>
              <p className="text-xs text-gray-500">{limits.hint}</p>
            </div>
          </div>
        </Dropzone>
      )}

      {error && (
        <div className="flex items-center gap-1.5 text-[13px] text-danger-600">
          <Warning2 size={14} color="currentColor" variant="Bold" />
          {error}
        </div>
      )}
    </Card>
  );
};
