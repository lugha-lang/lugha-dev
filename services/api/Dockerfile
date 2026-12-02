# The API's two images, built from services/api:
#
#   target sandbox: what every sandbox container runs. The lughac visitors'
#     code is compiled with, the C compiler it links with, the runner, and a
#     warm, read-only cache.
#   target api: the API server, with the Docker command line it starts
#     sandboxes with.
#
# Two lughacs, each downloaded once from its GitHub release (the Linux x86-64
# archive) and checked against a SHA256 pinned here, so a changed file fails
# the build: LUGHAC_REF is the one visitors' code meets; API_LUGHAC_REF is the one the API and the runner are written
# for and built with. services/api/scripts/pin-lughac moves both to a release. These ARGs are the
# pins: CI builds with them and reads them for the lughac it tests with.
# docker compose builds them (docker compose --profile sandbox build).

ARG UBUNTU=ubuntu:26.04

# ---- what fetching a release needs ---------------------------------------
FROM ${UBUNTU} AS fetch
RUN apt-get update \
 && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends ca-certificates curl \
 && rm -rf /var/lib/apt/lists/*
COPY scripts/fetch-lughac /usr/local/bin/fetch-lughac

# ---- the lughac visitors' code is compiled with, at a pinned release -----
FROM fetch AS lughac
ARG LUGHAC_REF=v0.18.31
ARG LUGHAC_SHA256=d5791b87c145575e1d9e37c6c8355508af98fc4e66f3b6ee5dd40d8bd923a495
RUN sh /usr/local/bin/fetch-lughac "${LUGHAC_REF}" "${LUGHAC_SHA256}"

# ---- the lughac the API and the runner are built with --------------------
FROM fetch AS api-lughac
ARG API_LUGHAC_REF=v0.18.31
ARG API_LUGHAC_SHA256=d5791b87c145575e1d9e37c6c8355508af98fc4e66f3b6ee5dd40d8bd923a495
RUN sh /usr/local/bin/fetch-lughac "${API_LUGHAC_REF}" "${API_LUGHAC_SHA256}"

# ---- the API's own programs, built with the API's lughac -----------------
# lughac needs libLLVM 21, and links with cc against OpenSSL, zlib and zstd.
FROM ${UBUNTU} AS programs
RUN apt-get update \
 && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
      libllvm21 gcc libc6-dev libssl-dev zlib1g-dev libzstd-dev \
 && rm -rf /var/lib/apt/lists/*
COPY --from=api-lughac /usr/local/bin/lughac /usr/local/bin/lughac
WORKDIR /src/api
COPY lugha.toml ./
COPY src ./src
RUN lughac build -O 2 src/runner/main.la -o /usr/local/bin/runner \
 && lughac build -O 2 src/main.la -o /usr/local/bin/api

# ---- target sandbox ------------------------------------------------------
FROM ${UBUNTU} AS sandbox
# libllvm21 for lughac itself; gcc and libc6-dev because lughac compiles and
# links every program with cc; libssl-dev so programs importing std.tls or
# std.http still link (they find no network at run time).
RUN apt-get update \
 && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
      libllvm21 gcc libc6-dev libssl-dev \
 && rm -rf /var/lib/apt/lists/*
COPY --from=lughac /usr/local/bin/lughac /usr/local/bin/lughac
COPY --from=programs /usr/local/bin/runner /usr/local/bin/runner
# lughac's object cache. Warmed now by building a program at both levels and
# running a test, then made read-only: lughac reads hits and skips writing
# when it can't ("A cache that can't be written is simply not used").
ENV LUGHA_CACHE=/opt/lugha-cache TMPDIR=/tmp
COPY sandbox/warm /opt/warm
RUN cd /opt/warm \
 && lughac build -O 0 src/main.la -o /tmp/w0 \
 && lughac build -O 2 src/main.la -o /tmp/w2 \
 && lughac test . \
 && rm -rf /tmp/w0 /tmp/w2 /opt/warm \
 && chmod -R a-w /opt/lugha-cache
# The container runs as user 10001 (docker run --user), which owns nothing
# here; /work and /tmp are tmpfs mounts given at run time.
WORKDIR /work

# ---- target api ----------------------------------------------------------
FROM ${UBUNTU} AS api
# The API links OpenSSL (std.http's TLS), zlib and zstd; timeout is coreutils.
RUN apt-get update \
 && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
      libssl3t64 zlib1g libzstd1 coreutils \
 && rm -rf /var/lib/apt/lists/*
# The Docker command line only (a static binary): the daemon is the host's,
# reached through the socket compose mounts.
COPY --from=docker:27.5.1-cli /usr/local/bin/docker /usr/local/bin/docker
COPY --from=programs /usr/local/bin/api /usr/local/bin/api
# An unprivileged user; compose adds the socket's group (DOCKER_GID).
RUN useradd --system --uid 10010 --no-create-home --shell /usr/sbin/nologin api
USER api
ENV DOCKER_CONFIG=/tmp/docker PORT=8080
EXPOSE 8080
CMD ["/usr/local/bin/api"]
