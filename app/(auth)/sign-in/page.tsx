import { GuestGuard } from "@/src/components/providers/route-guard";
import { AuthWrapper } from "@/src/components/auth/auth-wrapper";
import { SignIn } from "@/src/components/auth/sign-in/sign-in";

const SignInPage = () => {
  return (
    <GuestGuard>
      <AuthWrapper
        description="Your receipts, pledges and stock in one place."
        form={<SignIn />}
      />
    </GuestGuard>
  );
};

export default SignInPage;
