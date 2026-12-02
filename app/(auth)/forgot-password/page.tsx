import { AuthWrapper } from "@/src/components/auth/auth-wrapper";
import { ForgotPassword } from "@/src/components/auth/forgot-password/forgot-password";

const ForgotPasswordPage = () => {
  return (
    <AuthWrapper
      description="Locked out? We'll get you back in."
      form={<ForgotPassword />}
    />
  );
};

export default ForgotPasswordPage;
