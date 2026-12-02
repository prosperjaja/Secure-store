"use client";

import { useMutation } from "@tanstack/react-query";

import { wmRoutes } from "../../api";
import { notifyError, notifySuccess } from "../../lib/notifications";

/** Emails a client another link to set their password: an invite if
 *  they've never signed in, else a reset. Answers where it went. */
export const useSendWmClientPasswordLink = () =>
  useMutation({
    mutationFn: async (clientId: string) => {
      const { data } = await wmRoutes.sendClientPasswordLink(clientId);
      return data.responseData.passwordLink;
    },
    onSuccess: (link) =>
      notifySuccess(`We emailed the link to ${link.sentTo}.`, "Link sent"),
    onError: (error) => notifyError(error, "Could not send the link"),
  });
