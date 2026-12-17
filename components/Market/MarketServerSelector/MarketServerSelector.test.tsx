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
  {
    name: 'Materia',
    region: 'Oceania',
    worlds: [{ id: 4, name: 'Bismarck' }],
  },
];

describe('MarketServerSelector (data-driven hierarchy)', () => {
  it('only shows data centers for the active region when switching regions', () => {
    const regionSwitchDcs: DataCenter[] = [
      ...dcs,
      {
        name: 'Primal',
        region: 'North-America',
        worlds: [{ id: 5, name: 'Leviathan' }],
      },
    ];
    const setSelectedServer = jest.fn();

    const { rerender } = render(
      <MarketServerSelector
        region="North-America"
        regions={['North-America', 'Japan']}
        homeDc={regionSwitchDcs[0]}
        dcs={regionSwitchDcs.filter((dc) => dc.region === 'North-America')}
        allDcs={regionSwitchDcs}
        selectedServer={{ type: 'region', region: 'North-America' }}
        setSelectedServer={setSelectedServer}
      />
    );

    expect(screen.getByRole('button', { name: /Aether/ })).not.toBeNull();
    expect(screen.getByRole('button', { name: /Primal/ })).not.toBeNull();
    expect(screen.queryByRole('button', { name: /Elemental/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Mana/ })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Japan/ }));
    expect(setSelectedServer).toHaveBeenCalledWith({ type: 'region', region: 'Japan' });

    rerender(
      <MarketServerSelector
        region="North-America"
        regions={['North-America', 'Japan']}
        homeDc={regionSwitchDcs[0]}
        dcs={regionSwitchDcs.filter((dc) => dc.region === 'North-America')}
        allDcs={regionSwitchDcs}
        selectedServer={{ type: 'region', region: 'Japan' }}
        setSelectedServer={setSelectedServer}
      />
    );

    expect(screen.getByRole('button', { name: /Elemental/ })).not.toBeNull();
    expect(screen.getByRole('button', { name: /Mana/ })).not.toBeNull();
    expect(screen.queryByRole('button', { name: /Aether/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Primal/ })).toBeNull();
  });

  it('separates region and DC rows for multi-DC global regions without duplicating the region button', () => {
    const setSelectedServer = jest.fn();

    const { container } = render(
      <MarketServerSelector
        region="Japan"
        regions={['Japan', 'North-America', 'Oceania']}
        homeDc={dcs[1]}
        dcs={dcs.filter((dc) => dc.region === 'Japan')}
        allDcs={dcs}
        selectedServer={{ type: 'dc', dc: dcs[1] }}
        setSelectedServer={setSelectedServer}
      />
    );

    const regionRow = container.querySelector('.item_nav_scope--regions');
    const dcRow = container.querySelector('.item_nav_scope--dcs');
    expect(regionRow).not.toBeNull();
    expect(dcRow).not.toBeNull();

    // Japan appears only once (in the region row), never duplicated in the DC row
    expect(screen.getAllByRole('button', { name: /Japan/ })).toHaveLength(1);
    expect(dcRow?.textContent).toContain('Elemental');
    expect(dcRow?.textContent).toContain('Mana');
  });

  it('omits the DC row and resolves directly to the single DC for Oceania', () => {
    const setSelectedServer = jest.fn();

    const { container, rerender } = render(
      <MarketServerSelector
        region="Japan"
        regions={['Japan', 'Oceania']}
        homeDc={dcs[1]}
        dcs={dcs.filter((dc) => dc.region === 'Japan')}
        allDcs={dcs}
        selectedServer={{ type: 'dc', dc: dcs[1] }}
        setSelectedServer={setSelectedServer}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Oceania/ }));
    expect(setSelectedServer).toHaveBeenCalledWith({ type: 'dc', dc: dcs[3] });

    rerender(
      <MarketServerSelector
        region="Japan"
        regions={['Japan', 'Oceania']}
        homeDc={dcs[1]}
        dcs={dcs.filter((dc) => dc.region === 'Japan')}
        allDcs={dcs}
        selectedServer={{ type: 'dc', dc: dcs[3] }}
        setSelectedServer={setSelectedServer}
      />
    );

    expect(container.querySelector('.item_nav_scope--dcs')).toBeNull();
    expect(screen.queryByRole('button', { name: /Materia/ })).toBeNull();
    expect(screen.getByRole('button', { name: /Bismarck/ })).not.toBeNull();
  });

  it('collapses single-region single-DC (CN 28 worlds) into one summary button with dense grid', () => {
    const cnWorlds = Array.from({ length: 28 }, (_, idx) => ({
      id: 1100 + idx,
      name: idx === 0 ? '红玉海' : `CN-World-${idx + 1}`,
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
        regions={['中国']}
        homeDc={cnDc}
        dcs={[cnDc]}
        allDcs={[cnDc]}
        homeWorldName="红玉海"
        selectedServer={{ type: 'dc', dc: cnDc }}
        setSelectedServer={setSelectedServer}
      />
    );

    // Single summary button showing the DC name only, without redundant region button
    expect(screen.getByRole('button', { name: /陆行鸟/ })).not.toBeNull();
    expect(screen.queryByRole('button', { name: /中国/ })).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(container.querySelector('.item_nav_worlds--dense')).not.toBeNull();
    expect(container.querySelector('.item_nav_toggle_worlds')).toBeNull();
    expect(screen.getByRole('button', { name: '红玉海' })).not.toBeNull();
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
        regions={['Japan', 'North-America']}
        homeDc={jpDcs[0]}
        dcs={jpDcs}
        allDcs={jpDcs}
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
