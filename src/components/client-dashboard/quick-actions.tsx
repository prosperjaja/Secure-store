"use client";

import { useRouter } from "next/navigation";
import { ArrowSwapHorizontal, MoneyRecive, Receive } from "iconsax-reactjs";

import { Button } from "../ui/mantine/button";
import { gray } from "../ui/tokens";

/** Header actions on the client home: the three things a depositor starts. */
export const QuickActions = () => {
  const { push } = useRouter();

  return (
    <>
      <Button
        variant="default"
        size="md"
        leftSection={<MoneyRecive size={16} color={gray[600]} />}
        onClick={() => push("/financing")}
      >
        Get financing
      </Button>
      <Button
        variant="default"
        size="md"
        leftSection={<ArrowSwapHorizontal size={16} color={gray[600]} />}
        onClick={() => push("/trade-commodity")}
      >
        Trade commodities
      </Button>
      <Button
        variant="primary"
        size="md"
        leftSection={<Receive size={16} color="#fff" />}
        onClick={() => push("/request-withdrawal")}
      >
        Request withdrawal
      </Button>
    </>
  );
};
