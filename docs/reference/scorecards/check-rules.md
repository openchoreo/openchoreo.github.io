---
title: Check Rules
description: The rule language of Scorecards checks, with conditions, operators, decorators, JSONPath paths into list facts and how missing and null facts are evaluated
---

# Check Rules

A Scorecards check's rule is a [json-rules-engine](https://github.com/CacheControl/json-rules-engine) condition tree, written as JSON in the check editor's **Rule** field. This page lists what the editor accepts. For writing and testing checks, see [Writing Checks](../../platform-engineer-guide/scorecards/writing-checks.mdx), and for the facts a rule can read, see [Facts](./facts.md).

## Rule Structure

The rule is an object with a `conditions` key. `conditions` holds one boolean condition, which nests other conditions down to leaf conditions on facts:

```json
{
  "conditions": {
    "all": [
      { "fact": "githubBranchProtected", "operator": "equal", "value": true },
      {
        "any": [
          {
            "fact": "githubRequiredApprovingReviewCount",
            "operator": "greaterThanInclusive",
            "value": 2
          },
          {
            "fact": "githubRequiresCodeOwnerReviews",
            "operator": "equal",
            "value": true
          }
        ]
      }
    ]
  }
}
```

| Key   | Holds                  | Passes when                   |
| ----- | ---------------------- | ----------------------------- |
| `all` | An array of conditions | Every condition passes        |
| `any` | An array of conditions | At least one condition passes |
| `not` | One condition          | The condition fails           |

Boolean conditions nest to any depth.

## Leaf Conditions

| Field      | Required | Description                                                                                              |
| ---------- | -------- | -------------------------------------------------------------------------------------------------------- |
| `fact`     | Yes      | The fact name, such as `githubBranchProtected`. Its collector must be selected under **Fact retrievers** |
| `operator` | Yes      | An operator, optionally prefixed with decorators, such as `everyFact:equal`                              |
| `value`    | Yes      | The value to compare against: a string, number, boolean, null or array                                   |
| `path`     | No       | A JSONPath expression that selects part of the fact before the comparison. See [Paths](#paths)           |

## Operators

These are json-rules-engine's built-in operators. Tech Insights adds no others.

| Operator               | Passes when                                        |
| ---------------------- | -------------------------------------------------- |
| `equal`                | The fact equals `value`                            |
| `notEqual`             | The fact doesn't equal `value`                     |
| `lessThan`             | The fact is less than `value`                      |
| `lessThanInclusive`    | The fact is at most `value`                        |
| `greaterThan`          | The fact is greater than `value`                   |
| `greaterThanInclusive` | The fact is at least `value`                       |
| `in`                   | The fact is one of the items in `value`, an array  |
| `notIn`                | The fact is none of the items in `value`, an array |
| `contains`             | The fact, an array, includes `value`               |
| `doesNotContain`       | The fact, an array, doesn't include `value`        |

Comparisons are strict, so `"1"` doesn't equal `1`. The four numeric operators fail when the fact can't be read as a number, and `contains` and `doesNotContain` fail when the fact isn't an array.

## Decorators

A decorator goes before an operator, separated by a colon, and changes how the operator is applied. Decorators stack from left to right, so `not:someFact:greaterThan` negates `someFact:greaterThan`.

| Decorator    | Effect                                                                                                                                             |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `not`        | Negates the operator                                                                                                                               |
| `someFact`   | The fact is an array, or what its path selects. At least one item must pass against `value`. Fails when nothing is selected                        |
| `everyFact`  | The fact is an array, or what its path selects. Every item must pass against `value`. An empty array passes, but a path that selects nothing fails |
| `someValue`  | `value` is an array. The fact must pass against at least one item                                                                                  |
| `everyValue` | `value` is an array. The fact must pass against every item                                                                                         |
| `swap`       | Compares `value` against the fact instead, so `swap:contains` passes when `value`, an array, includes the fact                                     |

`someFact` and `everyFact` fail when the fact, or what the path selects, isn't an array.

## Paths

List facts such as `openchoreoEnvironmentDeployments` and `openchoreoEnvironmentAlerts` hold one object per environment. A `path` selects values from them with JSONPath, as implemented by [jsonpath-plus](https://github.com/s3u/JSONPath), and the operator then judges what it selected. Pair a path that can select several values with `everyFact:` or `someFact:`.

| Path                                                             | Selects                                                            |
| ---------------------------------------------------------------- | ------------------------------------------------------------------ |
| `$[*].isReady`                                                   | `isReady` of every entry                                           |
| `$[?(@.isProduction)].isReady`                                   | `isReady` of every entry whose `isProduction` is true              |
| `$[?(!@.isProduction)].isReady`                                  | `isReady` of every entry whose `isProduction` is false or left out |
| `$[?(@.isProduction && @.hasObservability)].incidentsLast30Days` | The counts of production entries with observability                |
| `$[?(@.environment === 'staging')].isOnLatestRelease`            | `isOnLatestRelease` of the `staging` entry                         |
| `$[?(@.externalEndpointCount > 0)].environment`                  | The names of the environments with external endpoints              |

A filter (`?(…)`) or a wildcard (`*`) always gives an array, even of one value. A path that names a single element, such as `$[0].isReady`, gives the bare value, so judge it with a plain operator rather than `everyFact:`.

A path selects only the values that are there. An entry that leaves a field out contributes nothing, so `$[*].isImagePinned` covers only the environments that report it. The facts that can be left out, and the gate facts that guard against judging partial data, are listed in [Facts](./facts.md).

A path that selects nothing gives no value. `everyFact` and `someFact` then fail, and `not:someFact:…` passes. Use that to decide what a check does for a line with no matching environment, such as one that isn't deployed to production. The [Writing Checks](../../platform-engineer-guide/scorecards/writing-checks.mdx#passing-when-no-environment-matches) example wraps the condition in `any` with a fallback.

## Missing and Null Facts

Whether a fact is missing or null decides whether a check fails or has no result:

| The fact is                           | Result                                                                                                                                                                                                                                                                                                   |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Missing for the entity                | The whole check is skipped and has no result, whatever the rest of the rule says                                                                                                                                                                                                                         |
| `null`                                | The conditions are evaluated. `equal` with a non-null value, the numeric operators, `contains`, `doesNotContain` and `someFact`/`everyFact` fail. `notEqual` and `notIn` pass unless the value is or includes `null`, and `not`, as a condition or as the `not:` decorator, passes around one that fails |
| Present, but the path selects nothing | The condition gets no value. `everyFact` and `someFact` fail                                                                                                                                                                                                                                             |

Collectors report null for some facts and leave others out on purpose, so the same gap can fail one check and skip another. A check written with `notEqual`, `notIn` or `not` should also require a fact that tells a real value from null, such as the collector's `…Resolved` fact, or a `githubCodeqlScanned` fact before a count. [Facts](./facts.md) says which facts each collector sets to null and which it leaves out.

## Invalid Rules

The editor refuses to publish a rule with any of these problems, and a published check that develops one is left out of evaluation:

- The rule isn't an object, or has no `conditions` object.
- A boolean condition isn't an array (`all`, `any`) or a single condition (`not`).
- A leaf condition lacks `fact`, `operator` or `value`.
- An operator or decorator isn't one of those listed above.
- The rule reads a fact that none of the selected collectors reports.
- A collector listed under **Fact retrievers** has never registered with the portal.
