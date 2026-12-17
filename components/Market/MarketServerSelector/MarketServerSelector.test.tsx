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

  it('applies .item_nav_worlds--dense and sorts worlds alphabetically when a multi-DC region exceeds 12 worlds', () => {
    const jpDcs: DataCenter[] = [
      {
        name: 'Elemental',
        region: 'Japan',
        worlds: [
          { id: 101, name: 'Zeromus' },
          { id: 102, name: 'Aegis' },
          { id: 103, name: 'Tonberry' },
          { id: 104, name: 'Atomos' },
          { id: 105, name: 'Kujata' },
          { id: 106, name: 'Carbuncle' },
          { id: 107, name: 'Garuda' },
        ],
      },
      {
        name: 'Mana',
        region: 'Japan',
        worlds: [
          { id: 201, name: 'Titan' },
          { id: 202, name: 'Asura' },
          { id: 203, name: 'Chocobo' },
          { id: 204, name: 'Anima' },
          { id: 205, name: 'Hades' },
          { id: 206, name: 'Ixion' },
          { id: 207, name: 'Masamune' },
        ],
      },
    ];
    const expectedOrder = jpDcs
      .flatMap((dc) => dc.worlds.map((w) => w.name))
      .sort((a, b) => a.localeCompare(b));
    const setSelectedServer = jest.fn();

    const { container } = render(
      <MarketServerSelector
        region="Japan"
        homeDc={jpDcs[0]}
        dcs={jpDcs}
        selectedServer={{ type: 'region', region: 'Japan' }}
        setSelectedServer={setSelectedServer}
      />
    );

    const denseWorlds = container.querySelector('.item_nav_worlds--dense');
    expect(denseWorlds).not.toBeNull();
    const renderedNames = Array.from(denseWorlds!.querySelectorAll('button')).map((b) =>
      b.textContent?.trim()
    );
    expect(renderedNames).toEqual(expectedOrder);
  });
});
