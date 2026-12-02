import { Suspense } from "react";
import { AuthWrapper } from "@/src/components/auth/auth-wrapper";
import { ResetPassword } from "@/src/components/auth/reset-password/reset-password";

const ResetPasswordPage = () => {
  return (
    <AuthWrapper
      description="Almost there. Choose a new password."
      form={
        // useSearchParams suspends during static rendering — wrap so the
        // page can still be prerendered without bailing out.
        <Suspense fallback={null}>
          <ResetPassword />
        </Suspense>
      }
    />
  );
};

export default ResetPasswordPage;
