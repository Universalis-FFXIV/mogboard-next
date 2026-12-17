import { getServerMarket } from '../service/universalis';
import { MarketV2 } from '../types/universalis/MarketV2';
import useSWR from 'swr';

const marketSwrOptions = {
  keepPreviousData: true,
};

export function useRegionMarket(region: string, itemId: number) {
  return useSWR(
    `$market-${region}-${itemId}`,
    () => getServerMarket(region, itemId),
    marketSwrOptions
  );
}

export function useDataCenterMarkets(dcNames: string[], itemId: number) {
  return useSWR(
    `$markets-${dcNames.join('-')}-${itemId}`,
    () =>
      Promise.all(dcNames.map((dcName) => getServerMarket(dcName, itemId))).then(
        (markets) =>
          Object.fromEntries(markets.map((m) => [m.dcName!, m])) as Record<string, MarketV2>
      ),
    marketSwrOptions
  );
}

export function useDataCenterMarket(dcName: string, itemId: number) {
  return useSWR(
    `$market-${dcName}-${itemId}`,
    () => getServerMarket(dcName, itemId),
    marketSwrOptions
  );
}

export function useWorldMarket(world: string | number, itemId: number) {
  return useSWR(
    `$market-${world}-${itemId}`,
    () => getServerMarket(world, itemId),
    marketSwrOptions
  );
}
