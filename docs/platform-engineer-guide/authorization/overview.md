---
title: Overview
description: Understand how authorization works in OpenChoreo
sidebar_position: 1
keywords:
  - RBAC
  - ABAC
  - role-based access control
  - attribute-based access control
  - authorization model
  - access control
  - CEL
  - policy
---

# Authorization in OpenChoreo

OpenChoreo RBAC controls who can perform what actions on which OpenChoreo resources. It is managed declaratively through Kubernetes Custom Resource Definitions alongside your workloads.

:::note
Authorization can be disabled for testing purposes. When disabled, a passthrough implementation allows all requests without any policy evaluation.
:::

## What can I do with OpenChoreo RBAC?

Here are some examples of what you can do with OpenChoreo RBAC:

- Allow one team to manage components in a single project, while another team has read-only access across the whole namespace.
- Give a developer permission to create and update components in the `crm` project, but not delete them.
- Grant a platform engineer cluster-wide permission to manage data planes, component types, and workflows.
- Allow a service account to view logs and metrics for a specific component, and nothing else.
- Restrict an auditor to read-only access across every namespace in the cluster.

## How OpenChoreo RBAC works

You control access in OpenChoreo RBAC by defining **roles** and creating **role bindings**. A role is a named collection of allowed actions. A role binding attaches a role to a subject at a specific scope, answering the question "who can do what, and where?"

- **Subject** — _who_ is being granted access.
- **Role** — _what_ actions are allowed.
- **Scope** — _where_ in the resource hierarchy the permissions apply.

The rest of this page walks through each of these in detail, followed by how OpenChoreo evaluates a request against them.

## Core Concepts

### Subject

A **subject** represents the identity making a request. Subjects are identified by **entitlements** — claim-value pairs extracted from the caller's JWT/OIDC token. For example:

- `groups:platformEngineer` — user belongs to the "platformEngineer" group
- `sub:user-abc-123` — user's unique identifier
- `email:alice@acme.com` — user's email address

A single user can have multiple entitlements (e.g., belonging to several groups), and each entitlement is evaluated independently during authorization.

### Action

An **action** represents an operation that can be performed on a resource. Actions follow the format `resource:verb`. For example:

- `component:create` — create a new component
- `project:view` — view a project
- `componenttype:create` — create a new component type

Actions also support wildcards:

- `component:*` — all operations on components
- `*` — all operations on all resources

### Resource Hierarchy

Resources in OpenChoreo form a four-level ownership hierarchy:

```
Cluster (everything)
  └── Namespace
        └── Project
              └── Component
```

Every resource belongs to a specific point in this hierarchy. For example, a component belongs to a project, which belongs to a namespace. Cluster-scoped resources (like `ClusterAuthzRole` or `ClusterDataPlane`) sit at the top level and are not owned by any namespace.

### Scope

**Scope** is the boundary that controls _where_ in the resource hierarchy a role's permissions apply. When a role binding includes a scope, only resources at or below that point in the hierarchy are affected. Resources outside the scope are invisible to that binding, as if it doesn't exist.

Scope is set via the `scope` field on each role mapping in a binding:

| Scope level      | How to set                                                                | What it means                                                                                                                                    |
| ---------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Cluster-wide** | Omit `scope` on a `ClusterAuthzRoleBinding`                               | Permissions apply to all resources at every level of the hierarchy                                                                               |
| **Namespace**    | `scope.namespace: acme`                                                   | Permissions apply to the `acme` namespace and all resources within it — its projects, their components, and any other namespace-scoped resources |
| **Project**      | `scope.namespace: acme`, `scope.project: crm`                             | Permissions apply to the `crm` project and all resources within it                                                                               |
| **Component**    | `scope.namespace: acme`, `scope.project: crm`, `scope.component: backend` | Permissions apply only to the `backend` component and its resources                                                                              |

### Effective Permissions

A role defines _what_ actions are permitted (e.g., `component:view`, `project:create`). Scope defines _where_ those actions take effect. The **effective permissions** of a binding are the intersection of both — a user can only perform an action if the role grants that action **and** the target resource falls within the scope.

For example, a `developer` role that includes `component:create` and `project:view`:

- Scoped to `namespace: acme, project: crm` — the user can create components and view the project, but only within the `crm` project. Other projects in `acme` are unaffected.
- Scoped to `namespace: acme` — the user can create components and view projects across all projects in `acme`.
- No scope (cluster-wide) — the user can create components and view projects across the entire cluster.

Two key properties:

- **Permissions cascade downward.** Granting `component:view` at the namespace scope allows viewing components in every project within that namespace.
- **Permissions do not cascade upward.** Even if a role includes actions for higher-level resources (e.g., `environment:view`), a binding scoped to a project will **not** grant access to namespace-level or cluster-level resources. If a user needs visibility into those, add supplementary role mappings at the appropriate scope — see [Scoping Roles Below Cluster Level](../authorization.md#scoping-roles-below-cluster-level).

Each role binding also carries an `effect` field — either `allow` or `deny` (default: `allow`). A `deny` binding is an explicit exception: it revokes access that would otherwise be granted **to the same entitlement value** by an `allow` binding at the same or a higher scope. A `deny` bound to one entitlement value has no effect on access granted to another. See [How OpenChoreo RBAC determines access](#how-openchoreo-rbac-determines-access) for exactly how allow and deny bindings are combined.

### Conditions

A role mapping can optionally carry **conditions** that further narrow when the mapping applies — for example, granting a developer permission to manage release bindings in the `crm` project, but only when the target environment is `dev` or `staging`, keeping production off-limits.

If `conditions` is omitted, the role mapping behaves as a plain RBAC grant. For the full attribute model, evaluation semantics, and examples, see [Conditions on Role Bindings](./conditions.md).

## How OpenChoreo RBAC determines access

When a request arrives, OpenChoreo evaluates it against every role binding the subject matches. For each binding, all of the following must hold for the binding to apply:

1. **The subject matches.** One of the caller's entitlement values (e.g., `groups:platformEngineer`) equals the binding's subject.
2. **The resource is within scope.** The target resource lies at or below the binding's scope in the resource hierarchy. A binding at `namespace: acme` applies to everything inside `acme`; a `ClusterAuthzRoleBinding` with no scope applies cluster-wide.
3. **The role grants the action.** The role referenced by the binding lists the requested action, either exactly (`component:create`) or via a wildcard (`component:*`, `*`).
4. **Conditions are satisfied.** If the matching role mapping defines `conditions`, at least one entry whose `actions` cover the request action must evaluate to `true`. Mappings without conditions, or mappings whose conditions do not target the request action, satisfy this step automatically.

Evaluation runs **once per entitlement value**, not once per user. A caller presenting several entitlement values — for example, membership of several groups — is evaluated separately against each one, and the results are then combined.

For a single entitlement value, access is **allowed** only if:

- **at least one** binding matching that entitlement value has `effect: allow`, **and**
- **no** binding matching that entitlement value has `effect: deny`.

Across entitlement values the results are **unioned**: the request is allowed if any one of the caller's entitlement values allows it. Effective permissions are the sum of what each entitlement value grants.

Within a single entitlement value, one `deny` is enough to block the request, even when several `allow` bindings would otherwise grant it. Deny also applies across role kinds — a namespace-scoped `AuthzRoleBinding` with `effect: deny` can block access that a `ClusterAuthzRoleBinding` would otherwise allow, provided both are bound to the same entitlement value.

Bindings default to `effect: allow`. Set `effect: deny` explicitly only when you need to create a targeted exception to a broader allow **on the same entitlement value** — for example, granting `acme-developers` the `developer` role across the `acme` namespace, then denying that same entitlement value on the `secret` project within it.

:::warning
`deny` is scoped to the entitlement value it is bound to. It is **not** a per-user kill switch.

Suppose `acme-developers` is granted the `developer` role across the `acme` namespace, and a user belongs to both `acme-developers` and `crm-developers`. Adding a `deny` on `crm-developers` for the `crm` project does **not** revoke that user's access to `crm` — the `acme-developers` grant already covers it and stands on its own. See [Revoking access](#revoking-access).
:::

### Revoking access

To revoke access to a resource, remove the role binding that grants it, or narrow that binding's scope so the resource falls outside it.

Adding a `deny` binding on a **different** entitlement value that the user also holds will not revoke anything, because each entitlement value is evaluated independently and any allowing entitlement value is sufficient on its own.

Which claim carries the entitlement is a deployment setting. On a deployment keyed on `groups`, the engine only ever sees the caller's group memberships — the individual user is not visible to the decision.

### Fail-Closed Evaluation

OpenChoreo evaluates authorization **fail-closed**: if any part of a binding cannot be evaluated cleanly — including malformed condition expressions or other corrupted policy state — `allow` bindings do not grant access and `deny` bindings still deny. A misconfiguration can never silently widen access; the conservative outcome wins. CRDs are validated by admission webhooks at create/update time, so most issues are caught before they ever reach evaluation.

## Authorization CRDs

OpenChoreo uses four CRDs to manage authorization. **Roles** define what actions are permitted, and **role bindings** connect subjects to those roles with a specific scope and effect.

| CRD                                                                                    | Scope     | Purpose                                                                                                   |
| -------------------------------------------------------------------------------------- | --------- | --------------------------------------------------------------------------------------------------------- |
| [**ClusterAuthzRole**](../../reference/api/platform/clusterauthzrole.md)               | Cluster   | Define a set of allowed actions, available across all namespaces                                          |
| [**AuthzRole**](../../reference/api/platform/authzrole.md)                             | Namespace | Define actions scoped to a single namespace                                                               |
| [**ClusterAuthzRoleBinding**](../../reference/api/platform/clusterauthzrolebinding.md) | Cluster   | Bind an entitlement to one or more cluster roles, optionally scoped to a namespace, project, or component |
| [**AuthzRoleBinding**](../../reference/api/platform/authzrolebinding.md)               | Namespace | Bind an entitlement to one or more roles within a specific namespace                                      |

For detailed field descriptions and YAML examples, see the [Authorization API Reference](../../reference/api/platform/authzrole.md).

## Available Actions

The following actions are defined in the system:

| Resource                                 | Actions                                                                                                                                                                                          |
| :--------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Namespace                                | `namespace:create`, `namespace:delete`, `namespace:update`, `namespace:view`                                                                                                                     |
| Project                                  | `project:create`, `project:delete`, `project:update`, `project:view`                                                                                                                             |
| Component                                | `component:connect`, `component:create`, `component:delete`, `component:exec`, `component:update`, `component:view`                                                                              |
| Resource                                 | `resource:connect`, `resource:create`, `resource:delete`, `resource:read-secrets`, `resource:update`, `resource:view`                                                                            |
| Component Release                        | `componentrelease:create`, `componentrelease:delete`, `componentrelease:view`                                                                                                                    |
| Resource Release                         | `resourcerelease:create`, `resourcerelease:delete`, `resourcerelease:view`                                                                                                                       |
| Project Release                          | `projectrelease:create`, `projectrelease:delete`, `projectrelease:view`                                                                                                                          |
| Release Binding                          | `releasebinding:create`, `releasebinding:delete`, `releasebinding:update`, `releasebinding:view`                                                                                                 |
| Release Line                             | `releaseline:create`, `releaseline:delete`, `releaseline:update`, `releaseline:view`                                                                                                             |
| Resource Release Binding                 | `resourcereleasebinding:create`, `resourcereleasebinding:delete`, `resourcereleasebinding:update`, `resourcereleasebinding:view`                                                                 |
| Project Release Binding                  | `projectreleasebinding:create`, `projectreleasebinding:delete`, `projectreleasebinding:update`, `projectreleasebinding:view`                                                                     |
| Component Type                           | `componenttype:create`, `componenttype:delete`, `componenttype:update`, `componenttype:view`                                                                                                     |
| Cluster Component Type                   | `clustercomponenttype:create`, `clustercomponenttype:delete`, `clustercomponenttype:update`, `clustercomponenttype:view`                                                                         |
| Resource Type                            | `resourcetype:create`, `resourcetype:delete`, `resourcetype:update`, `resourcetype:view`                                                                                                         |
| Cluster Resource Type                    | `clusterresourcetype:create`, `clusterresourcetype:delete`, `clusterresourcetype:update`, `clusterresourcetype:view`                                                                             |
| Project Type                             | `projecttype:create`, `projecttype:delete`, `projecttype:update`, `projecttype:view`                                                                                                             |
| Cluster Project Type                     | `clusterprojecttype:create`, `clusterprojecttype:delete`, `clusterprojecttype:update`, `clusterprojecttype:view`                                                                                 |
| Workflow                                 | `workflow:create`, `workflow:delete`, `workflow:update`, `workflow:view`                                                                                                                         |
| Workflow Run                             | `workflowrun:create`, `workflowrun:delete`, `workflowrun:update`, `workflowrun:view`                                                                                                             |
| Cluster Workflow                         | `clusterworkflow:create`, `clusterworkflow:delete`, `clusterworkflow:update`, `clusterworkflow:view`                                                                                             |
| Trait                                    | `trait:create`, `trait:delete`, `trait:update`, `trait:view`                                                                                                                                     |
| Cluster Trait                            | `clustertrait:create`, `clustertrait:delete`, `clustertrait:update`, `clustertrait:view`                                                                                                         |
| Environment                              | `environment:create`, `environment:delete`, `environment:update`, `environment:view`                                                                                                             |
| Data Plane                               | `dataplane:create`, `dataplane:delete`, `dataplane:update`, `dataplane:view`                                                                                                                     |
| Cluster Data Plane                       | `clusterdataplane:create`, `clusterdataplane:delete`, `clusterdataplane:update`, `clusterdataplane:view`                                                                                         |
| Workflow Plane                           | `workflowplane:create`, `workflowplane:delete`, `workflowplane:update`, `workflowplane:view`                                                                                                     |
| Cluster Workflow Plane                   | `clusterworkflowplane:create`, `clusterworkflowplane:delete`, `clusterworkflowplane:update`, `clusterworkflowplane:view`                                                                         |
| Observability Plane                      | `observabilityplane:create`, `observabilityplane:delete`, `observabilityplane:update`, `observabilityplane:view`                                                                                 |
| Cluster Observability Plane              | `clusterobservabilityplane:create`, `clusterobservabilityplane:delete`, `clusterobservabilityplane:update`, `clusterobservabilityplane:view`                                                     |
| Deployment Pipeline                      | `deploymentpipeline:create`, `deploymentpipeline:delete`, `deploymentpipeline:update`, `deploymentpipeline:view`                                                                                 |
| Observability Alert Notification Channel | `observabilityalertsnotificationchannel:create`, `observabilityalertsnotificationchannel:delete`, `observabilityalertsnotificationchannel:update`, `observabilityalertsnotificationchannel:view` |
| Secret Reference                         | `secretreference:create`, `secretreference:delete`, `secretreference:update`, `secretreference:view`                                                                                             |
| Secret                                   | `secret:create`, `secret:delete`, `secret:update`, `secret:view`                                                                                                                                 |
| Workload                                 | `workload:create`, `workload:delete`, `workload:update`, `workload:view`                                                                                                                         |
| ClusterAuthzRole                         | `clusterauthzrole:create`, `clusterauthzrole:delete`, `clusterauthzrole:update`, `clusterauthzrole:view`                                                                                         |
| AuthzRole                                | `authzrole:create`, `authzrole:delete`, `authzrole:update`, `authzrole:view`                                                                                                                     |
| ClusterAuthzRoleBinding                  | `clusterauthzrolebinding:create`, `clusterauthzrolebinding:delete`, `clusterauthzrolebinding:update`, `clusterauthzrolebinding:view`                                                             |
| AuthzRoleBinding                         | `authzrolebinding:create`, `authzrolebinding:delete`, `authzrolebinding:update`, `authzrolebinding:view`                                                                                         |
| Observability                            | `alerts:view`, `auditlogs:view`, `events:view`, `logs:view`, `metrics:view`, `platformlogs:view`, `traces:rawquery`, `traces:view`, `wirelogs:view`                                              |
| Incidents                                | `incidents:update`, `incidents:view`                                                                                                                                                             |
| RCA Report                               | `rcareport:update`, `rcareport:view`                                                                                                                                                             |
| FinOps Report                            | `finopsreport:update`, `finopsreport:view`                                                                                                                                                       |
| FinOps                                   | `finops:view`                                                                                                                                                                                    |
| Delivery Insights                        | `deliveryinsights:view`                                                                                                                                                                          |
| Scorecards                               | `scorecards:manage`, `scorecards:view`                                                                                                                                                           |
| Portal Assistant                         | `portal-assistant:invoke`                                                                                                                                                                        |
