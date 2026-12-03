---
title: Logs and Events
description: Search the runtime logs of your components and Resources and the Kubernetes events of what they run, in the Backstage portal or with occ.
---

# Logs and Events

OpenChoreo collects the logs your components write to standard output and standard error, and the Kubernetes events of the resources it creates for them, such as pod scheduling, image pulls and restarts. It collects the same for your [Resources](../dependencies/resources.md), such as a database or a cache.

## Logs

### Via Backstage UI

Open your component and select the **Logs** tab. You can:

- search the log text, and filter by log level (`ERROR`, `WARN`, `INFO`, `DEBUG`), environment, time range and release line;
- choose which columns to show, and sort newest or oldest first;
- turn on **Live** to fetch new entries every 5 seconds;
- expand an entry to see the full message and the component, project and environment it came from.

For a component with [release lines](../deploying-applications/release-lines.md), set the release line filter to all lines to add a **Release Line** column.

The **Logs** tab on the project shows the logs of several components together, with a **Components** filter and a component column.

Click the component name in a log entry to go to that component's **Logs** tab. The environment, time range, log levels, search, sort order and **Live** setting stay the same. If the component has release lines, the tab opens filtered to the line that wrote the log entry: the release line it came from, or the main line.

The **Logs** tab on a Resource shows the logs of the pods the Resource runs in the selected environment, with the same filters except the release line. An expanded entry names the Resource instead of a component.

### Via CLI

```bash
# Get recent logs
occ component logs my-service --namespace default --project default

# Follow logs in real-time
occ component logs my-service -f

# Logs from a specific environment
occ component logs my-service --env production

# Last 100 lines
occ component logs my-service --tail 100

# Logs since a specific time
occ component logs my-service --since 1h
```

Without `--env`, the command reads the first environment of the project's deployment pipeline, and without `--since`, the last hour. Use `--container` to pick a container, and `--release-line <name>` or `--all-release-lines` for a component with release lines.

`occ` reads component logs only. Read the logs of a Resource in the Backstage portal, or with the MCP tools in [Other Ways to Read Logs and Events](#other-ways-to-read-logs-and-events).

## Events

The **Events** tab on the component lists the Kubernetes events of its resources: when each happened, its type (`Normal` or `Warning`), its reason, the object it is about and its message. Filter by environment, time range and release line, sort newest or oldest first, and turn on **Live** to fetch new events every 5 seconds.

Warning events are often the quickest way to find out why a component is not running, for example a failed image pull or a container that keeps restarting.

The **Events** tab on a Resource lists the events of the objects the Resource runs, such as its StatefulSet and its pods, with the same filters except the release line.

Events are collected by a separate events collector on the platform. If your platform doesn't run one, the tab shows no events. To read events directly from the cluster instead, see [Troubleshooting](./troubleshooting.md#viewing-kubernetes-resources).

## When a Resource Shows No Data

A Resource's tabs find its data through the platform labels on the objects and pods it runs. If the tabs stay empty while the Resource is deployed in the selected environment, its ResourceType may not label its pods, or its infrastructure may run outside the cluster, as a managed cloud database does. Ask your platform engineer, and see [Authoring ResourceTypes](../../platform-engineer-guide/resource-types.md#logs-events-and-metrics).

If the platform's observability modules don't support Resources, the tabs say that the installed observability module does not support logs, events or metrics for Resources.

## Other Ways to Read Logs and Events

The Observability Plane MCP server returns the same logs and events to AI assistants: `query_component_logs` and `query_component_events` for components, and `query_resource_logs` and `query_resource_events` for a Resource. See [MCP Servers](../../reference/mcp-servers.mdx#observability-plane-mcp-server).

## What's Next

- [Metrics](./metrics.md): resource usage and HTTP traffic of your component
- [Troubleshooting](./troubleshooting.md): inspect resources and fix common issues
