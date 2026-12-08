# OpenRiti Documentation & Website

This repository contains the source code for the [OpenRiti documentation website](https://openchoreo.dev), built with [Docusaurus](https://docusaurus.io/).

OpenRiti (formerly OpenChoreo) is an open-source, self-hostable internal developer platform to run your apps, infrastructure resources and AI agents on Kubernetes.

The rename is still in progress: the source repositories, CLI, Helm charts, the `openchoreo.dev` API group and the website domain keep the `openchoreo` name for now.

## Prerequisites

- **Node.js** version 20.0 or above
- **npm** (comes with Node.js)

## Installation

```bash
npm install
```

## Local Development

```bash
npm run start
```

This command starts a local development server and opens a browser window. Most changes are reflected live without having to restart the server.

The site will be available at `http://localhost:3000`

## Build

```bash
npm run build
```

This command generates static content into the `build` directory and can be served using any static contents hosting service.

## Project Structure

```
├── blog/                 # Blog posts
├── docs/                 # Current documentation (next version)
├── versioned_docs/       # Documentation for released versions
│   └── version-v1.3.x/   # Docs for v1.3.x releases
├── versioned_sidebars/   # Sidebar configs for each version
├── versions.json         # List of documentation versions
├── src/                  # React components and custom pages
│   ├── components/       # Reusable React components
│   ├── css/              # Custom styles
│   └── pages/            # Custom pages (homepage, etc.)
├── plugins/              # Custom Docusaurus plugins
├── scripts/              # Versioning and docs generation scripts
├── static/               # Static assets
├── docusaurus.config.ts  # Main configuration file
├── sidebars.ts           # Sidebar navigation structure
└── package.json          # Dependencies and scripts
```

## Writing Documentation

### Adding a New Documentation Page

1. Create a new Markdown file in the appropriate `docs/` subdirectory
2. Add front matter at the beginning of the file:
   ```markdown
   ---
   title: Your Page Title
   ---
   ```
3. Write your content using Markdown or MDX
4. Update `sidebars.ts` to include your page in the navigation

### Linking to Other Docs

When linking to other documentation pages, use relative file paths with the `.md` extension:

```markdown
[Link to another page](../concepts/developer-abstractions.md)
```

This approach ensures links work on GitHub, in Markdown editors, and with Docusaurus versioning.

## Documentation Versioning

OpenRiti documentation uses versioning to maintain docs for different releases. We version by minor releases (e.g., v1.3.x, v1.4.x); patch releases share the docs of their minor version.

### Creating a New Version

When releasing a new minor version (e.g., v1.4.0):

1. **Create the documentation version**:

   ```bash
   npm run docusaurus docs:version v1.4.x
   ```

   This will:
   - Copy the current `docs/` folder to `versioned_docs/version-v1.4.x/`
   - Create `versioned_sidebars/version-v1.4.x-sidebars.json`
   - Add the version to `versions.json`

2. **Update version constants** in the newly created `versioned_docs/version-v1.4.x/_constants.mdx` (`dockerTag`, `githubRef`, `helmChart` and the module versions) so they point at the release.

3. **Initiate the next version's upgrade guide**:

   ```bash
   npm run docs:init-upgrade-guide
   ```

   `docs/` now represents the next unreleased minor, so it needs the upgrade
   guide describing how to reach it. This reads the version just created from
   `versions.json`, computes the next minor, and scaffolds
   `docs/platform-engineer-guide/upgrades/v<released>-to-v<next>.mdx` (wiring it
   into the sidebar and the upgrades overview). Fill in the breaking changes for
   the upcoming release as you develop it. Pass a target explicitly to override
   the computed version, e.g. `npm run docs:init-upgrade-guide v1.6`.

   This step runs only for normal minor releases (`vX.Y.x`). For milestone or rc
   pre-releases (e.g. `v1.4.0-m.1`, `v1.4.0-rc.1`) it does nothing, so a new
   upgrade guide is created only when the stable minor is cut.

### Updating Versioned Documentation

To update documentation for a specific version:

1. **For the current development version**: Edit files in the `docs/` folder
2. **For a released version** (e.g., v1.3.x): Edit files in `versioned_docs/version-v1.3.x/`

### Removing Old Versions

We keep only the **latest 4 versions** to reduce repo size and build times. After creating a new version, run the cleanup script to remove older versions:

1. **Run the cleanup script**:

   ```bash
   ./scripts/clean-versions.sh
   ```

   This will remove old `versioned_docs/` directories, `versioned_sidebars/` files, and update `versions.json`, keeping only the latest 4 versions.

2. **Manually update `docusaurus.config.ts`**: Remove the old version entries from the `versions` map in the `docs` preset configuration.

### Version Strategy

- **Current (`docs/`)**: Next unreleased minor version documentation
- **Versioned (`versioned_docs/version-vX.Y.x/`)**: Frozen documentation for released versions
- **Patch releases** (e.g., v1.3.1, v1.3.2): Update the corresponding minor version docs (v1.3.x) if needed

## Deployment

The site automatically deploys to GitHub Pages when changes are pushed to the main branch via GitHub Actions.

## Contributing

We welcome contributions to improve the OpenRiti documentation!

### How to Contribute

1. Fork the repository
2. Create a feature branch (`git checkout -b <your-improvement>`)
3. Make your changes
4. Format your changes: `npm run format`
5. Test locally with `npm run start`
6. Build to check for errors: `npm run build`
7. Commit your changes with a descriptive message
8. Push to your fork (`git push origin <your-improvement>`)
9. Create a Pull Request with a clear description of your changes

## Links

- [OpenRiti Main Repository](https://github.com/openchoreo/openchoreo)
- [OpenRiti Website](https://openchoreo.dev)
- [CNCF Slack (#openchoreo)](https://slack.cncf.io/)
- [GitHub Discussions](https://github.com/openchoreo/openchoreo/discussions)
