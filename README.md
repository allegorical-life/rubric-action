# Allegorical Life rubric: GitHub Action

Reports the tier and depth label for a score file you keep in your repository, using the [Allegorical Life rubric](https://allegoricallife.org/rubric). The result goes to the job summary and to step outputs.

> **You supply the judgments; the Action does the arithmetic.** The rubric is human judgment on ten dimensions (0 to 3) and cannot be measured automatically. It is an illustrative, unvalidated rubric from a non-peer-reviewed preprint, so scores are judgments, not measurements. Every report says so.

**By default it only reports.** It fails a build only if you set `fail-on-tier`.

## Use

1. Create a score file, for example with `npx @allegoricallife/cli init` (see the [CLI docs](https://allegoricallife.org/developers)).
2. Add the Action:

```yaml
name: rubric
on: [pull_request]
permissions:
  contents: read
jobs:
  rubric:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: allegorical-life/rubric-action@v1
        with:
          file: allegorical-life.json
```

To fail the build when the tier is 3A or worse, add `fail-on-tier: 3A`.

## Inputs

| Input | Default | Meaning |
|---|---|---|
| `file` | `allegorical-life.json` | Score file (schema `allegorical-life.score/1`) |
| `fail-on-tier` | none | Fail if the tier is this or more severe: `1`, `2`, `3A`, `3B`, `4` |
| `rubric-version` | the file's, else `1.3.1` | Score under `1.3.1` or `1.2` |
| `cli-version` | pinned (`0.1.0`) | Version of `@allegoricallife/cli` to run |

## Outputs

`tier`, `tier-name`, `horizontal`, `vertical`, `depth-label` (empty without a depth reading), `rubric-version`, `link` (an allegoricallife.org share link).

```yaml
      - id: rubric
        uses: allegorical-life/rubric-action@v1
      - run: echo "Tier ${{ steps.rubric.outputs.tier }}, depth ${{ steps.rubric.outputs.depth-label }}"
```

## Notes

- The Action installs the pinned `@allegoricallife/cli` from npm at run time, so the runner needs network access to the npm registry.
- Pin the Action to a full commit SHA if your policy requires it.
- The experimental depth reading never changes the tier.
- Scores made under rubric 1.2 stay labeled 1.2.

## License

MIT for the code. The rubric text and paper are CC BY 4.0.
