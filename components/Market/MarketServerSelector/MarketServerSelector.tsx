import { t } from '@lingui/macro';
import { Region, Server, getServerRegionNameMap } from '../../../service/servers';
import { DataCenter } from '../../../types/game/DataCenter';
import { World } from '../../../types/game/World';
import useDataCenters from '../../../hooks/useDataCenters';
import ContentLoader from 'react-content-loader';

export const DENSE_WORLD_THRESHOLD = 12;

interface MarketServerSelectorProps {
  region: Region;
  regions?: readonly Region[];
  homeDc?: DataCenter;
  dcs: DataCenter[];
  allDcs?: readonly DataCenter[];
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

function resolveServerDc(
  selectedServer: Server,
  dcs: readonly DataCenter[]
): DataCenter | undefined {
  if (selectedServer.type === 'dc') {
    return selectedServer.dc;
  }
  if (selectedServer.type === 'world') {
    return dcs.find((dc) => dc.worlds.some((w) => w.id === selectedServer.world.id));
  }
  return undefined;
}

export function normalizeSingleDcServer(server: Server, dcs: readonly DataCenter[]): Server {
  if (server.type === 'region') {
    const regionDcs = dcs.filter((dc) => dc.region === server.region);
    if (regionDcs.length === 1) {
      return { type: 'dc', dc: regionDcs[0] };
    }
  }
  return server;
}

const getShownWorlds = (
  selectedServer: Server,
  regions: readonly Region[],
  dcs: readonly DataCenter[],
  homeDc: DataCenter | undefined
) => {
  const selectedRegionRollup = resolveServerRegion(selectedServer, dcs);
  if (!homeDc && (!selectedRegionRollup || !regions.includes(selectedRegionRollup))) {
    return [];
  }

  if (
    homeDc &&
    !regions.includes(selectedRegionRollup ?? homeDc.region) &&
    ((selectedServer.type === 'region' && selectedServer.region !== homeDc.region) ||
      (selectedServer.type === 'dc' && selectedServer.dc.region !== homeDc.region))
  ) {
    return homeDc.worlds;
  }

  if (selectedServer.type === 'region') {
    const filteredDcs = selectedServer.region
      ? dcs.filter((dc) => dc.region === selectedServer.region)
      : [];

    return filteredDcs.flatMap((dc) => dc.worlds).sort((a, b) => a.name.localeCompare(b.name));
  }

  const currentDc = resolveServerDc(selectedServer, dcs);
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
  regions,
  homeDc,
  dcs,
  allDcs,
  homeWorldName,
  selectedServer,
  setSelectedServer,
}: MarketServerSelectorProps) {
  const availableRegions: readonly Region[] = regions && regions.length > 0 ? regions : [region];
  const scopeDcs: readonly DataCenter[] = allDcs && allDcs.length > 0 ? allDcs : dcs;

  const selectedRegion = resolveServerRegion(selectedServer, scopeDcs);
  const activeRegion: Region =
    selectedRegion && availableRegions.includes(selectedRegion) ? selectedRegion : region;

  const regionDcs = scopeDcs.filter((dc) => dc.region === activeRegion);
  const selectedDc = resolveServerDc(selectedServer, scopeDcs);
  const activeDc =
    selectedDc && selectedDc.region === activeRegion
      ? selectedDc
      : homeDc && homeDc.region === activeRegion
      ? homeDc
      : regionDcs[0];

  const hasMultipleRegions = availableRegions.length > 1;
  const hasMultipleDcs = regionDcs.length > 1;
  const singleDc = regionDcs.length === 1 ? regionDcs[0] : undefined;

  const shownWorlds = getShownWorlds(
    selectedServer,
    availableRegions,
    regionDcs,
    homeDc && homeDc.region === activeRegion ? homeDc : undefined
  );

  const handleSelectRegion = (r: Region) => {
    setSelectedServer(normalizeSingleDcServer({ type: 'region', region: r }, scopeDcs));
  };

  const renderRegionRow = () => (
    <div className="item_nav_scope item_nav_scope--regions">
      {availableRegions.map((r) => {
        const rDcs = scopeDcs.filter((dc) => dc.region === r);
        const isSingleDcRegion = rDcs.length === 1;
        const isExactRegionSelected =
          selectedServer.type === 'region' && selectedServer.region === r;
        const isSingleDcSelected =
          isSingleDcRegion &&
          ((selectedServer.type === 'dc' && selectedServer.dc.name === rDcs[0].name) ||
            isExactRegionSelected);
        const isOpen = isSingleDcRegion ? isSingleDcSelected : isExactRegionSelected;
        const isScopeActive = !isOpen && r === activeRegion;

        return (
          <button
            key={r}
            type="button"
            className={`btn-summary ${isOpen ? 'open' : ''} ${isScopeActive ? 'active-scope' : ''}`}
            onClick={() => handleSelectRegion(r)}
          >
            <i className="xiv-CrossWorld cw-summary"></i> {regionNameMapping.get(r)}
          </button>
        );
      })}
    </div>
  );

  const renderSingleRegionSummaryRow = () => (
    <div className="item_nav_scope">
      {singleDc ? (
        <button
          type="button"
          className={`btn-summary ${
            (selectedServer.type === 'dc' && selectedServer.dc.name === singleDc.name) ||
            (selectedServer.type === 'region' && selectedServer.region === activeRegion)
              ? 'open'
              : 'active-scope'
          }`}
          onClick={() => setSelectedServer({ type: 'dc', dc: singleDc })}
        >
          <i className="xiv-CrossWorld cw-summary"></i> {singleDc.name}
        </button>
      ) : (
        <>
          <button
            type="button"
            className={`btn-summary ${
              selectedServer.type === 'region' && selectedServer.region === activeRegion
                ? 'open'
                : ''
            }`}
            onClick={() => setSelectedServer({ type: 'region', region: activeRegion })}
          >
            <i className="xiv-CrossWorld cw-summary"></i> {regionNameMapping.get(activeRegion)}
          </button>
          {regionDcs.map((dc) => (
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
        </>
      )}
    </div>
  );

  return (
    <div className="item_nav_servers">
      {hasMultipleRegions ? (
        <>
          {renderRegionRow()}
          {hasMultipleDcs && (
            <div className="item_nav_scope item_nav_scope--dcs">
              {regionDcs.map((dc) => {
                const isExactSelected =
                  selectedServer.type === 'dc' && dc.name === selectedServer.dc.name;
                const isScopeActive = selectedServer.type === 'world' && activeDc?.name === dc.name;
                return (
                  <button
                    key={`${dc.region}-${dc.name}`}
                    type="button"
                    className={`btn-summary ${isExactSelected ? 'open' : ''} ${
                      isScopeActive ? 'active-scope' : ''
                    }`}
                    onClick={() => setSelectedServer({ type: 'dc', dc })}
                  >
                    <i className="xiv-CrossWorld cw-summary"></i> {dc.name}
                  </button>
                );
              })}
            </div>
          )}
        </>
      ) : (
        renderSingleRegionSummaryRow()
      )}
      {renderWorldButtons(shownWorlds, selectedServer, homeWorldName, setSelectedServer)}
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
