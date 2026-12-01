---
title: Scorecards
description: Read your component's Scorecards tab, what its tier means, why a check has no result, and how release lines are scored
---

# Scorecards

The **Scorecards** tab on a component's page in the portal grades the component against checks your platform team publishes. A check might ask whether the build branch is protected, whether every production deployment is ready, or whether the image is pinned to a version. Each failing check comes with how to pass it.

Scorecards is an alpha feature and on by default. If the tab says Scorecards is turned off, your platform team has disabled it for the portal.

## Reading the Tab

The tab shows the component's tier, how many of its checks pass, and the checks grouped by category, such as Security or Reliability. Expand a check to see how to pass it and any reference links your platform team added.

The tiers run Stone, Bronze, Silver, Gold. Every check belongs to Bronze, Silver or Gold. When all of a component's checks pass, it reaches the highest tier among them. When a check fails, the component sits just below the lowest tier with a failing check, so a single failing Bronze check keeps it at Stone however many Gold checks pass. To move up a tier, fix the failing checks of the lowest tier first.

Projects and namespaces have a Scorecards tab too. Their tier combines the checks of every component in them, so one component that fails a Bronze check holds its whole project at Stone.

Checks read facts that the portal collects on a schedule, every 15 minutes to once a day depending on the source. After you fix something, the check changes on the next collection, not straight away.

## When a Check Has No Result

A check only shows on the tab once it has a result for your component. A check has no result, and doesn't count towards the tier, when the facts it needs weren't collected for the component. For example, a GitHub check has no result for a component whose repository the portal can't read, and a production check has no result for a component that isn't deployed anywhere yet. If a check you expect is missing, ask your platform team.

## Release Lines

Each [release line](./deploying-applications/release-lines.md) of a component is scored on its own, judged on its own builds, deployments and branch. The tab lists the component's main line first, then each release line with its own tier. A release line never lowers the component's tier, and the component's tier says nothing about its lines.

## Who Changes the Checks

Checks are written and published by platform engineers, with the `scorecards:manage` action. If a check doesn't fit your component, or its advice is unclear, raise it with your platform team. The Scorecards page in the sidebar, which shows scores across the whole portal, needs the `scorecards:view` action. Without it the page tells you so, and each component's own scorecard stays on its page.
