---
title: Facts
description: The fact collectors behind Scorecards, the facts each one reports, its schedule and grants, and when it leaves facts out
---

# Facts

Scorecards checks read facts that collectors, called fact retrievers in Tech Insights, gather on a schedule. This page lists the collectors the OpenChoreo portal ships and every fact they report. The [OpenChoreo collectors README](https://github.com/openchoreo/backstage-plugins/tree/main/plugins/tech-insights-backend-module-openchoreo) and the [GitHub collectors README](https://github.com/openchoreo/backstage-plugins/tree/main/plugins/tech-insights-backend-module-github) hold the full detail.

The check editor lists the same facts, with their types and descriptions, and suggests them as you type a rule. Fact names share one namespace across collectors, which is why each carries a prefix.

## Retrievers

| Retriever                              | Entities                            | Schedule         | Facts kept | Needs                                                                                                                                                                                                                                                                                                          |
| -------------------------------------- | ----------------------------------- | ---------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `openchoreoComponentTypeFactRetriever` | ClusterComponentType, ComponentType | Hourly           | 1 day      | `clustercomponenttype:view`, `componenttype:view`                                                                                                                                                                                                                                                              |
| `openchoreoDeploymentFactRetriever`    | Component, ReleaseLine              | Every 15 minutes | 6 hours    | `workload:view`, `component:view`, `releaseline:view`, `releasebinding:view`, `environment:view`, `componentrelease:view`, `endpoint:view`, `endpointreleasebinding:view`                                                                                                                                      |
| `openchoreoBuildFactRetriever`         | Component, ReleaseLine              | Every 30 minutes | 6 hours    | `workflowrun:view`                                                                                                                                                                                                                                                                                             |
| `openchoreoAlertingFactRetriever`      | Component, ReleaseLine              | Every 30 minutes | 6 hours    | `component:view`, `releaseline:view`, `componenttype:view`, `clustercomponenttype:view`, `trait:view`, `clustertrait:view`, `releasebinding:view`, `environment:view`, `dataplane:view`, `clusterdataplane:view`, `observabilityplane:view`, `clusterobservabilityplane:view`, `alerts:view`, `incidents:view` |
| `githubRepositoryFactRetriever`        | Component, ReleaseLine              | Daily            | 7 days     | Nothing for public `github.com` repositories (60 requests an hour), except classic branch protection details, which need Administration read. A token for anything else                                                                                                                                        |
| `githubCodeScanningFactRetriever`      | Component                           | Every 6 hours    | 3 days     | A token with code scanning alerts read access                                                                                                                                                                                                                                                                  |
| `githubDependabotFactRetriever`        | Component                           | Every 6 hours    | 3 days     | A token with Dependabot alerts read access                                                                                                                                                                                                                                                                     |
| `githubSecretScanningFactRetriever`    | Component                           | Every 6 hours    | 3 days     | A token with secret scanning alerts read access                                                                                                                                                                                                                                                                |

The OpenChoreo collectors read the OpenChoreo API with the portal's service credentials. The grants in the table are the actions those credentials need, and the default [`backstage-catalog-reader`](../../platform-engineer-guide/authorization.md#backstage-catalog-reader) role has all of them. The GitHub collectors read through the portal's GitHub integration. See [GitHub Facts](../../platform-engineer-guide/scorecards/overview.mdx#github-facts) for the token and its permissions.

Facts are kept for several collection intervals, so an entity that one run skips after a transient failure keeps its last facts. The schedules are the OpenChoreo portal's defaults, set under `techInsights.factRetrievers.<id>` with a `cadence` and a `lifecycle`.

## OpenChoreo Facts

### Component Types

`openchoreoComponentTypeFactRetriever` reads each ClusterComponentType and ComponentType.

| Fact                                   | Type    | Description                                                                                                                 |
| -------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------- |
| `openchoreoComponentTypeResolved`      | boolean | The component type was found in OpenChoreo. When false, every other fact is null                                            |
| `openchoreoWorkloadType`               | string  | `deployment`, `statefulset`, `cronjob`, `job` or `proxy`                                                                    |
| `openchoreoAllowedTraits`              | set     | Traits developers may attach, as `Kind/name`, such as `ClusterTrait/observability`                                          |
| `openchoreoEmbeddedTraits`             | set     | Traits every component of the type gets, as `Kind/name`                                                                     |
| `openchoreoAllowedWorkflows`           | set     | Build workflows components of the type may use, as `Kind/name`                                                              |
| `openchoreoValidationRuleCount`        | integer | Validation rules, counting `validations`, `preRenderValidations` and `postRenderValidations`                                |
| `openchoreoTemplatesSetResourceLimits` | boolean | Every container written out in the templates sets CPU and memory limits                                                     |
| `openchoreoTemplatesRunAsNonRoot`      | boolean | Every container written out sets `runAsNonRoot` or a non-zero `runAsUser` as a literal value                                |
| `openchoreoTemplatesAllowPrivileged`   | boolean | A container written out sets `privileged` to anything other than false, or writes its `securityContext` as a CEL expression |

A reference without a kind gets the CRD default: `Trait` in a ComponentType, `ClusterTrait` in a ClusterComponentType, and `ClusterWorkflow` for workflows. Test a set with `contains` or `doesNotContain`.

The container facts read only what the type fixes in its own templates. Pod specs, container lists and containers written as CEL expressions are decided per component and skipped, and patches from embedded traits aren't applied. A type with no pod template, such as a proxy, reports false for limits and non-root.

### Deployments

`openchoreoDeploymentFactRetriever` reports these facts for a Component's main line and for each ReleaseLine. It covers only Components the OpenChoreo catalog provider created.

| Fact                               | Type    | Description                                                                                                              |
| ---------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------ |
| `openchoreoComponentResolved`      | boolean | The component was found in OpenChoreo. When false, every other fact is null                                              |
| `openchoreoEnvironmentDeployments` | set     | One entry per active release binding of the line, described below                                                        |
| `openchoreoReleasesResolved`       | boolean | Present, as true, only when the release of every binding that renders one was read. Gate for the image and secret fields |

Each entry of `openchoreoEnvironmentDeployments` has these fields. Bindings set to `Undeploy` have no entry.

| Field                        | Type    | Description                                                                                                                              |
| ---------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `environment`                | string  | Environment name                                                                                                                         |
| `isProduction`               | boolean | The environment's `spec.isProduction`                                                                                                    |
| `isReleaseSynced`            | boolean | The release has synced to the data plane. Always present                                                                                 |
| `isReady`                    | boolean | The binding reports `Ready`                                                                                                              |
| `isOnLatestRelease`          | boolean | The binding is on the line's latest release. Left out when OpenChoreo records no latest release, which it does only with `autoDeploy` on |
| `plainTextSecretEnvVarCount` | integer | Env vars whose name looks like a secret, such as `DB_PASS`, holding a plain value in the released Workload or the binding's overrides    |
| `isImagePinned`              | boolean | The released image names a digest, or a tag other than a moving one such as `latest`, `main` or `dev`                                    |
| `imageRegistry`              | string  | Registry host of the released image, `docker.io` when the image names none                                                               |
| `externalEndpointCount`      | integer | Endpoints of the line with `external` visibility that are bound in the environment                                                       |

The image and secret fields describe the ComponentRelease the binding points at, which is the image built for that release, not a confirmation of what is running. A binding in `Observe` mode leaves out `isOnLatestRelease`, `plainTextSecretEnvVarCount`, `isImagePinned` and `imageRegistry`.

### Builds

`openchoreoBuildFactRetriever` reads the line's finished workflow runs. A run that failed validation before its workflow ran counts as failed.

| Fact                           | Type    | Description                                                   |
| ------------------------------ | ------- | ------------------------------------------------------------- |
| `openchoreoBuildLastSucceeded` | boolean | The newest finished build succeeded                           |
| `openchoreoBuildSuccessRate`   | float   | Share of the newest 20 finished builds that succeeded, 0 to 1 |

OpenChoreo deletes a run some time after it finishes (`ttlAfterCompletion`, one day in the sample workflows). Both facts are left out when no finished run is retained, as they are for components built outside OpenChoreo.

### Alerts and Incidents

`openchoreoAlertingFactRetriever` reports these facts for a Component's main line and for each ReleaseLine.

| Fact                                 | Type    | Description                                                                                                                                                                       |
| ------------------------------------ | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `openchoreoAlertingResolved`         | boolean | The component, and for a ReleaseLine the line, exists in OpenChoreo. When false, every other alerting fact is left out                                                            |
| `openchoreoConfiguredAlertRuleCount` | integer | Trait instances that create an `ObservabilityAlertRule`, counted over the Component's traits, the traits its component type embeds and, for a release line, the line's own traits |
| `openchoreoEnvironmentAlerts`        | set     | One entry per environment the line has an active release binding in, described below                                                                                              |
| `openchoreoAlertCountsResolved`      | boolean | Present, as true, only when every entry with observability holds all five counts and at least one entry has observability. Gate for the counts                                    |

Each entry of `openchoreoEnvironmentAlerts` has these fields. The counts cover the 30 days before each run.

| Field                               | Type    | Description                                                   |
| ----------------------------------- | ------- | ------------------------------------------------------------- |
| `environment`                       | string  | Environment name                                              |
| `isProduction`                      | boolean | The environment's `spec.isProduction`                         |
| `hasObservability`                  | boolean | An observer serves the environment through its data plane     |
| `alertsFiredLast30Days`             | integer | Alerts fired                                                  |
| `criticalAlertsLast30Days`          | integer | Alerts fired by a rule with `critical` severity               |
| `incidentsLast30Days`               | integer | Incidents triggered                                           |
| `openIncidentsLast30Days`           | integer | Incidents triggered that are still `active` or `acknowledged` |
| `unacknowledgedIncidentsLast30Days` | integer | Incidents triggered that are still `active`                   |

An incident triggered more than 30 days ago isn't counted, even while it is open. A Component's counts cover its main line only. The facts hold counts and nothing else, since everyone who can see the entity can read them.

## GitHub Facts

The GitHub collectors find a component's repository from its `backstage.io/source-location` annotation, then `github.com/project-slug`, and its branch from `openchoreo.io/branch`, where OpenChoreo records the build branch of a component or release line. Without a branch annotation they use the ref in the repository URL, else the default branch.

### Repository

`githubRepositoryFactRetriever` reports these facts for each Component and ReleaseLine. A release line that builds from another branch is judged on that branch.

| Fact                                 | Type    | Description                                                                                                           |
| ------------------------------------ | ------- | --------------------------------------------------------------------------------------------------------------------- |
| `githubRepositoryResolved`           | boolean | The entity names a GitHub repository and branch the portal can read. When false, every other fact is left out         |
| `githubIsArchived`                   | boolean | The repository is archived                                                                                            |
| `githubVisibility`                   | string  | `public`, `private` or `internal`                                                                                     |
| `githubDaysSinceLastPush`            | integer | Whole days since anything was pushed to the repository                                                                |
| `githubHasCodeowners`                | boolean | The branch has a `CODEOWNERS` file in `.github/`, the root or `docs/`                                                 |
| `githubHasSecurityPolicy`            | boolean | The branch has a `SECURITY.md` in `.github/`, the root or `docs/`, or the owner's public `.github` repository has one |
| `githubBranch`                       | string  | The branch evaluated                                                                                                  |
| `githubBranchProtected`              | boolean | The branch has classic branch protection or an active protecting ruleset                                              |
| `githubRequiresPullRequest`          | boolean | Changes must go through a pull request                                                                                |
| `githubRequiredApprovingReviewCount` | integer | Approving reviews required before merging                                                                             |
| `githubRequiresCodeOwnerReviews`     | boolean | Code owner review is required                                                                                         |
| `githubRequiresStatusChecks`         | boolean | Status checks must pass before merging                                                                                |
| `githubAllowsForcePushes`            | boolean | Force pushes to the branch are allowed                                                                                |
| `githubAllowsDeletions`              | boolean | The branch can be deleted                                                                                             |

A component whose source isn't on GitHub resolves to false the same way.

### Code Scanning

`githubCodeScanningFactRetriever` reads GitHub code scanning on the same branch as the repository collector, for each configured scanner. Only CodeQL is read by default. Each scanner adds six facts named after its id. For `codeql`:

| Fact                                                                | Type    | Description                                          |
| ------------------------------------------------------------------- | ------- | ---------------------------------------------------- |
| `githubCodeqlScanned`                                               | boolean | CodeQL uploaded an analysis for the branch           |
| `githubCodeqlOpenCriticalAlertCount`, `…High…`, `…Medium…`, `…Low…` | integer | Open alerts with each security severity              |
| `githubCodeqlOpenAlertCount`                                        | integer | All open alerts, with or without a security severity |

Two more facts cover every scanner:

| Fact                         | Type    | Description                                          |
| ---------------------------- | ------- | ---------------------------------------------------- |
| `githubCodeScanningResolved` | boolean | Code scanning could be read for the component        |
| `githubCodeScanners`         | set     | Ids of the scanners that ran, tested with `contains` |

A scanner that never ran on the branch reports `Scanned` false and null counts. One that ran and found nothing reports zeros. A check that needs the scanner to have run should read its `Scanned` fact, since `notEqual` on a null count passes.

To read other scanners that upload SARIF results to GitHub, such as Semgrep, list every scanner, CodeQL included, under `techInsights.github.codeScanning.tools` and raise `techInsights.github.codeScanning.schemaVersion` to 2 or more. The [GitHub collectors README](https://github.com/openchoreo/backstage-plugins/tree/main/plugins/tech-insights-backend-module-github#github-code-scanning) has the format and the rules for ids.

### Dependabot and Secret Scanning

`githubDependabotFactRetriever` and `githubSecretScanningFactRetriever` read the open alerts of each component's repository. GitHub lists these alerts for the whole repository, so unlike code scanning they don't depend on the branch.

| Fact                                     | Type    | Description                                                |
| ---------------------------------------- | ------- | ---------------------------------------------------------- |
| `githubDependabotResolved`               | boolean | The repository's Dependabot alerts could be read           |
| `githubDependabotOpenCriticalAlertCount` | integer | Open Dependabot alerts whose advisory severity is critical |
| `githubDependabotOpenHighAlertCount`     | integer | Open Dependabot alerts whose advisory severity is high     |
| `githubDependabotOpenAlertCount`         | integer | All open Dependabot alerts                                 |
| `githubSecretScanningResolved`           | boolean | The repository's secret scanning alerts could be read      |
| `githubSecretScanningOpenAlertCount`     | integer | All open secret scanning alerts. They have no severity     |

## When Facts Are Left Out

A check that reads a missing fact has no result, while a check that reads a null fact is evaluated. See [Missing and Null Facts](./check-rules.md#missing-and-null-facts).

| Retriever                                                            | Null                                                            | Left out                                                                                                                                                                                                                                                                                                                                                                             |
| -------------------------------------------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `openchoreoComponentTypeFactRetriever`                               | Every fact but the resolved one, when the type isn't found      | Nothing                                                                                                                                                                                                                                                                                                                                                                              |
| `openchoreoDeploymentFactRetriever`                                  | Every fact but the resolved one, when the component isn't found | Every fact, for Components OpenChoreo doesn't manage. `openchoreoEnvironmentDeployments` for a line with no active binding, or when the credentials can't see every binding of the component and every environment in its namespace. Entry fields whose source can't be read. `openchoreoReleasesResolved` when any release can't be read, including without `componentrelease:view` |
| `openchoreoBuildFactRetriever`                                       | Nothing                                                         | Both facts when no finished run is retained, or without `workflowrun:view`                                                                                                                                                                                                                                                                                                           |
| `openchoreoAlertingFactRetriever`                                    | Nothing                                                         | Every fact but the resolved one when it is false. The list for a line with no active binding, or when the credentials can't see every binding and environment. Counts an observer refuses, fails or can't answer within 10 seconds, and counts without `alerts:view` and `incidents:view`. `openchoreoAlertCountsResolved` whenever a count it covers is missing                     |
| `githubRepositoryFactRetriever`                                      | Nothing                                                         | Every fact but the resolved one when it is false. The file facts when the folders can't be listed, and protection settings the readable sources can't settle                                                                                                                                                                                                                         |
| `githubCodeScanningFactRetriever`                                    | Counts of a scanner that never ran                              | Every fact but the resolved one when it is false. Every fact for a repository on a host with no token or GitHub App                                                                                                                                                                                                                                                                  |
| `githubDependabotFactRetriever`, `githubSecretScanningFactRetriever` | Nothing                                                         | The counts when the resolved fact is false. Every fact for a repository on a host with no token or GitHub App                                                                                                                                                                                                                                                                        |

The OpenChoreo collectors check the service credentials' authorization profile before reporting a list. The API returns a list the caller can only partly see as a success with the visible items, so a hidden production environment would otherwise look like no environment at all. The collectors report `openchoreoEnvironmentDeployments` and `openchoreoEnvironmentAlerts` only when `releasebinding:view` on the component and `environment:view` on its namespace are granted with no CEL condition and no denial. `externalEndpointCount` needs `endpoint:view` and `endpointreleasebinding:view` on the project in the same way.

A GitHub server error skips the entity for that run, and the entity keeps its previous facts until they expire. A run of the repository, Dependabot or secret scanning collector that hits GitHub's rate limit stops, and the next run starts at the entity where it stopped.
