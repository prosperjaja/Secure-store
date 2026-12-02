"use client";

import { QueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";

import { PaymentSettings } from "../../api/types/payment-settings";
import { errorCode } from "../../lib/notifications";
import { NOTIFICATIONS_KEY } from "../notifications/use-notifications";
import {
  PAYMENT_SETTINGS_KEY,
  normalisePaymentSettings,
} from "./use-payment-settings";

/**
 * Every write returns the full settings: seed the cache with them, then
 * refetch to be sure. Account changes notify the organisation's admins,
 * the one making the change included, so the bell is refreshed too.
 */
export const settlePaymentSettings = (
  queryClient: QueryClient,
  settings: PaymentSettings | null | undefined,
  { accountChanged }: { accountChanged: boolean }
) => {
  if (settings) {
    queryClient.setQueryData(
      PAYMENT_SETTINGS_KEY,
      normalisePaymentSettings(settings)
    );
  }
  void queryClient.invalidateQueries({ queryKey: PAYMENT_SETTINGS_KEY });
  if (accountChanged) {
    void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY });
  }
};

/**
 * What to hand `notifyError`. Errors with a `code` keep our copy from
 * error-copy.ts. A 400 without one is a validation failure whose message
 * is developer text, and a 404 without one means the warehouse is gone, so
 * both get our own words.
 */
export const paymentError = (
  error: unknown,
  { notFound }: { notFound?: string } = {}
): unknown => {
  if (!(error instanceof AxiosError) || errorCode(error)) return error;
  const status = error.response?.status;
  if (status === 400) {
    return "Some of the details weren't accepted. Check them and try again.";
  }
  if (status === 404 && notFound) return notFound;
  return error;
};

/** A 404 on a warehouse route: the list is out of date. */
export const isNotFound = (error: unknown) =>
  error instanceof AxiosError && error.response?.status === 404;
