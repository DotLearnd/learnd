---
title: Kubernetes for interviews
summary: The control plane and nodes, pods, deployments, services, ingress, ConfigMaps and Secrets, probes, resource limits and autoscaling, with real manifests, the path of a request into the cluster, and how to debug common failures.
level: intermediate
minutes: 18
---
Kubernetes is the default way to run containers at scale, and interviewers probe it from two directions: concepts ("what is the difference between a Deployment and a StatefulSet?") and practice ("your pod is in CrashLoopBackOff, what do you do?"). After this article you can describe the architecture, write and explain Deployment, Service, Ingress and autoscaler manifests, trace a request from the internet to a pod, and debug the failures you will meet in real clusters.

## The core idea: desired state

You never tell Kubernetes "start three containers". You declare "there should be three replicas of this pod" and submit that object to the API. Controllers then run **reconciliation loops**: observe the actual state, compare with the desired state, act to close the gap, repeat. If a node dies and takes a replica with it, the controller notices there are two and creates a third elsewhere. This declarative, self-healing model is the most important thing to convey in an interview.

## Architecture

**Control plane** (managed for you on EKS, GKE and AKS):

- **kube-apiserver**: the front door. Every component and every `kubectl` command talks to it over REST. It authenticates, authorises and validates requests.
- **etcd**: a consistent, distributed key-value store holding all cluster state. Back it up; lose etcd and you lose the cluster's memory.
- **kube-scheduler**: picks a node for each new pod based on resource requests, affinity rules, taints and tolerations.
- **kube-controller-manager**: runs the built-in controllers (Deployments, ReplicaSets, Jobs, nodes and more).
- **cloud-controller-manager**: talks to the cloud provider, for example to create load balancers.

**Worker nodes**:

- **kubelet**: the agent on each node. It receives pod specs, asks the container runtime to start containers, runs probes and reports status.
- **Container runtime**: usually containerd, via the container runtime interface.
- **kube-proxy**: programs iptables or IPVS rules so traffic to a Service reaches its pods (some network plugins replace it, for example with eBPF).
- A **CNI network plugin** gives every pod its own IP, routable from every other pod.

## Pods

A **pod** is the smallest deployable unit: one or more containers that share a network namespace (same IP, they talk over `localhost`) and can share volumes. Most pods have one main container; extra **sidecar** containers handle concerns like log shipping or a service mesh proxy, and **init containers** run to completion before the main container starts (for example, waiting for a database or running a migration).

Pods are **ephemeral and replaceable**: they get a new IP every time they are recreated. You rarely create pods directly; you create a controller that manages them.

## Deployments

A **Deployment** manages stateless pods. It owns a **ReplicaSet**, which keeps the requested number of identical pods running. When you change the pod template (say, a new image tag), the Deployment creates a new ReplicaSet and performs a **rolling update**: it scales the new one up and the old one down step by step, controlled by `maxSurge` (how many extra pods may exist during the update) and `maxUnavailable` (how many may be missing). The old ReplicaSet is kept, scaled to zero, so `kubectl rollout undo` can roll back quickly.

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: orders-api
spec:
  replicas: 3
  selector:
    matchLabels:
      app: orders-api
  strategy:
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0           # never drop below 3 ready pods during a rollout
  template:
    metadata:
      labels:
        app: orders-api
    spec:
      containers:
        - name: api
          image: ghcr.io/example/orders-api:3f9c2ab
          ports:
            - containerPort: 8000
          envFrom:
            - configMapRef:
                name: orders-config
          env:
            - name: DB_PASSWORD
              valueFrom:
                secretKeyRef:
                  name: orders-db
                  key: password
          resources:
            requests:
              cpu: 250m
              memory: 256Mi
            limits:
              memory: 512Mi
          startupProbe:
            httpGet: { path: /health, port: 8000 }
            failureThreshold: 30
            periodSeconds: 2
          readinessProbe:
            httpGet: { path: /ready, port: 8000 }
            periodSeconds: 5
          livenessProbe:
            httpGet: { path: /health, port: 8000 }
            periodSeconds: 10
```

Other workload types: a **StatefulSet** gives pods stable names (`db-0`, `db-1`), stable per-pod storage and ordered start-up, for databases and clustered systems like Kafka. A **DaemonSet** runs one pod per node, for log collectors and monitoring agents. A **Job** runs pods to completion, and a **CronJob** runs Jobs on a schedule.

## Services

Pods come and go with changing IPs, so clients need a stable address. A **Service** selects pods by **label** and gives them one virtual IP and DNS name, load-balancing across the pods that are currently **ready**.

```yaml
apiVersion: v1
kind: Service
metadata:
  name: orders-api
spec:
  selector:
    app: orders-api
  ports:
    - port: 80
      targetPort: 8000
```

Inside the cluster, other pods reach it at `orders-api` (same namespace) or `orders-api.<namespace>.svc.cluster.local`.

| Service type | Reachable from | Typical use |
|---|---|---|
| ClusterIP (default) | Inside the cluster only | Service-to-service calls |
| NodePort | Each node's IP on a high port (30000 to 32767 by default) | Simple exposure, testing |
| LoadBalancer | A cloud load balancer created for it | Exposing one service directly |
| Headless (`clusterIP: None`) | DNS returns individual pod IPs | StatefulSets, client-side load balancing |

## Ingress

Creating a cloud load balancer per service gets expensive. An **Ingress** defines HTTP routing rules (hostnames, paths, TLS certificates) for many services behind one entry point. The rules do nothing on their own: an **ingress controller** (for example NGINX-based, Traefik, or a cloud provider's controller) runs in the cluster, watches Ingress objects and does the actual proxying.

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: shop
spec:
  ingressClassName: nginx
  tls:
    - hosts: [shop.example.com]
      secretName: shop-tls
  rules:
    - host: shop.example.com
      http:
        paths:
          - path: /orders
            pathType: Prefix
            backend:
              service:
                name: orders-api
                port:
                  number: 80
```

The **Gateway API** is the newer, more expressive successor to Ingress, with separate resources for infrastructure owners and application teams. As of 2026 it is the recommended direction for new designs; check the Kubernetes documentation for the current status of your chosen controller.

### A request's path into the cluster

```flow
title: Request from the internet to a pod
Browser -> DNS: shop.example.com
DNS -> Cloud load balancer: public IP
Cloud load balancer -> Ingress controller: TLS, host and path
Ingress controller -> Service: orders-api port 80
Service -> Pod A: ready endpoint
Service -> Pod B: ready endpoint
note: The Service only routes to pods whose readiness probe passes; kube-proxy rules (or eBPF) do the forwarding on each node.
Pod A -> Database: query
```

Many ingress controllers actually send traffic straight to pod endpoints that the Service tracks, skipping the virtual IP hop, but the logical path is the same.

## ConfigMaps and Secrets

Keep configuration out of images so the same image runs in every environment.

- A **ConfigMap** holds non-sensitive settings (log level, feature flags, URLs), injected as environment variables or mounted as files.
- A **Secret** holds sensitive values (passwords, API keys, TLS keys). By default Secret values are only **base64-encoded, not encrypted**: anyone who can read the object can decode them. Protect them with RBAC that limits who can read Secrets, enable **encryption at rest** for etcd, and in many organisations sync them from an external secret manager (AWS Secrets Manager, Azure Key Vault, HashiCorp Vault) with a tool such as External Secrets Operator.

Environment variables are read at container start, so changing a ConfigMap does not affect running pods until they restart; mounted files are updated in place after a short delay, but your app must re-read them.

## Probes

| Probe | Question it answers | If it fails |
|---|---|---|
| Startup | Has the app finished starting? | Other probes wait; after the threshold, the container is restarted |
| Readiness | Can it serve traffic right now? | Pod is removed from Service endpoints, not restarted |
| Liveness | Is it alive, or stuck? | kubelet restarts the container |

> **Common mistake:** Making the liveness probe check the database. If the database has a blip, every pod fails liveness and Kubernetes restarts all of them at once, turning a small outage into a big one. Liveness should check only that the process itself is responsive; put dependency checks in readiness, or in neither.

## Resources, requests and limits

- **Requests** are what the scheduler reserves for the pod. A pod is only placed on a node with enough unreserved capacity.
- **Limits** are hard caps. Exceeding the **memory** limit gets the container **OOMKilled**. Exceeding the **CPU** limit gets it **throttled**, not killed, which shows up as mysterious latency.

CPU is measured in cores or millicores (`250m` = a quarter core), memory in bytes (`256Mi`). Pods with requests equal to limits for every container get the **Guaranteed** quality-of-service class and are the last to be evicted under node pressure. Many teams set memory limits but leave CPU limits off to avoid throttling, relying on requests for fair sharing; it is a reasonable answer as long as you explain the trade-off.

## Autoscaling

- **Horizontal Pod Autoscaler (HPA)** changes the replica count based on metrics such as average CPU utilisation (relative to requests), memory, or custom metrics like requests per second or queue length.
- **Vertical Pod Autoscaler (VPA)** recommends or adjusts requests and limits for pods.
- **Cluster Autoscaler** or **Karpenter** adds nodes when pods are Pending for lack of room and removes underused nodes.

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: orders-api
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: orders-api
  minReplicas: 3
  maxReplicas: 20
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 70
```

HPA needs resource requests set (utilisation is measured against them) and a metrics source such as metrics-server. Pair it with a **PodDisruptionBudget** so voluntary disruptions like node upgrades never take down too many replicas at once.

## Debugging common failures

```bash
kubectl get pods -o wide                     # status, restarts, node, pod IP
kubectl describe pod orders-api-7d9f-x2k     # events at the bottom explain most problems
kubectl logs orders-api-7d9f-x2k --previous  # logs from the crashed container
kubectl get events --sort-by=.lastTimestamp
kubectl rollout status deploy/orders-api
kubectl rollout undo deploy/orders-api       # back to the previous ReplicaSet
kubectl get endpoints orders-api             # which pod IPs the Service routes to
kubectl exec -it orders-api-7d9f-x2k -- sh
```

| Symptom | Usual causes |
|---|---|
| `Pending` | Not enough CPU or memory on any node for the requests, unsatisfiable node selector or affinity, unbound persistent volume |
| `ImagePullBackOff` | Wrong image name or tag, private registry without pull credentials |
| `CrashLoopBackOff` | App exits on start: bad config, missing env var or secret, failing migration; or a liveness probe that is too aggressive |
| `OOMKilled` (in describe) | Memory limit too low, or a memory leak |
| Service returns nothing | Selector labels do not match pod labels, wrong `targetPort`, or pods not ready (empty endpoints) |

## Interview questions

**Q:** What happens when you run kubectl apply on a Deployment?

kubectl sends the manifest to the API server, which validates it and stores it in etcd. The Deployment controller creates or updates a ReplicaSet, which creates pod objects; the scheduler assigns each pod to a node; the kubelet on that node pulls the image and starts the containers through the runtime; once readiness passes, the pods are added to matching Service endpoints.

**Q:** What is the difference between a Deployment and a StatefulSet?

A Deployment manages interchangeable stateless pods with random names that can be replaced in any order. A StatefulSet gives each pod a stable identity, stable DNS name and its own persistent volume, and starts and stops them in order, which databases and clustered systems need.

**Q:** Readiness versus liveness probes?

A failing readiness probe removes the pod from load balancing without restarting it, for temporary inability to serve. A failing liveness probe makes the kubelet restart the container, for a process that is stuck. Liveness should not depend on external systems.

**Q:** How does a Service find its pods?

Through its label selector. The control plane keeps an up-to-date list of the IPs of ready pods with matching labels (EndpointSlices), and kube-proxy or the network plugin programs each node to forward traffic for the Service's virtual IP to those endpoints.

**Q:** Are Kubernetes Secrets secure?

Not by default: values are base64-encoded and stored in etcd, readable by anyone with access to the object. You secure them with tight RBAC, encryption at rest, avoiding logging them, and often an external secret manager.

**Q:** What happens if a container exceeds its CPU limit versus its memory limit?

Exceeding the CPU limit causes throttling, so the container runs slower. Exceeding the memory limit gets the container OOMKilled and restarted.

**Q:** A pod is stuck in CrashLoopBackOff. How do you debug it?

Run `kubectl describe pod` to see events and the last exit code, then `kubectl logs --previous` for the crashed container's output. Common causes are missing configuration or secrets, a dependency that is not reachable at start-up, a bad command, or an overly aggressive liveness probe.

**Q:** How does the Horizontal Pod Autoscaler work?

It periodically reads metrics such as average CPU utilisation relative to requests, computes the replica count needed to hit the target, and updates the Deployment's replicas within the min and max you set. It needs requests defined and a metrics source.

## Further reading

- [Kubernetes documentation: Concepts](https://kubernetes.io/docs/concepts/)
- [Kubernetes Basics interactive tutorial](https://kubernetes.io/docs/tutorials/kubernetes-basics/)
- [Configure liveness, readiness and startup probes](https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/)
