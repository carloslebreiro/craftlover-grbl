# Releases and code signing

## Publishing a release

1. Bump `version` in `package.json`.
2. Write the release notes in English: `release-notes/v<version>.md`. End them with a link to the
   [code signing policy](https://clgrbl.craftlover.shop/code-signing).
3. Commit and push `master`.
4. `npm run release` checks all of this and pushes the tag `v<version>`.
5. GitHub Actions (`.github/workflows/release.yml`) builds the installer on a GitHub-hosted Windows
   runner, has it signed by SignPath (see below), updates `latest.yml` and the block map for the
   signed file (`scripts/update-feed.mjs`) and publishes the GitHub Release.
6. With signing switched on, the build waits (up to one hour) until an approver approves the signing
   request on signpath.io.

To test a build without publishing: Actions → Release → Run workflow. The installer is kept as a
build artifact.

## SignPath Foundation (free code signing for open-source projects)

Conditions: https://signpath.org/terms · Apply: https://signpath.org/apply

Before applying:

- Every team member has two-factor authentication on GitHub (and later on SignPath).
- The website has the code signing policy page: https://clgrbl.craftlover.shop/code-signing
- The installer shows the privacy notice during installation (`build/installer-license.txt`).

After the project is accepted, on signpath.io:

1. Add the **GitHub.com** trusted build system to the organisation and link it to the project.
2. Project `craftlover-grbl`: paste `signpath/artifact-configuration.xml` as the artifact
   configuration (it is the default one).
3. Signing policy for releases (SignPath creates it; usually `release-signing`), with manual approval.
4. Create an API token for a user with *submitter* rights on that project and policy.

On GitHub (repository → Settings → Secrets and variables → Actions):

| Kind | Name | Value |
|---|---|---|
| Secret | `SIGNPATH_API_TOKEN` | the API token |
| Variable | `SIGNPATH_ORGANIZATION_ID` | the organisation id (a GUID) |
| Variable | `SIGNPATH_PROJECT_SLUG` | `craftlover-grbl` |
| Variable | `SIGNPATH_SIGNING_POLICY_SLUG` | `release-signing` |

As soon as `SIGNPATH_ORGANIZATION_ID` exists, the release workflow signs every release.
