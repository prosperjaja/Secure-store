import { RequestWithdrawalSetup } from "@/src/components/request-withdrawal/request-withdrawal-setup";
import { Page, PageHeader } from "@/src/components/ui/page";

const RequestWithdrawalPage = () => (
  <Page width="narrow">
    <PageHeader
      eyebrow="Withdrawals"
      title="Request a withdrawal"
      description="Take stored commodity out of the warehouse. Storage and handling fees are calculated for you before you pay."
    />
    <RequestWithdrawalSetup />
  </Page>
);

export default RequestWithdrawalPage;
