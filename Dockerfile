# gedcheck in one image: the gedcheck binary, the Astro site in web/ with its packages installed,
# and an entrypoint that builds a family's website and serves it. See docs/DOCKER.md.
#
#   docker build -t gedcheck .
#   docker run --rm -p 8080:8080 -v "$PWD/example:/family:ro" gedcheck
#
# Then open http://localhost:8080/.

# Stage 1: the gedcheck binary. rustup reads rust-toolchain.toml and installs that version.
FROM rust:1-bookworm AS rust
WORKDIR /src
COPY rust-toolchain.toml Cargo.toml Cargo.lock clippy.toml ./
COPY .cargo .cargo
COPY src src
COPY spec spec
COPY xtask xtask
RUN cargo build --release --locked -p gedcheck

# Stage 2: Node for the Astro build and the small web server.
FROM node:22-bookworm-slim
ENV NODE_ENV=production \
    ASTRO_TELEMETRY_DISABLED=1 \
    FAMILY=/family \
    PORT=8080
WORKDIR /opt/gedcheck/web
COPY web/package.json web/package-lock.json ./
RUN npm ci --include=dev --no-audit --no-fund
COPY web ./
COPY template /opt/gedcheck/template
COPY docker/entrypoint.ts /opt/gedcheck/docker/entrypoint.ts
COPY --from=rust /src/target/release/gedcheck /usr/local/bin/gedcheck
EXPOSE 8080
ENTRYPOINT ["node", "/opt/gedcheck/docker/entrypoint.ts"]
CMD ["serve"]
