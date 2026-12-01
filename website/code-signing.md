---
title: Code signing policy
outline: false
---

# Code signing policy

Free code signing provided by [SignPath.io](https://about.signpath.io), certificate by [SignPath Foundation](https://signpath.org).

## What is signed

Only the Windows installer `CraftLover-GRBL-Setup.exe` published on the [GitHub releases page](https://github.com/craft-lover-lab/craftlover-grbl/releases) is signed. It is built from the public source code in [craft-lover-lab/craftlover-grbl](https://github.com/craft-lover-lab/craftlover-grbl) by GitHub Actions ([release workflow](https://github.com/craft-lover-lab/craftlover-grbl/blob/master/.github/workflows/release.yml)) on GitHub-hosted runners. Nothing built on a personal computer is signed.

## Team roles

| Role | Who |
|---|---|
| Committers and reviewers | [Members of the craft-lover-lab organisation](https://github.com/orgs/craft-lover-lab/people) |
| Approvers | [Owners of the craft-lover-lab organisation](https://github.com/orgs/craft-lover-lab/people?query=role%3Aowner) |

- Every change from outside the team is reviewed by a team member before it is merged.
- Every signing request is approved by hand by an approver.
- All team members use multi-factor authentication for GitHub and SignPath.

## Privacy

This program will not transfer any information to other networked systems unless specifically requested by the user or the person installing or operating it, with one exception that is disclosed and can be switched off: the update check, which asks GitHub for the latest version when the app starts. See the [privacy policy](./privacy).
