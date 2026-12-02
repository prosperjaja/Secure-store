import { GuestGuard } from "@/src/components/providers/route-guard";
import { AuthWrapper } from "@/src/components/auth/auth-wrapper";
import { WarehouseSignIn } from "@/src/components/auth/warehouse-sign-in/warehouse-sign-in";

const WarehouseSignInPage = () => {
  return (
    <GuestGuard>
      <AuthWrapper
        description="The warehouse desk, with every action attributed to you."
        form={<WarehouseSignIn />}
      />
    </GuestGuard>
  );
};

export default WarehouseSignInPage;
