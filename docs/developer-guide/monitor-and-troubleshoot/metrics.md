---
title: Metrics
description: Follow the CPU and memory usage of your components and Resources, and the HTTP request rates and latency of your components, in the Backstage portal.
---

# Metrics

Open your component and select the **Metrics** tab. Filter by environment, time range and release line, and select **Refresh** to load the latest values.

## Resource Metrics

Two charts show the component's resource usage against what it asked for:

- **CPU Usage**: usage, requests and limits
- **Memory Usage**: usage, requests and limits

Compare usage with requests and limits to size your component, or to spot a memory leak before the container is killed.

## HTTP Metrics

Two more charts show the HTTP traffic your component serves:

- **Network Throughput**: the number of requests, and how many succeeded and failed
- **Network Latency**: mean latency, and the 50th, 90th and 99th percentiles

HTTP metrics come from Cilium's network observability (Hubble). They appear only for environments whose data plane runs the Cilium network module with a metrics module that serves them. Elsewhere the charts are not shown.

## Project Metrics

The **Metrics** tab on the project shows the same charts for the whole project, or for each component.

## Metrics of a Resource

The **Metrics** tab on a [Resource](../dependencies/resources.md), such as a database or a cache, shows the **CPU Usage** and **Memory Usage** charts of the pods the Resource runs in the selected environment. Filter by environment and time range. Resources have no HTTP metrics. If the charts stay empty, see [When a Resource Shows No Data](./logs-and-events.md#when-a-resource-shows-no-data).

## Other Ways to Read Metrics

The Observability Plane MCP server's `query_resource_metrics` and `query_http_metrics` tools return the same metrics of a component or project to AI assistants. `query_resource_metrics` also returns the metrics of a Resource when you pass its `resource` argument. See [MCP Servers](../../reference/mcp-servers.mdx#observability-plane-mcp-server).

## What's Next

- [Alerts and Incidents](./alerts-and-incidents.md): alert on CPU or memory usage
- [Traces](./traces.md): follow requests across your components
