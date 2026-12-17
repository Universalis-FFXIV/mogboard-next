import { t } from '@lingui/macro';
import { Region, Server, getServerRegionNameMap } from '../../../service/servers';
import { DataCenter } from '../../../types/game/DataCenter';
import { World } from '../../../types/game/World';
import useDataCenters from '../../../hooks/useDataCenters';
import ContentLoader from 'react-content-loader';

export const DENSE_WORLD_THRESHOLD = 12;

interface MarketServerSelectorProps {
  region: Region;
  homeDc?: DataCenter;
  dcs: DataCenter[];
  homeWorldName?: string;
  selectedServer: Server;
  setSelectedServer: (server: Server) => void;
}

const regionNameMapping = getServerRegionNameMap({
  europe: t`Europe`,
  japan: t`Japan`,
  america: t`America`,
  oceania: t`Oceania`,
  china: t`中国`,
  korea: t`한국`,
  traditionalChinese: t`繁中服`,
});

function resolveServerRegion(
  selectedServer: Server,
  dcs: readonly DataCenter[]
): Region | undefined {
  if (selectedServer.type === 'region') {
    return selectedServer.region;
  }
  if (selectedServer.type === 'dc') {
    return selectedServer.dc.region;
  }
  return dcs.find((dc) => dc.worlds.some((w) => w.id === selectedServer.world.id))?.region;
}

const getShownWorlds = (
  selectedServer: Server,
  regions: readonly Region[],
  dcs: readonly DataCenter[],
  homeDc: DataCenter | undefined
) => {
  // Filter worlds to only show those from the currently-selected data center, prioritizing the user's home server if provided.
  // For regions in all other cases, show all worlds within the region.
  const selectedRegionRollup = resolveServerRegion(selectedServer, dcs);
  if (!homeDc && (!selectedRegionRollup || !regions.includes(selectedRegionRollup))) {
    return [];
  }

  if (
    homeDc &&
    ((selectedServer.type === 'region' && selectedServer.region !== homeDc.region) ||
      (selectedServer.type === 'dc' && selectedServer.dc.region !== homeDc.region))
  ) {
    return homeDc.worlds;
  }

  if (selectedServer.type === 'region') {
    const filteredDcs = selectedServer.region
      ? dcs.filter((dc) => dc.region === selectedServer.region)
      : [];

    return filteredDcs
      .flatMap((dc) => dc.worlds)
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  const currentDc =
    selectedServer.type === 'dc'
      ? selectedServer.dc
      : selectedServer.type === 'world'
      ? dcs.find((dc) => dc.worlds.some((w) => w.id === selectedServer.world.id))
      : undefined;
  return currentDc?.worlds ?? homeDc?.worlds ?? dcs[0]?.worlds ?? [];
};

function renderWorldButtons(
  worlds: readonly World[],
  selectedServer: Server,
  homeWorldName: string | undefined,
  setSelectedServer: (server: Server) => void
) {
  if (worlds.length === 0) {
    return null;
  }

  return (
    <div
      className={`item_nav_worlds ${
        worlds.length > DENSE_WORLD_THRESHOLD ? 'item_nav_worlds--dense' : ''
      }`}
    >
      {worlds.map((world) => {
        const homeWorld = world.name === homeWorldName;
        const icon = homeWorld ? 'xiv-ItemShard cw-home' : '';
        const className = homeWorld ? 'home-world' : '';
        return (
          <button
            key={world.id}
            type="button"
            className={`${className} ${
              selectedServer.type === 'world' && world.name === selectedServer.world.name
                ? 'open'
                : ''
            }`}
            onClick={() => setSelectedServer({ type: 'world', world })}
          >
            {homeWorld && <i className={icon}></i>}
            {world.name}
          </button>
        );
      })}
    </div>
  );
}

export default function MarketServerSelector({
  region,
  homeDc,
  dcs,
  homeWorldName,
  selectedServer,
  setSelectedServer,
}: MarketServerSelectorProps) {
  const filteredWorlds = getShownWorlds(selectedServer, [region], dcs, homeDc);

  return (
    <div className="item_nav_servers">
      <div className="item_nav_scope">
        <button
          type="button"
          className={`btn-summary ${
            selectedServer.type === 'region' && region === selectedServer.region ? 'open' : ''
          }`}
          onClick={() => setSelectedServer({ type: 'region', region })}
        >
          <i className="xiv-CrossWorld cw-summary"></i> {regionNameMapping.get(region)}
        </button>
        {dcs.map((dc) => (
          <button
            key={dc.name}
            type="button"
            className={`btn-summary ${
              selectedServer.type === 'dc' && dc.name === selectedServer.dc.name ? 'open' : ''
            }`}
            onClick={() => setSelectedServer({ type: 'dc', dc })}
          >
            <i className="xiv-CrossWorld cw-summary"></i> {dc.name}
          </button>
        ))}
      </div>
      {renderWorldButtons(filteredWorlds, selectedServer, homeWorldName, setSelectedServer)}
    </div>
  );
}

MarketServerSelector.Skeleton = function SkeletonServerSelector({
  selectedServer,
  setSelectedServer,
  region,
}: DynamicMarketServerSelectorProps) {
  const worldPlaceholders = Array.from(Array(5).keys());
  return (
    <div className="item_nav_servers">
      <div className="item_nav_scope">
        <button
          type="button"
          className={`btn-summary ${
            selectedServer.type === 'region' && region === selectedServer.region ? 'open' : ''
          }`}
          onClick={() => setSelectedServer({ type: 'region', region })}
        >
          <i className="xiv-CrossWorld cw-summary"></i> {regionNameMapping.get(region)}
        </button>
        {worldPlaceholders.map((i) => {
          const width = (1 / (i + 1)) * 10 + 50;
          return (
            <button key={i} type="button" className="btn-summary">
              <ContentLoader
                uniqueKey={`market-server-selector-skeleton-${region}-${i}`}
                width={width}
                height="10"
                backgroundColor="#afb1b6"
                foregroundColor="#ecebeb"
              >
                <rect rx="5" ry="5" width={width} height="10" />
              </ContentLoader>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export interface DynamicMarketServerSelectorProps extends Omit<MarketServerSelectorProps, 'dcs'> {}

MarketServerSelector.Dynamic = function DynamicMarketServerSelector(
  props: DynamicMarketServerSelectorProps
) {
  const swrResult = useDataCenters(props.region);
  const { data: dcs, error } = swrResult;
  if (error) {
    console.error(error);
  }

  if (!dcs) {
    return <MarketServerSelector.Skeleton {...props} />;
  }

  return <MarketServerSelector {...props} dcs={dcs} />;
};

export interface MultiRegionMarketServerSelectorProps {
  regions: readonly Region[];
  dcs: readonly DataCenter[];
  selectedServer: Server;
  setSelectedServer: (server: Server) => void;
  homeWorldName?: string;
}

MarketServerSelector.MultiRegion = function MultiRegionMarketServerSelector({
  regions,
  dcs,
  selectedServer,
  setSelectedServer,
  homeWorldName,
}: MultiRegionMarketServerSelectorProps) {
  const selectedRegion = resolveServerRegion(selectedServer, dcs);

  // Only show data centers when the selected region belongs to this selector
  const currentSelectedRegion =
    selectedRegion && regions.includes(selectedRegion) ? selectedRegion : undefined;

  const filteredDcs = currentSelectedRegion
    ? dcs.filter((dc) => dc.region === currentSelectedRegion)
    : [];
  const filteredWorlds = getShownWorlds(selectedServer, regions, filteredDcs, undefined);

  return (
    <div className="item_nav_servers">
      <div className="item_nav_scope">
        {regions.map((region) => (
          <button
            key={region}
            type="button"
            className={`btn-summary ${
              selectedServer.type === 'region' && region === selectedServer.region ? 'open' : ''
            }`}
            onClick={() => setSelectedServer({ type: 'region', region })}
          >
            <i className="xiv-CrossWorld cw-summary"></i> {regionNameMapping.get(region)}
          </button>
        ))}
        {filteredDcs.map((dc) => (
          <button
            key={`${dc.region}-${dc.name}`}
            type="button"
            className={`btn-summary ${
              selectedServer.type === 'dc' && dc.name === selectedServer.dc.name ? 'open' : ''
            }`}
            onClick={() => setSelectedServer({ type: 'dc', dc })}
          >
            <i className="xiv-CrossWorld cw-summary"></i> {dc.name}
          </button>
        ))}
      </div>
      {renderWorldButtons(filteredWorlds, selectedServer, homeWorldName, setSelectedServer)}
    </div>
  );
};
