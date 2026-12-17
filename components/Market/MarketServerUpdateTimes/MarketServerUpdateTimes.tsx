import { t } from '@lingui/macro';
import { Suspense } from 'react';
import ago from 's-ago';
import { Server } from '../../../service/servers';
import LinkButton from '../../LinkButton/LinkButton';
import { DENSE_WORLD_THRESHOLD } from '../MarketServerSelector/MarketServerSelector';

interface MarketServerUpdateTimesProps {
  worlds: { id: number; name: string }[];
  worldUploadTimes: Record<number, number>;
  setSelectedServer: (server: Server) => void;
}

export default function MarketServerUpdateTimes({
  worlds,
  worldUploadTimes,
  setSelectedServer,
}: MarketServerUpdateTimesProps) {
  return (
    <div
      className={`market_update_times ${
        worlds.length > DENSE_WORLD_THRESHOLD ? 'market_update_times--dense' : ''
      }`}
    >
      {worlds.map((world) => (
        <div key={world.id}>
          <h4>
            <LinkButton onClick={() => setSelectedServer({ type: 'world', world })}>
              {world.name}
            </LinkButton>
          </h4>
          <div>
            <Suspense>
              {worldUploadTimes[world.id] ? ago(new Date(worldUploadTimes[world.id])) : t`No data`}
            </Suspense>
          </div>
        </div>
      ))}
    </div>
  );
}
