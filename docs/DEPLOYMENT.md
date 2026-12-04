# Deployment

gedcheck has no server and no deploy of its own. A release is a commit on `main`; each family
repository pins one through its `tools/` submodule and moves to a newer one deliberately:

```sh
git -C tools fetch && git -C tools checkout <commit>   # in the family repository
# build the family's site before and after and diff it (docs/TESTING.md), then commit the bump
```

Each family repository deploys its own site (its `docs/DEPLOYMENT.md`).

## Secrets

None. Geocoding (`gedcheck geocode`) and land lookups (`gedcheck land`) call public services
without keys, one request a second.
