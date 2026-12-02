import { TradeCommoditySetup } from "@/src/components/trade-commodity/trade-commodity-setup";
import { Page, PageHeader } from "@/src/components/ui/page";

const TradeCommodityPage = () => (
  <Page>
    <PageHeader
      eyebrow="Exchange"
      title="Trade your commodity"
      description="List a receipt for sale at your price. It's held while it's listed, until it sells, you delist it, or the listing ends after 14 days."
    />
    <TradeCommoditySetup />
  </Page>
);

export default TradeCommodityPage;
