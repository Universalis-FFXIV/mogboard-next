# tools

This folder contains tools used for development of the website.

## MogboardExporter

The mogboard exporter exports game data from the game files (and from
[the Chinese XIVAPI v2 service][chinese-xivapi] for the Simplified Chinese game
version) for use in the website. The main exporter is used as follows, from the
`MogboardExporter` project directory:

```bash
dotnet run -- -s <sqpack> -o ..\..\..\data\game -l <languages>
```

For example, to export data for the four international version languages, with
the default install directory, use:

```bash
sqpack='C:\Program Files (x86)\SquareEnix'
sqpack="$sqpack\FINAL FANTASY XIV - A Realm Reborn\game\sqpack"
dotnet run -- -s "$sqpack" -o '..\..\..\data\game' -l ja en fr de
```

## MogboardExporter.CafeMaker

The CafeMaker sub-project exports data from the Chinese XIVAPI v2 service
for use in the Simplified Chinese version of the website. It is used as
follows, from its project directory:

```bash
dotnet run -- -o ..\..\..\data\game
```

## MogboardExporter.XIVAPI

The XIVAPI sub-project exports data from XIVAPI as a backup for when the game
data-based exporter fails. It is used as follows, from its project directory:

```bash
dotnet run -- -o ..\..\..\data\game -l ja en fr de
```

## MogboardExporter.XIVAPI.KR

The XIVAPI.KR sub-project exports data from an instance of
[Lalafell.API][lalafell] for use in the Korean version of the website.
Materia IDs and values are fetched from the Chinese XIVAPI v2 service.
It is used as follows, from its project directory:

```bash
dotnet run -- -o ..\..\..\data\game
```

## TcCsvExporter

The TcCsvExporter script exports the Traditional Chinese (`tc`) game data from
the datamined CSVs in [thewakingsands/ffxiv-datamining-tc][tc-datamining], so
the data can be updated without a Traditional Chinese game client. It produces
the same files as the main exporter does with `-l tc`. It needs only Python 3,
and is used as follows, from its directory:

```bash
python3 export.py -o ../../data/game
```

[chinese-xivapi]: https://xivapi-v2.xivcdn.com/
[lalafell]: https://github.com/kokose1234/Lalafell.API
[tc-datamining]: https://github.com/thewakingsands/ffxiv-datamining-tc
