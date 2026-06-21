import { AuthWrapper } from "@/src/components/auth/auth-wrapper";
import { WarehouseSignIn } from "@/src/components/auth/warehouse-sign-in/warehouse-sign-in";

const WarehouseSignInPage = () => {
  return (
    <AuthWrapper
      description="Sign in at the warehouse desk
with the credential your
tenant admin issued. We'll
attribute the session to you."
      form={<WarehouseSignIn />}
    />
  );
};

export default WarehouseSignInPage;
