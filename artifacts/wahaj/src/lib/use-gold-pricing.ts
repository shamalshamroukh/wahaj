import { useCallback, useEffect, useState } from "react";
import { getGoldPricing, type GoldPricingSnapshot } from "./gold-pricing";

const LOADING_SNAPSHOT: GoldPricingSnapshot = {
  status: "loading",
  prices: null,
  goldUsdPerOunce: null,
  usdToKwd: null,
  goldUpdatedAt: null,
  exchangeRateUpdatedAt: null,
};

export function useGoldPricing() {
  const [snapshot, setSnapshot] = useState(LOADING_SNAPSHOT);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    let active = true;
    void getGoldPricing().then((result) => {
      if (active) setSnapshot(result);
    });
    return () => {
      active = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const result = await getGoldPricing(true);
      setSnapshot(result);
    } finally {
      setRefreshing(false);
    }
  }, []);

  return { snapshot, refreshing, refresh };
}
