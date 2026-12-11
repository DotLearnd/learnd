---
title: Docker and containers
summary: What a container really is, how images and layers work, how to write a small, fast, secure Dockerfile, and how container networking and volumes behave, with the containers-versus-VMs comparison interviewers always ask.
level: intermediate
minutes: 15
---
Containers are how most software is packaged and shipped today, so Docker questions appear in DevOps, backend and even data engineering interviews. After this article you can explain what a container is at the kernel level, compare containers with virtual machines, reason about image layers and the build cache, write a production-quality multi-stage Dockerfile, and debug container networking and storage.

## The problem containers solve

"It works on my machine" happens because an application depends on far more than its code: a language runtime of a particular version, system libraries, environment variables, file paths. A **container image** bundles the application with everything it needs in user space, so it runs the same on a laptop, a CI runner and a production server.

## What a container actually is

A container is **an ordinary Linux process** with restricted views and limits, built from kernel features:

- **Namespaces** give the process its own view of the system: its own process IDs (it sees itself as PID 1), network interfaces and ports, mount points, hostname, users and inter-process communication.
- **Control groups (cgroups)** limit and account for resources: CPU, memory, I/O, number of processes. When a container exceeds its memory limit, the kernel's OOM killer stops it.
- A **layered file system** (usually overlayfs) gives it a root file system assembled from image layers plus a thin writable layer.
- Extra security controls such as dropped Linux capabilities, seccomp syscall filters and AppArmor or SELinux profiles reduce what it can do.

Run `ps aux` on a Docker host and you will see your container's processes in the list like any others. There is no separate kernel.

## Containers versus virtual machines

| | Containers | Virtual machines |
|---|---|---|
| Isolation unit | Process with namespaces and cgroups | Full guest OS on a hypervisor |
| Kernel | Shared with the host | Each VM has its own |
| Start-up | Milliseconds to seconds | Tens of seconds to minutes |
| Size | Megabytes | Gigabytes |
| Density | Many per host | Fewer per host |
| Isolation strength | Weaker: a kernel exploit can affect the host | Stronger hardware-level boundary |
| Running another OS | Linux containers need a Linux kernel | Any OS the hypervisor supports |

They are complementary: in the cloud your containers usually run inside VMs. For untrusted multi-tenant code, platforms add stronger sandboxes such as gVisor or lightweight micro-VMs (Firecracker, Kata Containers).

> **Tip:** On macOS and Windows, Docker Desktop runs a small Linux VM behind the scenes, because Linux containers need a Linux kernel.

## Images and layers

An **image** is a read-only template made of stacked **layers**. Each instruction in a Dockerfile that changes the file system (`RUN`, `COPY`, `ADD`) creates a new layer containing only the differences. When you start a container, Docker adds a thin **writable layer** on top. Changing a file from a lower layer copies it up into the writable layer first (**copy-on-write**). When the container is removed, the writable layer is gone, which is why data that must survive belongs in volumes.

Layers are shared and content-addressed: ten images based on `python:3.12-slim` store that base once, and pulling an image only downloads layers you do not already have.

**Tags** like `myapp:1.4` or `latest` are movable names. A **digest** (`myapp@sha256:…`) identifies exact content and never changes. `latest` is just the default tag name, not "the newest version", so do not deploy it.

### The build cache

Docker caches each layer. On rebuild it reuses cached layers until it reaches the first instruction whose inputs changed; that layer and **every layer after it** are rebuilt. So order instructions from least to most frequently changing: base image, system packages, dependency manifest and install, then your source code last.

## Writing a good Dockerfile

Here is a common first attempt:

```dockerfile
FROM python:latest
COPY . /app
RUN pip install -r /app/requirements.txt
CMD python /app/main.py
```

Problems: `latest` gives unpredictable builds; copying all the code before installing dependencies means any code change reinstalls every package; the full Python image is around a gigabyte; it runs as root; and the shell form of `CMD` makes `/bin/sh` PID 1, which does not pass SIGTERM to Python, so shutdowns are not graceful.

A better version for a FastAPI service, using a **multi-stage build**:

```dockerfile
FROM python:3.12-slim AS builder
WORKDIR /app
RUN python -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

FROM python:3.12-slim
WORKDIR /app
RUN useradd --create-home --uid 10001 appuser
COPY --from=builder /opt/venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH" PYTHONUNBUFFERED=1
COPY --chown=appuser:appuser . .
USER appuser
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=3s CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8000/health')"
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

What each choice buys you:

1. **Pinned, slim base image.** `python:3.12-slim` is far smaller than the full image and gives repeatable builds. For even smaller images, distroless bases contain no shell or package manager at all. Many teams pin by digest for full reproducibility.
2. **Multi-stage build.** The first stage installs dependencies, possibly with compilers and build tools; the final stage copies only the finished virtual environment. Build tools never ship to production, shrinking the image and its attack surface. For compiled languages like Go or Java, the final stage can contain only the binary or JAR.
3. **Dependencies before code.** `requirements.txt` is copied and installed before the source, so editing code reuses the cached dependency layer and rebuilds take seconds.
4. **`--no-cache-dir`** keeps pip's download cache out of the layer.
5. **Non-root user.** If the app is compromised, the attacker is not root inside the container.
6. **Exec-form `CMD`** (the JSON array) runs uvicorn directly as PID 1, so it receives SIGTERM from `docker stop` or Kubernetes.
7. **`HEALTHCHECK`** lets Docker mark the container unhealthy. (Kubernetes ignores it and uses its own probes.)

Also add a **`.dockerignore`** file listing `.git`, `node_modules`, `__pycache__`, `.env`, test data and build output. It keeps the build context small and stops secrets from being copied into the image.

> **Common mistake:** Putting a secret in the image, for example `ENV API_KEY=...` or copying a `.env` file. Anyone who can pull the image can read every layer, and deleting a file in a later layer does not remove it from the earlier one. Pass secrets at runtime (environment variables from a secret store, mounted files), and use BuildKit's secret mounts for secrets needed only during the build.

## Running containers

```bash
docker build -t shop-api:1.4.0 .
docker run -d --name api -p 8080:8000 --memory 512m --cpus 1 shop-api:1.4.0
docker ps                          # running containers
docker logs -f api                 # stdout and stderr of the main process
docker exec -it api sh             # shell inside the running container (if it has one)
docker inspect api                 # full configuration: IP, mounts, env, restart policy
docker stats                       # live CPU and memory per container
docker stop api                    # SIGTERM, then SIGKILL after 10 seconds by default
docker image ls; docker system df  # what is using disk
```

Containers should log to **stdout and stderr**; the runtime collects those logs, and in production a log agent ships them to a central system.

What happens under the hood when you run a container:

```seq
title: What docker run does
actors: Docker CLI, Docker daemon, Registry, containerd, runc
Docker CLI -> Docker daemon: run shop-api:1.4.0
Docker daemon -> Registry: pull missing layers
Registry --> Docker daemon: layers by digest
Docker daemon -> containerd: create and start container
containerd -> runc: set up namespaces, cgroups, root fs
runc -> runc: start the app as PID 1 in its namespaces
note: runc exits after starting the process; a small shim stays as its parent to report status.
containerd --> Docker daemon: running
Docker daemon --> Docker CLI: container ID
```

containerd and runc are also what Kubernetes uses on most clusters (through the container runtime interface), which is why "Kubernetes removed Docker support" in 2022 did not break Docker-built images: images follow the open OCI standard.

## Networking

Docker's main network drivers:

- **bridge** (default): containers get private IPs on a virtual bridge on the host. To reach a container from outside, **publish** a port: `-p 8080:8000` maps host port 8080 to container port 8000. `EXPOSE` in a Dockerfile is documentation only; it publishes nothing.
- **User-defined bridge**: create one with `docker network create`. Containers on it can reach each other **by container name** through Docker's built-in DNS. The default bridge does not offer name resolution, so always use a user-defined network for multi-container apps.
- **host**: the container shares the host's network stack directly. No port mapping, slightly faster, no isolation, and port clashes are your problem.
- **none**: no network at all.

Inside a container, `localhost` means the container itself. A classic bug is an app connecting to `localhost:5432` expecting the database in another container; it must use the other container's name (such as `db:5432`) instead. The other classic bug is a server listening on `127.0.0.1` inside the container, which makes it unreachable through the published port; it must listen on `0.0.0.0`.

## Volumes and persistence

The writable layer disappears with the container, so persistent data needs storage outside it:

- **Named volumes** (`-v pgdata:/var/lib/postgresql/data`) are managed by Docker, survive container removal and are the right choice for databases.
- **Bind mounts** (`-v $(pwd)/src:/app/src`) map a host directory into the container. Great for live code reloading in development; in production they tie the container to one host's directory layout.
- **tmpfs mounts** live in memory, for scratch data or secrets that must never touch disk.

Docker Compose ties services, networks and volumes together for local development:

```yaml
services:
  api:
    build: .
    ports: ["8080:8000"]
    environment:
      DATABASE_URL: postgres://app:secret@db:5432/shop   # "db" resolves by service name
    depends_on:
      db:
        condition: service_healthy
  db:
    image: postgres:16
    environment:
      POSTGRES_USER: app
      POSTGRES_PASSWORD: secret                           # local development only
      POSTGRES_DB: shop
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD", "pg_isready", "-U", "app"]
      interval: 5s
volumes:
  pgdata:
```

Compose puts both services on one user-defined network automatically, which is why `db` works as a hostname. `docker compose up -d` starts everything; `docker compose down` stops it but keeps the named volume unless you add `-v`.

## Interview questions

**Q:** What is the difference between a container and a virtual machine?

A VM runs a full guest operating system with its own kernel on a hypervisor. A container is an isolated process sharing the host kernel, isolated by namespaces and limited by cgroups. Containers are lighter and start in seconds; VMs give stronger isolation and can run different operating systems.

**Q:** What are namespaces and cgroups?

Namespaces control what a process can see: its own PIDs, network stack, mounts, hostname and users. Cgroups control what it can use: CPU, memory, I/O and process count limits. Together they are the core of Linux containers.

**Q:** How do image layers and the build cache work?

Each file-system-changing Dockerfile instruction creates a read-only layer of differences, and layers are cached by their inputs. When an instruction's inputs change, that layer and all later ones rebuild, so you put rarely changing steps like dependency installation before frequently changing source code.

**Q:** What is a multi-stage build and why use it?

A Dockerfile with several `FROM` stages where later stages copy only selected outputs from earlier ones. It keeps compilers, build tools and intermediate files out of the final image, making it smaller, faster to pull and less exposed to vulnerabilities.

**Q:** What is the difference between CMD and ENTRYPOINT?

ENTRYPOINT sets the executable that always runs; CMD supplies default arguments (or the default command if there is no ENTRYPOINT), and anything after the image name in `docker run` replaces CMD. Use the exec (JSON array) form for both so the process runs as PID 1 and receives signals.

**Q:** Two containers can't talk to each other. What do you check?

Whether they are on the same user-defined network, whether the client uses the other container's name rather than localhost, whether the server listens on 0.0.0.0 rather than 127.0.0.1, and the correct container port (not the published host port). `docker network inspect` and `docker exec` with curl or nc help confirm.

**Q:** How do you persist data from a container?

Use a named volume for data the application owns, such as a database's data directory, or a bind mount when you need a specific host path. Anything written only to the container's writable layer is lost when the container is removed.

**Q:** How do you make an image smaller and more secure?

Use a slim or distroless pinned base, multi-stage builds, a `.dockerignore`, combine and clean up package installs, run as a non-root user, keep secrets out of layers, and scan the image for vulnerabilities in CI.

## Further reading

- [Docker docs: Get started](https://docs.docker.com/get-started/)
- [Docker docs: Building best practices](https://docs.docker.com/build/building/best-practices/)
- [Docker docs: Volumes](https://docs.docker.com/engine/storage/volumes/)
- [Docker docs: Networking overview](https://docs.docker.com/engine/network/)
