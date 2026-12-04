# Running gedcheck with Docker

With Docker you need nothing else installed: no Rust, no Node. The image holds the gedcheck
binary and the website builder, and it builds and serves a family's website in one command.

## Try it on the example family

```sh
git clone https://github.com/thekeenant/gedcheck
cd gedcheck
docker build -t gedcheck .
docker run --rm -p 8080:8080 -v "$PWD/example:/family:ro" gedcheck
```

Open <http://localhost:8080/>. The first `docker build` takes several minutes (it compiles
gedcheck); later builds reuse the cache. Stop the server with Ctrl+C.

## Your own family repository

A family repository is a folder with `family.toml`, `data/tree.ged`, `records/`, `research/`
and `site/` (see FORMAT.md). Mount it at `/family`:

```sh
docker run --rm -p 8080:8080 -v /path/to/family:/family:ro gedcheck
```

A family repository that has gedcheck as its `tools/` submodule can carry a
`docker-compose.yml`, so that `docker compose up --build` is the only command, and
`docker compose run --rm build` writes the finished site to `./dist`; see
`example/docker-compose.yml`. Give each family's image its own name there, so one family's
build does not replace another's.

Files the container writes into a mounted folder are handed to that folder's owner, so `./dist`
does not end up owned by root.

## Commands

The image's command picks what it does. All of them read the family at `/family`.

| Command | What it does |
|---|---|
| `serve` (default) | Builds the site into the container and serves it on port 8080 |
| `build [out]` | Builds the site into `out` (default `/family/dist`); mount the family read-write |
| `validate` | Checks the tree only |
| `gedcheck ...` | Runs any gedcheck command in the family folder |

Examples:

```sh
# The finished site in ./dist, ready to copy to any web host
docker run --rm -v "$PWD:/family" gedcheck build

# Check the tree after editing it
docker run --rm -v "$PWD:/family:ro" gedcheck validate

# Any other gedcheck command
docker run --rm -v "$PWD:/family:ro" gedcheck gedcheck --help
```

Settings, passed with `-e NAME=value`:

| Name | Default | Meaning |
|---|---|---|
| `YEAR` | this year | The year the privacy rules count from (who may still be living) |
| `PORT` | 8080 | The port `serve` listens on inside the container |

The build stops at the first step that fails, and `check-site` refuses a site that would show a
living person, so a failed build prints the reason above the error.
