import { fireEvent, render, screen } from '@testing-library/react';
import MarketServerSelector from './MarketServerSelector';
import { DataCenter } from '../../../types/game/DataCenter';

const dcs: DataCenter[] = [
  {
    name: 'Aether',
    region: 'North-America',
    worlds: [{ id: 1, name: 'Cactuar' }],
  },
  {
    name: 'Elemental',
    region: 'Japan',
    worlds: [{ id: 2, name: 'Tonberry' }],
  },
  {
    name: 'Mana',
    region: 'Japan',
    worlds: [{ id: 3, name: 'Chocobo' }],
  },
];

describe('MarketServerSelector.MultiRegion', () => {
  it('uses the supplied data centers when switching to another region', () => {
    const setSelectedServer = jest.fn();

    const { rerender } = render(
      <MarketServerSelector.MultiRegion
        regions={['Japan']}
        dcs={dcs}
        selectedServer={{ type: 'region', region: 'North-America' }}
        setSelectedServer={setSelectedServer}
      />
    );

    // Other selector rows' selectors must not pull their DCs into this row
    expect(screen.queryByRole('button', { name: /Aether/ })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Japan/ }));
    expect(setSelectedServer).toHaveBeenCalledWith({ type: 'region', region: 'Japan' });

    rerender(
      <MarketServerSelector.MultiRegion
        regions={['Japan']}
        dcs={dcs}
        selectedServer={{ type: 'region', region: 'Japan' }}
        setSelectedServer={setSelectedServer}
      />
    );

    expect(screen.getByRole('button', { name: /Elemental/ })).not.toBeNull();
    expect(screen.getByRole('button', { name: /Mana/ })).not.toBeNull();
    expect(screen.queryByRole('button', { name: /Aether/ })).toBeNull();
  });
});

describe('MarketServerSelector', () => {
  it('renders summary buttons in .item_nav_scope and worlds in .item_nav_worlds', () => {
    const setSelectedServer = jest.fn();
    const jpDcs = dcs.filter((dc) => dc.region === 'Japan');

    const { container } = render(
      <MarketServerSelector
        region="Japan"
        homeDc={jpDcs[0]}
        dcs={jpDcs}
        selectedServer={{ type: 'dc', dc: jpDcs[0] }}
        setSelectedServer={setSelectedServer}
      />
    );

    const scopeRow = container.querySelector('.item_nav_scope');
    const worldsRow = container.querySelector('.item_nav_worlds');
    expect(scopeRow).not.toBeNull();
    expect(worldsRow).not.toBeNull();
    expect(scopeRow?.textContent).toContain('Japan');
    expect(scopeRow?.textContent).toContain('Elemental');
    expect(scopeRow?.textContent).toContain('Mana');
    expect(worldsRow?.textContent).toContain('Tonberry');
    expect(container.querySelector('.item_nav_worlds--dense')).toBeNull();
  });

  it('applies .item_nav_worlds--dense when a DC has many worlds (CN 28 worlds)', () => {
    const cnWorlds = Array.from({ length: 28 }, (_, idx) => ({
      id: 1100 + idx,
      name: `CN-World-${idx + 1}`,
    }));
    const cnDc: DataCenter = {
      name: '陆行鸟',
      region: '中国',
      worlds: cnWorlds,
    };
    const setSelectedServer = jest.fn();

    const { container } = render(
      <MarketServerSelector
        region="中国"
        homeDc={cnDc}
        dcs={[cnDc]}
        homeWorldName="CN-World-1"
        selectedServer={{ type: 'dc', dc: cnDc }}
        setSelectedServer={setSelectedServer}
      />
    );

    expect(container.querySelector('.item_nav_worlds--dense')).not.toBeNull();
    expect(screen.getByRole('button', { name: 'CN-World-1' })).not.toBeNull();
    expect(screen.getByRole('button', { name: 'CN-World-28' })).not.toBeNull();
  });
});
