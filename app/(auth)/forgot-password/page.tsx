import { AuthWrapper } from "@/src/components/auth/auth-wrapper";
import { ForgotPassword } from "@/src/components/auth/forgot-password/forgot-password";

const ForgotPasswordPage = () => {
  return (
    <AuthWrapper
      description={`Locked out?
We'll send a secure link
to get you back in
without skipping a beat.`}
      form={<ForgotPassword />}
    />
  );
};

export default ForgotPasswordPage;
