import type { SidebarsConfig } from "@docusaurus/plugin-content-docs";

// This runs in Node.js - Don't use client-side code here (browser APIs, JSX...)

/**
 * Creating a sidebar enables you to:
 - create an ordered group of docs
 - render a sidebar for each doc of that group
 - provide next/previous navigation

 The sidebars can be generated from the filesystem, or explicitly defined here.

 Create as many sidebars as you want.
 */
const sidebars: SidebarsConfig = {
  docsSidebar: [
    {
      type: "category",
      label: "Overview",
      collapsed: false,
      items: [
        {
          type: "doc",
          id: "overview/what-is-openchoreo",
          label: "What is OpenRiti",
        },
        {
          type: "doc",
          id: "overview/architecture",
          label: "Architecture",
        },
      ],
    },
    {
      type: "category",
      label: "Get Started",
      collapsed: false,
      link: {
        type: "generated-index",
        title: "Get Started",
        description:
          "Choose the Quick Start to try OpenRiti with just Docker, or install it on your own Kubernetes cluster",
      },
      items: [
        "getting-started/quick-start-guide",
        {
          type: "doc",
          id: "getting-started/try-it-out/on-k3d-locally",
          label: "Run Locally on K3d",
        },
        {
          type: "doc",
          id: "getting-started/try-it-out/on-your-environment",
          label: "Run in Your Environment",
        },
        {
          type: "doc",
          id: "getting-started/cli-installation",
          label: "CLI Installation",
        },
        "getting-started/deploy-and-explore",
        "getting-started/examples-catalog",
      ],
    },
    {
      type: "category",
      label: "Concepts",
      link: {
        type: "generated-index",
        title: "Concepts",
        description:
          "Understand the fundamental abstractions and relationships in OpenRiti",
      },
      items: [
        "concepts/developer-abstractions",
        "concepts/platform-abstractions",
        "concepts/runtime-model",
        "concepts/resource-relationships",
      ],
    },
    {
      type: "category",
      label: "Platform Engineer Guide",
      link: {
        type: "generated-index",
        title: "Platform Engineer Guide",
        description:
          "Setup, configuration, and governance for platform engineers",
      },
      items: [
        {
          type: "category",
          label: "Platform Setup",
          description:
            "Install, configure, and connect your OpenRiti infrastructure",
          items: [
            "platform-engineer-guide/deployment-topology",
            "platform-engineer-guide/production-sizing",
            "platform-engineer-guide/multi-cluster-connectivity",
            "platform-engineer-guide/cluster-gateway-ha",
            "platform-engineer-guide/air-gapped-installation",
            "platform-engineer-guide/external-ca-tls-setup",
            "platform-engineer-guide/namespace-management",
            "platform-engineer-guide/container-registry-configuration",
            "platform-engineer-guide/identity-configuration",
            "platform-engineer-guide/secret-management",
            "platform-engineer-guide/local-development-setup",
          ],
        },
        // Reference Architectures — hidden from the sidebar until reviewed.
        // The azure page stays reachable by direct URL (it is marked `unlisted`).
        // To publish: uncomment this category AND remove `unlisted: true` from
        // docs/platform-engineer-guide/reference-architectures/azure/index.mdx.
        // {
        //   type: "category",
        //   label: "Reference Architectures",
        //   description:
        //     "Per-cloud reference architectures mapping OpenChoreo planes to managed services",
        //   link: {
        //     type: "generated-index",
        //     slug: "/platform-engineer-guide/reference-architectures",
        //     title: "Reference Architectures",
        //     description:
        //       "Per-cloud reference architectures that map OpenChoreo's planes and dependencies to managed cloud services.",
        //   },
        //   items: [
        //     "platform-engineer-guide/reference-architectures/azure/index",
        //   ],
        // },
        {
          type: "category",
          label: "Developer Portal",
          description:
            "Configure the bundled Backstage portal, or install the OpenRiti plugins into your own Backstage app",
          link: {
            type: "doc",
            id: "platform-engineer-guide/backstage-plugins/overview",
          },
          items: [
            "platform-engineer-guide/backstage-configuration",
            "platform-engineer-guide/backstage-ownership",
            "platform-engineer-guide/backstage-scaffolder-templates",
            "platform-engineer-guide/backstage-plugins/migration-1.3-to-1.4",
            "platform-engineer-guide/backstage-plugins/migration-1.1-to-1.2",
            "platform-engineer-guide/backstage-plugins/installing-into-existing-backstage",
            "platform-engineer-guide/backstage-plugins/custom-portal",
            "platform-engineer-guide/backstage-plugins/feature-discovery",
            "platform-engineer-guide/backstage-plugins/catalog-sync",
            "platform-engineer-guide/backstage-plugins/entity-views",
            "platform-engineer-guide/backstage-plugins/theming",
            "platform-engineer-guide/backstage-plugins/permission-policy",
            "platform-engineer-guide/backstage-plugins/troubleshooting",
            "platform-engineer-guide/backstage-plugins/compatibility-matrix",
          ],
        },
        {
          type: "category",
          label: "Component Types & Traits",
          description:
            "Define and customize workload templates with schemas and CEL",
          items: [
            "platform-engineer-guide/component-types/overview",
            "platform-engineer-guide/component-types/templating-syntax",
            "platform-engineer-guide/component-types/schema-syntax",
            "platform-engineer-guide/component-types/patching-syntax",
            "platform-engineer-guide/component-types/validation-rules",
            "platform-engineer-guide/component-types/release-lines",
            "platform-engineer-guide/component-types/pod-rollouts",
          ],
        },
        {
          type: "category",
          label: "Resource Types",
          description:
            "Provision infrastructure for workloads with ResourceTypes and publish its outputs",
          items: [
            {
              type: "doc",
              id: "platform-engineer-guide/resource-use-cases",
              label: "Use Cases",
            },
            {
              type: "doc",
              id: "platform-engineer-guide/resource-types",
              label: "Authoring ResourceTypes",
            },
          ],
        },
        {
          type: "doc",
          id: "platform-engineer-guide/project-types",
          label: "Project Types",
        },
        {
          type: "category",
          label: "Workflows & CI",
          description:
            "Define workflows, configure build infrastructure, and manage CI pipelines",
          items: [
            "platform-engineer-guide/workflows/overview",
            "platform-engineer-guide/workflows/creating-workflows",
            "platform-engineer-guide/workflows/schema-syntax",
            "platform-engineer-guide/workflows/running-workflows",
            {
              type: "category",
              label: "CI",
              description:
                "Configure CI workflow governance, workload publishing, and build triggers",
              items: [
                "platform-engineer-guide/workflows/ci-governance",
                "platform-engineer-guide/workflows/workload-generation",
                "platform-engineer-guide/workflows/workflow-workload-configuration",
                "platform-engineer-guide/workflows/auto-build",
                "platform-engineer-guide/workflows/external-ci",
              ],
            },
          ],
        },
        {
          type: "category",
          label: "API Gateway",
          description: "Configure API gateway modules and topology",
          items: [
            "platform-engineer-guide/api-gateway/modules",
            "platform-engineer-guide/api-gateway/topology",
          ],
        },
        {
          type: "category",
          label: "Observability",
          description:
            "Logs, metrics, traces, alerting and insights from the observability plane",
          link: {
            type: "doc",
            id: "platform-engineer-guide/observability/overview",
          },
          items: [
            {
              type: "category",
              label: "Logs",
              link: {
                type: "doc",
                id: "platform-engineer-guide/observability/logs",
              },
              items: ["platform-engineer-guide/observability/platform-logs"],
            },
            "platform-engineer-guide/observability/metrics",
            {
              type: "category",
              label: "Traces",
              link: {
                type: "doc",
                id: "platform-engineer-guide/observability/traces",
              },
              items: [
                "platform-engineer-guide/observability/raw-trace-queries",
              ],
            },
            {
              type: "category",
              label: "Alerting",
              link: {
                type: "doc",
                id: "platform-engineer-guide/observability/alerting",
              },
              items: [
                "platform-engineer-guide/observability/notification-channels",
              ],
            },
            "platform-engineer-guide/observability/audit-logging",
            "platform-engineer-guide/observability/observer-external-idp",
            "platform-engineer-guide/observability/cost-insights",
            "platform-engineer-guide/observability/delivery-insights",
          ],
        },
        {
          type: "category",
          label: "Authorization & Access Control",
          description: "Configure roles and bindings for access control",
          items: [
            "platform-engineer-guide/authorization/overview",
            "platform-engineer-guide/authorization",
            {
              type: "doc",
              id: "platform-engineer-guide/authorization/custom-roles",
              label: "Custom Roles and Bindings",
            },
            {
              type: "doc",
              id: "platform-engineer-guide/authorization/conditions",
              label: "Conditions",
            },
          ],
        },
        {
          type: "category",
          label: "GitOps",
          description: "Manage platform resources with Git-based workflows",
          link: {
            type: "generated-index",
            title: "GitOps",
            description: "Manage platform resources with Git-based workflows",
          },
          items: [
            "platform-engineer-guide/gitops/overview",
            "platform-engineer-guide/gitops/using-flux-cd",
            {
              type: "category",
              label: "Automations",
              description:
                "Automate builds, releases, and promotions with GitOps workflows",
              link: {
                type: "generated-index",
                title: "Automations",
                description:
                  "Automate builds, releases, and promotions with GitOps workflows",
              },
              items: [
                "platform-engineer-guide/gitops/automations/build-and-release-workflows",
                "platform-engineer-guide/gitops/automations/bulk-promote",
              ],
            },
          ],
        },
        {
          type: "category",
          label: "Modules",
          description: "Extend OpenRiti with pluggable modules",
          items: [
            "platform-engineer-guide/modules/overview",
            {
              type: "category",
              label: "Building a Module",
              link: {
                type: "doc",
                id: "platform-engineer-guide/modules/building-a-module",
              },
              items: [
                "platform-engineer-guide/modules/observability-logging-adapter-api",
                "platform-engineer-guide/modules/observability-metrics-adapter-api",
                "platform-engineer-guide/modules/observability-tracing-adapter-api",
              ],
            },
          ],
        },
        {
          type: "category",
          label: "Operations & Maintenance",
          description: "CLI configuration, upgrades, and day-2 operations",
          items: [
            "platform-engineer-guide/cli-configuration",
            {
              type: "category",
              label: "Upgrades",
              description:
                "Upgrade policy and per-version upgrade guides for OpenRiti",
              link: {
                type: "generated-index",
                title: "Upgrades",
                description:
                  "Upgrade policy and per-version upgrade guides for OpenRiti",
              },
              items: [
                "platform-engineer-guide/upgrades/overview",
                "platform-engineer-guide/upgrades/v1.3-to-v1.4",
                "platform-engineer-guide/upgrades/v1.2-to-v1.3",
                "platform-engineer-guide/upgrades/v1.1-to-v1.2",
                "platform-engineer-guide/upgrades/v1.0-to-v1.1",
              ],
            },
            "platform-engineer-guide/cluster-agent-rbac",
            "platform-engineer-guide/post-quantum-cryptography",
            {
              type: "doc",
              id: "platform-engineer-guide/resource-tree-rules",
              label: "Resource Tree Rules",
            },
          ],
        },
      ],
    },
    {
      type: "category",
      label: "Developer Guide",
      link: {
        type: "generated-index",
        title: "Developer Guide",
        description: "Build, deploy, and operate applications on OpenRiti",
      },
      items: [
        {
          type: "category",
          label: "Projects and Components",
          description: "Create and manage projects and components",
          link: {
            type: "generated-index",
            title: "Projects and Components",
          },
          items: [
            "developer-guide/projects-and-components/overview",
            "developer-guide/projects-and-components/creating-a-project",
            "developer-guide/projects-and-components/creating-a-component",
          ],
        },
        {
          type: "category",
          label: "Define Your Workload",
          description:
            "Define containers, endpoints, and runtime configuration",
          link: {
            type: "generated-index",
            title: "Define Your Workload",
          },
          items: [
            "developer-guide/workload/overview",
            {
              type: "doc",
              id: "developer-guide/workload/descriptor",
              label: "Workload Descriptor",
            },
            {
              type: "doc",
              id: "developer-guide/dependencies/endpoints",
              label: "Endpoint Dependencies",
            },
            {
              type: "doc",
              id: "developer-guide/dependencies/resources",
              label: "Resource Dependencies",
            },
          ],
        },
        {
          type: "doc",
          id: "developer-guide/local-development",
          label: "Local Development",
        },
        {
          type: "category",
          label: "Build Your Code",
          description:
            "Configure CI builds, workload descriptors, and private repository access",
          link: {
            type: "generated-index",
            title: "Build Your Code",
          },
          items: [
            "developer-guide/workflows/ci/overview",
            "developer-guide/workflows/ci/auto-build",
            "developer-guide/workflows/ci/private-repository",
          ],
        },
        {
          type: "category",
          label: "Deploying Applications",
          description:
            "Deploy, promote, and manage applications across environments",
          link: {
            type: "generated-index",
            title: "Deploying Applications",
          },
          items: [
            "developer-guide/deploying-applications/overview",
            "developer-guide/deploying-applications/deploy-and-promote",
            "developer-guide/deploying-applications/project-releases",
            "developer-guide/deploying-applications/environment-overrides",
            "developer-guide/deploying-applications/release-lines",
          ],
        },
        {
          type: "category",
          label: "Monitor and Troubleshoot",
          description:
            "Logs, events, metrics, traces, alerts and incidents of your components",
          link: {
            type: "doc",
            id: "developer-guide/monitor-and-troubleshoot/overview",
          },
          items: [
            "developer-guide/monitor-and-troubleshoot/logs-and-events",
            "developer-guide/monitor-and-troubleshoot/metrics",
            "developer-guide/monitor-and-troubleshoot/traces",
            "developer-guide/monitor-and-troubleshoot/alerts-and-incidents",
            "developer-guide/monitor-and-troubleshoot/troubleshooting",
          ],
        },
      ],
    },
    {
      type: "category",
      label: "Tutorials",
      link: {
        type: "generated-index",
        title: "Tutorials",
        description: "End-to-end scenarios and hands-on walkthroughs",
      },
      items: [
        "tutorials/deploy-prebuilt-image",
        "tutorials/build-and-deploy-private",
        "tutorials/deploy-with-configurations",
        "tutorials/component-alerts-and-incidents",
        "tutorials/configure-budget-alert-and-cost-analysis",
        "tutorials/identify-and-fix-root-cause-with-sre-agent",
        "tutorials/maintain-provisioned-resources",
      ],
    },
    {
      type: "doc",
      id: "ecosystem/overview",
      label: "Ecosystem",
    },
    {
      type: "category",
      label: "Working with AI",
      link: {
        type: "generated-index",
        title: "Working with AI",
        description:
          "AI assistants, MCP servers, and built-in agents for OpenRiti",
      },
      items: [
        { type: "doc", id: "ai/overview", label: "Overview" },
        {
          type: "category",
          label: "MCP Servers",
          description: "Connect AI assistants to OpenRiti via MCP",
          items: ["ai/mcp-servers", "ai/mcp-prompt-scenarios"],
        },
        {
          type: "category",
          label: "Built-in Agents",
          description:
            "AI-powered agents for cost optimization, root cause analysis, and diagnostics",
          items: ["ai/finops-agent", "ai/sre-agent", "ai/portal-assistant"],
        },
      ],
    },
    {
      type: "category",
      label: "References",
      link: {
        type: "generated-index",
        title: "References",
        description:
          "API reference, CLI reference, Helm charts, CEL, and MCP servers",
      },
      items: [
        {
          type: "category",
          label: "Helm Charts",
          description: "Configuration reference for OpenRiti Helm charts",
          link: {
            type: "generated-index",
            title: "Helm Charts",
          },
          items: [
            "reference/helm/control-plane",
            "reference/helm/data-plane",
            "reference/helm/workflow-plane",
            "reference/helm/observability-plane",
          ],
        },
        {
          type: "category",
          label: "API Reference",
          description:
            "Kubernetes CRD specifications for all OpenRiti resources",
          link: {
            type: "generated-index",
            title: "API Reference",
          },
          items: [
            {
              type: "category",
              label: "Application Resources",
              description:
                "Define, configure, and build applications on the platform",
              link: {
                type: "generated-index",
                title: "Application Resources",
              },
              items: [
                {
                  type: "doc",
                  id: "reference/api/application/project",
                  label: "Project",
                },
                {
                  type: "doc",
                  id: "reference/api/application/component",
                  label: "Component",
                },
                {
                  type: "doc",
                  id: "reference/api/application/releaseline",
                  label: "ReleaseLine",
                },
                {
                  type: "doc",
                  id: "reference/api/application/workflowrun",
                  label: "WorkflowRun",
                },
                {
                  type: "doc",
                  id: "reference/api/application/workload",
                  label: "Workload",
                },
                {
                  type: "doc",
                  id: "reference/api/application/resource",
                  label: "Resource",
                },
              ],
            },
            {
              type: "category",
              label: "Platform Resources",
              description:
                "Platform engineer-managed resources for infrastructure, governance, and operations",
              link: {
                type: "generated-index",
                title: "Platform Resources",
              },
              items: [
                {
                  type: "category",
                  label: "Infrastructure",
                  description:
                    "Define where workloads, builds, and observability services run",
                  link: {
                    type: "generated-index",
                    title: "Infrastructure Resources",
                  },
                  items: [
                    {
                      type: "doc",
                      id: "reference/api/platform/dataplane",
                      label: "DataPlane",
                    },
                    {
                      type: "doc",
                      id: "reference/api/platform/clusterdataplane",
                      label: "ClusterDataPlane",
                    },
                    {
                      type: "doc",
                      id: "reference/api/platform/workflowplane",
                      label: "WorkflowPlane",
                    },
                    {
                      type: "doc",
                      id: "reference/api/platform/clusterworkflowplane",
                      label: "ClusterWorkflowPlane",
                    },
                    {
                      type: "doc",
                      id: "reference/api/platform/observabilityplane",
                      label: "ObservabilityPlane",
                    },
                    {
                      type: "doc",
                      id: "reference/api/platform/clusterobservabilityplane",
                      label: "ClusterObservabilityPlane",
                    },
                  ],
                },
                {
                  type: "category",
                  label: "Governance",
                  description:
                    "Templates and policies that shape how applications are built and deployed",
                  link: {
                    type: "generated-index",
                    title: "Governance Resources",
                  },
                  items: [
                    {
                      type: "doc",
                      id: "reference/api/platform/componenttype",
                      label: "ComponentType",
                    },
                    {
                      type: "doc",
                      id: "reference/api/platform/clustercomponenttype",
                      label: "ClusterComponentType",
                    },
                    {
                      type: "doc",
                      id: "reference/api/platform/trait",
                      label: "Trait",
                    },
                    {
                      type: "doc",
                      id: "reference/api/platform/clustertrait",
                      label: "ClusterTrait",
                    },
                    {
                      type: "doc",
                      id: "reference/api/platform/resourcetype",
                      label: "ResourceType",
                    },
                    {
                      type: "doc",
                      id: "reference/api/platform/clusterresourcetype",
                      label: "ClusterResourceType",
                    },
                    {
                      type: "doc",
                      id: "reference/api/platform/projecttype",
                      label: "ProjectType",
                    },
                    {
                      type: "doc",
                      id: "reference/api/platform/clusterprojecttype",
                      label: "ClusterProjectType",
                    },
                    {
                      type: "doc",
                      id: "reference/api/platform/workflow",
                      label: "Workflow",
                    },
                    {
                      type: "doc",
                      id: "reference/api/platform/clusterworkflow",
                      label: "ClusterWorkflow",
                    },
                    {
                      type: "doc",
                      id: "reference/api/platform/secretreference",
                      label: "SecretReference",
                    },
                  ],
                },
                {
                  type: "category",
                  label: "Deployment",
                  description:
                    "Control how applications are promoted and released across environments",
                  link: {
                    type: "generated-index",
                    title: "Deployment Resources",
                  },
                  items: [
                    {
                      type: "doc",
                      id: "reference/api/platform/deployment-pipeline",
                      label: "DeploymentPipeline",
                    },
                    {
                      type: "doc",
                      id: "reference/api/platform/environment",
                      label: "Environment",
                    },
                    {
                      type: "doc",
                      id: "reference/api/platform/releasebinding",
                      label: "ReleaseBinding",
                    },
                    {
                      type: "doc",
                      id: "reference/api/platform/resourcereleasebinding",
                      label: "ResourceReleaseBinding",
                    },
                    {
                      type: "doc",
                      id: "reference/api/platform/projectreleasebinding",
                      label: "ProjectReleaseBinding",
                    },
                  ],
                },
                {
                  type: "category",
                  label: "Observability",
                  description:
                    "Configure monitoring alerts and how teams get notified",
                  link: {
                    type: "generated-index",
                    title: "Observability Resources",
                  },
                  items: [
                    {
                      type: "doc",
                      id: "reference/api/platform/observabilityalertrule",
                      label: "ObservabilityAlertRule",
                    },
                    {
                      type: "doc",
                      id: "reference/api/platform/observabilityalertsnotificationchannel",
                      label: "ObservabilityAlertsNotificationChannel",
                    },
                  ],
                },
                {
                  type: "category",
                  label: "Authorization",
                  description:
                    "Control who can access and manage platform resources",
                  link: {
                    type: "generated-index",
                    title: "Authorization Resources",
                  },
                  items: [
                    {
                      type: "doc",
                      id: "reference/api/platform/authzrole",
                      label: "AuthzRole",
                    },
                    {
                      type: "doc",
                      id: "reference/api/platform/clusterauthzrole",
                      label: "ClusterAuthzRole",
                    },
                    {
                      type: "doc",
                      id: "reference/api/platform/authzrolebinding",
                      label: "AuthzRoleBinding",
                    },
                    {
                      type: "doc",
                      id: "reference/api/platform/clusterauthzrolebinding",
                      label: "ClusterAuthzRoleBinding",
                    },
                  ],
                },
              ],
            },
            {
              type: "category",
              label: "Runtime Resources",
              description:
                "Controller-managed resources for releases and deployments",
              link: {
                type: "generated-index",
                title: "Runtime Resources",
              },
              items: [
                {
                  type: "doc",
                  id: "reference/api/runtime/componentrelease",
                  label: "ComponentRelease",
                },
                {
                  type: "doc",
                  id: "reference/api/runtime/resourcerelease",
                  label: "ResourceRelease",
                },
                {
                  type: "doc",
                  id: "reference/api/runtime/projectrelease",
                  label: "ProjectRelease",
                },
                {
                  type: "doc",
                  id: "reference/api/runtime/renderedrelease",
                  label: "RenderedRelease",
                },
              ],
            },
          ],
        },
        {
          type: "category",
          label: "CEL Reference",
          description:
            "Context variables, built-in functions, and configuration helpers for CEL expressions",
          link: {
            type: "generated-index",
            title: "CEL Reference",
          },
          items: [
            {
              type: "doc",
              id: "reference/cel/context-variables",
              label: "Context Variables",
            },
            {
              type: "doc",
              id: "reference/cel/built-in-functions",
              label: "Built-in Functions",
            },
            {
              type: "doc",
              id: "reference/cel/helper-functions",
              label: "Helper Functions",
            },
          ],
        },
        { type: "doc", id: "reference/mcp-servers", label: "MCP Servers" },
        { type: "doc", id: "reference/cli-reference", label: "CLI Reference" },
      ],
    },
    {
      type: "doc",
      id: "releases/release-and-support-process",
      label: "Releases",
    },
    {
      type: "doc",
      id: "changelog",
      label: "Changelog",
    },
    {
      type: "doc",
      id: "reference/faq",
      label: "FAQ",
    },
    // {
    //   type: 'category',
    //   label: 'Contributor Guide',
    //   items: [],
    // },
  ],
};

export default sidebars;
