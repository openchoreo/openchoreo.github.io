---
title: Building a Module
description: A guide for module authors on how to create, package, and contribute new modules to extend OpenRiti's platform capabilities.
sidebar_position: 2
---

# Building a Module

This guide is for platform engineers and community contributors who want to build a new module for OpenRiti. As described in the [Modules overview](../overview), there are two types of modules: **OpenRiti Modules** and **Curated Backstage Modules**. The process for building each is different.

---

## Building an OpenRiti Module

OpenRiti Modules extend the platform runtime at one of the defined extensibility areas: API Gateway, CI, Observability, or GitOps.

### Prerequisites

Before building an OpenRiti module, you should be familiar with:

- Kubernetes and Helm charts
- The OpenRiti [architecture](../../../overview/architecture) and the plane you are targeting
- The specific extensibility area your module integrates with (API Gateway, CI, Observability, or GitOps)

### What Is an OpenRiti Module?

An OpenRiti module is a Helm chart that:

1. **Installs the underlying tool** into the target Kubernetes cluster (data plane, workflow plane, or observability plane).
2. **Wires it into OpenRiti integration contracts**, so the control plane and other components can interact with it correctly.
3. **Provides documentation** so operators know how to configure and use it.

Modules are hosted in the [openchoreo/community-modules](https://github.com/openchoreo/community-modules) repository and are discoverable through the [OpenRiti Modules Catalog](/modules).

### Integration Requirements by Area

Each extensibility area has specific integration requirements that your module must satisfy for OpenRiti to work with it correctly.

#### API Gateway Module

An API Gateway module must provide a [Kubernetes Gateway API](https://gateway-api.sigs.k8s.io/) compliant implementation. OpenRiti's control plane creates `Gateway` and `HTTPRoute` resources to route traffic, and expects a compatible gateway controller to fulfill them.

**Requirements:**

- Install a `GatewayClass` resource that identifies the gateway implementation.
- The gateway controller must accept `Gateway` resources and route traffic based on `HTTPRoute` objects created by OpenRiti.
- Configure the gateway to be installed in the data plane namespace (by default `openchoreo-data-plane`).
- Document any additional configuration required for TLS termination, external access, and traffic policies.

**Reference implementations**: [gateway-kong](https://github.com/openchoreo/community-modules/tree/main/gateway-kong) and [gateway-envoy-gateway](https://github.com/openchoreo/community-modules/tree/main/gateway-envoy-gateway).

---

#### CI Module

OpenRiti currently uses **[Argo Workflows](https://argoproj.github.io/workflows/)** as its default and only natively supported CI engine. The `Workflow` CRD's `runTemplate` field directly embeds Argo Workflow specs (e.g., `apiVersion: argoproj.io/v1alpha1, kind: Workflow`), and there is no engine-agnostic CI module abstraction yet.

Building a CI module today means creating `ClusterWorkflow` and `ClusterWorkflowTemplate` resources that define Argo Workflow templates, and installing Argo Workflows into the workflow plane cluster.

**Requirements:**

- Install Argo Workflows into the workflow plane cluster.
- Define `ClusterWorkflowTemplate` resources for individual workflow steps (checkout, build, push, etc.).
- Define `ClusterWorkflow` or `Workflow` resources with `runTemplate` containing an Argo Workflow spec that references your templates.

:::note
Support for alternative workflow engines (e.g., Tekton Pipelines) would require controller-level changes and is not available as a drop-in module today. For CI systems outside the workflow plane, see [External CI Integration](../workflows/external-ci.mdx).
:::

**Reference**: See [CI Governance](../workflows/ci-governance.md) for the workflow contract, and [Schema Syntax](../workflows/schema-syntax.md) for the workflow schema.

---

#### Observability Modules

There are 3 types of observability modules: logs, metrics, and tracing. Each module integrates a specific observability backend with the OpenRiti platform.

##### The Adapter Pattern

OpenRiti uses an **adapter pattern** to decouple the Observer from specific backend implementations. The Observer is the platform component responsible for serving observability data to the rest of the platform (e.g., the Backstage portal and the platform API). Rather than coupling the Observer directly to each backend's native query API, each observability module provides an **adapter** — a lightweight service that translates between the Observer's standardized API and the backend's native interface.

```mermaid
flowchart LR
    A[Observer] -->|Standardized API| B[Adapter]
    B -->|Native Query API| C[Logs Backend]
```

The adapter is a component that must be written by the module author and deployed alongside the logging backend. When the Observer needs to retrieve logs, it makes HTTP requests to the adapter using a well-defined OpenAPI contract. The adapter receives these requests, queries the underlying logs backend using its native API or SDK, transforms the results into the standardized response format, and returns them to the Observer.

This pattern provides several benefits:

- **Backend independence** — The Observer does not need to know how to query each specific backend. Adding support for a new logging backend only requires writing a new adapter.
- **Stable contract** — The API contract between the Observer and the adapter is versioned and stable, so module authors can upgrade or replace their backend without affecting the rest of the platform.
- **Separation of concerns** — The adapter encapsulates all backend-specific logic (connection handling, query translation, authentication), keeping the Observer focused on aggregation and serving.

##### Observability Logs Module

A logs module must provide two components:

1. **A log aggregation backend** — The storage and query engine for logs (e.g., OpenSearch, OpenObserve, Loki).
2. **A logging adapter** — A service that implements the [Logging Adapter API](../observability-logging-adapter-api) and acts as the bridge between the Observer and the log backend.

The logging adapter must:

- Implement the endpoints defined in the [Logging Adapter API specification](../observability-logging-adapter-api)
- Translate the standardized log query parameters (time range, search scope, log levels, search phrase) into the backend's native query format.
- Return log entries in the standardized response format, including structured metadata.

The module's Helm chart should deploy both the backend and the adapter, and configure the adapter's service endpoint so the Observer can discover and communicate with it.

Reference implementation: [observability-logs-openobserve module](https://github.com/openchoreo/community-modules/tree/main/observability-logs-openobserve)

##### Audit Logs

A logs module can also collect, store and serve OpenRiti's [audit trail](../observability/audit-logging.mdx). Audit support is optional, but a module that doesn't provide it must say so explicitly.

The logging adapter:

- Implements `POST /api/v1alpha1/audit-logs/query` from the [Logging Adapter API](../observability-logging-adapter-api).
- **Answers `501 Not Implemented` if it doesn't support audit queries, never an empty `200`.** An empty success reads as "nothing happened", which an audit query must never report falsely. A deployment that forwards the trail elsewhere and keeps no queryable copy answers `501` too.
- Pages by time window. It returns at most `limit` records ordered by `event_time`, and the caller continues by narrowing the window, so the adapter keeps no scroll state.

The module's collector:

- Routes records whose message is `AUDIT-LOG` to a **separate** index or stream with its own retention (the reference modules default to 365 days), not the container logs destination.
- Accepts audit records only from an allowlist of producers (`openchoreo-api`'s `api-server` container and `observer`'s `observer` container, in their default namespaces), matched on the container log file name that the kubelet writes, **never on the content of the log line**. Otherwise any workload can forge audit records by printing them.
- Exposes the allowlist as configuration so operators can adjust it for non-default namespaces, and documents that each entry grants write access to the trail.
- Can run on its own in the control plane cluster, with only the collector enabled, so audit records from `openchoreo-api` reach the observability plane in multi-cluster setups.

Reference implementations: [observability-logs-opensearch](https://github.com/openchoreo/community-modules/tree/main/observability-logs-opensearch#enable-audit-log-collection) and [observability-logs-openobserve](https://github.com/openchoreo/community-modules/tree/main/observability-logs-openobserve#enable-audit-log-collection).

| Logs module                      | Audit logs |
| -------------------------------- | ---------- |
| `observability-logs-opensearch`  | Supported  |
| `observability-logs-openobserve` | Supported  |

When a module gains audit support, the pull request that adds it updates this table.

##### Platform Logs

A logs module can also serve [platform logs](../observability/platform-logs.mdx): everything its collector stores, queried by raw Kubernetes coordinates instead of OpenRiti concepts. Platform logs support is optional, but a module that doesn't provide it must say so explicitly.

The logging adapter:

- Implements `POST /api/v1alpha1/platform-logs/query` and `POST /api/v1alpha1/platform-logs/filter-values` from the [Logging Adapter API](../observability-logging-adapter-api).
- **Answers `501 Not Implemented` if it doesn't support platform logs, never an empty `200`**, so clients can tell an unsupported module from a quiet cluster.
- Filters by cluster, Kubernetes namespace, pod, container, log level and search phrase, where values within a filter are OR-ed and separate filters are AND-ed, and by an equality-based label selector over the pod labels, where a comma means AND.

The module's collector:

- Keeps the pod's labels on every record, so the `openchoreo.dev/plane` and `openchoreo.dev/plane-id` labels that the OpenRiti plane charts set can be queried. Label keys vary per pod, so the store must index them without a fixed schema.
- Stamps every record with a cluster name taken from a required, operator-set value (the reference modules use `fluentBitCustomizations.clusterInstance`), and refuses to install without it.
- Stores platform logs with the container logs, so no separate destination or retention is needed.

Reference implementations: [observability-logs-opensearch](https://github.com/openchoreo/community-modules/tree/main/observability-logs-opensearch) and [observability-logs-openobserve](https://github.com/openchoreo/community-modules/tree/main/observability-logs-openobserve).

| Logs module                      | Platform logs      |
| -------------------------------- | ------------------ |
| `observability-logs-opensearch`  | Supported (0.6.0+) |
| `observability-logs-openobserve` | Supported (0.7.0+) |

When a module gains platform logs support, the pull request that adds it updates this table.

##### Resource Logs and Events

A logs module can also serve the logs and Kubernetes events of a [Resource](../resource-types.md#logs-events-and-metrics), such as a database or a cache, for the Resource's **Logs** and **Events** tabs in the Backstage portal. Resource support is optional, but a module that doesn't provide it must say so explicitly.

The logging adapter:

- Implements `POST /api/v1alpha1/resources/logs/query` and `POST /api/v1alpha1/resources/events/query` from the [Logging Adapter API](../observability-logging-adapter-api).
- **Answers `501 Not Implemented` if it doesn't support Resources, never an empty `200`**, so clients can tell an unsupported module from a Resource with no data. The Observer treats a `404` or `405` from an adapter that predates these operations the same way, and answers `501` to its own clients.
- Matches log records on the pod labels, and events on the labels of the event's object, using all three of `openchoreo.dev/resource-uid`, `openchoreo.dev/project-uid`, and `openchoreo.dev/environment-uid`. The search scope carries the three UIDs, and the adapter answers `400` for a scope that omits one rather than run a broader query.
- Names the Resource of each record in `metadata.resourceName` and `metadata.resourceUid`.

The module's collector:

- Keeps the pod's labels on every log record, and the object's labels on every event, including `openchoreo.dev/resource` and `openchoreo.dev/resource-uid`. A store that maps label fields explicitly must map these two, and existing indices need them added on upgrade.

Reference implementation: [observability-logs-opensearch](https://github.com/openchoreo/community-modules/tree/main/observability-logs-opensearch).

| Logs module                     | Resource logs and events             |
| ------------------------------- | ------------------------------------ |
| `observability-logs-opensearch` | Supported (0.9.0+, not released yet) |

When a module gains Resource support, the pull request that adds it updates this table.

##### Observability Metrics Module

Like the logs module, a metrics module follows the same adapter pattern. The module must provide two components:

1. **A metrics backend** — The storage and query engine for metrics (e.g., Prometheus).
2. **A metrics adapter** — A service that implements the [Metrics Adapter API](../observability-metrics-adapter-api) and acts as the bridge between the Observer and the metrics backend.

The metrics adapter must:

- Implement the endpoints defined in the [Metrics Adapter API specification](../observability-metrics-adapter-api)
- Translate the standardized metrics query parameters (time range, search scope, metric names) into the backend's native query format.
- Return metrics data in the standardized response format, including metric metadata and data points.
- Support alert rule management endpoints for creating, updating, and deleting alert rules in the metrics backend.

The module's Helm chart should deploy both the backend and the adapter, and configure the adapter's service endpoint so the Observer can discover and communicate with it.

##### Resource Metrics

A metrics module can also serve the CPU and memory metrics of a [Resource](../resource-types.md#logs-events-and-metrics), for the Resource's **Metrics** tab in the Backstage portal. Resource support is optional, but a module that doesn't provide it must say so explicitly.

The metrics adapter:

- Implements `POST /api/v1alpha1/resources/metrics/query` from the [Metrics Adapter API](../observability-metrics-adapter-api). Only `metric: resource` applies to Resources, which have no HTTP metrics.
- **Answers `501 Not Implemented` if it doesn't support Resources, never an empty `200`.** The Observer treats a `404` or `405` from an adapter that predates the operation the same way.
- Selects the Resource's pods by all three of `openchoreo.dev/resource-uid`, `openchoreo.dev/project-uid`, and `openchoreo.dev/environment-uid`, answers `400` for a scope that omits one, and returns their CPU and memory usage, requests, and limits.

The module's metrics pipeline exposes those pod labels to queries. With kube-state-metrics, that means listing `openchoreo.dev/resource-uid` in the pods entry of `metricLabelsAllowlist`, as the Prometheus module does.

| Metrics module                     | Resource metrics             |
| ---------------------------------- | ---------------------------- |
| `observability-metrics-prometheus` | Supported (not released yet) |

When a module gains Resource support, the pull request that adds it updates this table.

##### Observability Tracing Module

Like the logs and metrics modules, a tracing module follows the same adapter pattern. The module must provide two components:

1. **A trace aggregation backend** — The storage and query engine for traces (e.g., OpenSearch, Jaeger, Tempo).
2. **A tracing adapter** — A service that implements the [Tracing Adapter API](../observability-tracing-adapter-api) and acts as the bridge between the Observer and the trace backend.

The tracing adapter must:

- Implement the endpoints defined in the [Tracing Adapter API specification](../observability-tracing-adapter-api)
- Translate the standardized trace query parameters (time range, search scope, sort order) into the backend's native query format.
- Return traces, spans, and span details in the standardized response format, including span attributes and resource attributes.

##### Raw Trace Queries

A tracing module can also serve [raw trace queries](../observability/raw-trace-queries.mdx): the backend's own search request, run against the trace data, with the backend's own response returned. Raw query support is optional, but a module that doesn't provide it must say so explicitly.

The tracing adapter:

- Implements `POST /api/v1alpha1/traces/raw-query` from the [Tracing Adapter API](../observability-tracing-adapter-api).
- **Answers `501 Not Implemented` if it doesn't support raw queries**, so clients can tell an unsupported module from a failing one.
- Takes the backend's native request as the body, in the media type the backend uses (`application/json` or `text/plain`), and answers `415` for any other.
- Calls only the backend's read-only search or query API, with read-only backend credentials limited to the trace data it serves, never other data in the same backend.
- Runs the request as written, overriding only the fields it owns, such as the query timeout, so a request can't extend them.
- Returns the backend's response unchanged on success.
- Stops the query at a configurable timeout and answers `504`, and rejects a result larger than a configurable maximum response size rather than returning it partially.
- Answers `400` for a request the backend rejects, saying what it expects.

The module's README lists raw trace queries under **Features**, with the module version that added them and the setup they need, and documents the request the module takes. Reference implementation: [observability-tracing-opensearch](https://github.com/openchoreo/community-modules/tree/main/observability-tracing-opensearch#raw-trace-queries).

##### Unit Testing

Observability modules that include adapters must have unit tests. The module's `Makefile` must include a `unit-test` target that:

1. Runs the module's unit test suite.
2. Moves the coverage report to the repository root as `<module-name>-coverage.out` (e.g., `observability-logs-openobserve-coverage.out`).

For example, a Go-based module's `Makefile` would include:

```makefile
MODULE_NAME := $(notdir $(CURDIR))

unit-test:
	go test -coverprofile=coverage.out ./...
	mv coverage.out ../$(MODULE_NAME)-coverage.out
```

The CI pipeline automatically discovers and runs `make unit-test` for every changed module that has a `Makefile` with a `unit-test` target. The coverage reports at the repository root are then uploaded to Codecov.

---

#### GitOps Module

A GitOps module installs a continuous delivery tool that manages workload synchronization from a Git repository. OpenRiti's controllers produce declarative resource manifests and expect the GitOps engine to apply and reconcile them in the target cluster.

**Requirements:**

- Install the GitOps engine into the target cluster.
- The engine must support reconciling Kubernetes manifests from a Git repository.
- Provide a mechanism (CRD or API) through which OpenRiti can configure sync targets (repository, path, branch, interval).
- Expose sync status for OpenRiti to surface to operators.

**Reference**: See the [Flux CD getting started guide](../../gitops/overview) for the existing integration pattern.

---

### Publishing an OpenRiti Module

Once your module is ready, follow these steps to publish it.

#### 1. Open a Pull Request to community-modules

Fork the [openchoreo/community-modules](https://github.com/openchoreo/community-modules) repository and open a pull request with your module directory. Include in the PR description:

- What tool the module integrates
- Which extensibility area it targets
- How to install and configure it
- Any known limitations or prerequisites

#### 2. Add an Entry to the Ecosystem Catalog

To make your module discoverable in the [Ecosystem Catalog](/ecosystem), add an entry to `src/data/marketplace-plugins.json` in the [openriti-platform/openriti-platform.github.io](https://github.com/openriti-platform/openriti-platform.github.io) repository:

```json
{
  "id": "<unique-id>",
  "group": "module",
  "name": "<Module Name>",
  "description": "<Short description of what the module does>",
  "category": "<API Gateway | CI | Observability | GitOps>",
  "tags": ["<tag1>", "<tag2>"],
  "logoUrl": "<URL to the tool's logo>",
  "author": "<Author or organization name>",
  "sourceUrl": "<upstream-org/upstream-repo>",
  "default": false,
  "released": true
}
```

| Field         | Description                                                                                        |
| ------------- | -------------------------------------------------------------------------------------------------- |
| `id`          | Unique identifier for the module (lowercase, hyphenated)                                           |
| `group`       | Type of ecosystem item: `module`, `integration`, `workflow`, `component-type`, `agent`, or `skill` |
| `name`        | Display name of the module                                                                         |
| `description` | Short description of what the module does                                                          |
| `category`    | Category for grouping: `API Gateway`, `CI`, `Observability`, `GitOps`, `AI`, `Database`, etc.      |
| `tags`        | Array of tags for searchability                                                                    |
| `logoUrl`     | URL to the tool's logo (SVG or PNG)                                                                |
| `author`      | Author or organization name (typically `OpenChoreo` for community modules)                         |
| `sourceUrl`   | Link to the module source code or documentation                                                    |
| `default`     | Whether this module is a default/core module (`true` or `false`)                                   |
| `released`    | Whether the module is released and available (`true` or `false`)                                   |

#### 3. Write Documentation

If your module requires configuration steps beyond Helm chart installation, contribute a documentation page to the [openriti-platform/openriti-platform.github.io](https://github.com/openriti-platform/openriti-platform.github.io) repository under `docs/platform-engineer-guide/`.

At minimum, your module `README.md` should cover:

- Prerequisites and compatibility requirements
- Installation steps with example Helm values
- Configuration options for integrating with OpenRiti
- How to verify the module is working correctly

---

## Building a Curated Backstage Module

Curated Backstage Modules are Backstage plugins that have been validated and bundled into the OpenRiti Backstage portal. Because Backstage plugins are compiled into the portal at build time, contributing a Curated Backstage Module requires forking the portal, adding the plugin, and building a custom portal image.

### Prerequisites

Before building a Curated Backstage Module, you should be familiar with:

- [Backstage](https://backstage.io) architecture and plugin development
- React and TypeScript (for frontend plugins)
- Node.js package management (yarn)
- Docker image building and publishing

### How Curated Backstage Modules Work

The OpenRiti Backstage portal is a standard Backstage application that ships with a curated set of plugins pre-installed. To add a new Backstage plugin as a Curated Backstage Module:

1. Fork the [openchoreo/backstage-plugins](https://github.com/openchoreo/backstage-plugins) repository.
2. Install the desired Backstage plugin package into the portal.
3. Wire the plugin into the Backstage app configuration.
4. Build and publish your customized portal image.
5. Deploy using the updated image.

### Step-by-Step Guide

#### 1. Fork and Clone the Portal

Fork the [openchoreo/backstage-plugins](https://github.com/openchoreo/backstage-plugins) repository and clone it locally:

```bash
git clone https://github.com/<your-org>/backstage.git
cd backstage
yarn install
```

#### 2. Install the Plugin

Install the Backstage plugin package you want to add. Most plugins consist of a frontend package, and some also have a backend package:

```bash
# Frontend plugin
yarn --cwd packages/app add @backstage-community/<plugin-name>

# Backend plugin (if applicable)
yarn --cwd packages/backend add @backstage-community/<plugin-name>-backend
```

#### 3. Wire the Plugin

Follow the plugin's installation instructions to register it with the Backstage app. This typically involves editing:

- `packages/app/src/App.tsx` — to add frontend routes and components
- `packages/app/src/plugins.ts` — to register the plugin
- `packages/backend/src/index.ts` — to register backend features (if applicable)
- `app-config.yaml` — to add plugin-specific configuration

#### 4. Build and Publish the Portal Image

Build the Backstage portal and package it as a Docker image:

```bash
yarn build:all
docker build -t <your-registry>/<your-org>/backstage:<tag> .
docker push <your-registry>/<your-org>/backstage:<tag>
```

#### 5. Deploy the Custom Portal

Update your OpenRiti Backstage deployment to use the new image. See [Backstage Configuration](../../backstage-configuration) for deployment details.

### Contributing to the OpenRiti Portal

If you believe a plugin should be included in the official OpenRiti Backstage portal, open a pull request against the [openchoreo/backstage-plugins](https://github.com/openchoreo/backstage-plugins) repository with the plugin integrated and a clear description of the use case it addresses.

To make your module visible in the [Ecosystem Catalog](/ecosystem), also add an entry to `src/data/marketplace-plugins.json` in the [openriti-platform/openriti-platform.github.io](https://github.com/openriti-platform/openriti-platform.github.io) repository with `"category": "Backstage"`.

## Getting Help

If you have questions or need feedback on your module:

- Join the [CNCF Slack (#openriti)](https://slack.cncf.io/) and reach out.
- Open a [GitHub Discussion](https://github.com/openchoreo/openchoreo/discussions) for design questions or architectural feedback.
- Browse existing modules in the [community-modules repository](https://github.com/openchoreo/community-modules) for reference implementations.
