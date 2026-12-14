# SANDBOX ONLY — BLUEPRINT ARTIFACT. Apply requires the sandbox org owner's
# explicit approval; `terraform plan` output is itself a useful decision-
# session artifact. Schema verified against the integrations/github provider
# docs on 2026-12-14 (see ../15-maintenance-and-sources.md).
#
# Why Terraform as the end-state: the ruleset definition lives in a repo that
# is itself ruleset-protected, so changes to the controls get the same PR
# review the controls enforce (11-security-and-governance.md).

terraform {
  required_providers {
    github = {
      source  = "integrations/github"
      version = "~> 6.0"
    }
  }
}

provider "github" {
  owner = "YOUR-ORG" # sandbox org only; auth via GITHUB_TOKEN env var — never hardcode credentials
}

resource "github_repository_ruleset" "default_branch_baseline" {
  name        = "default-branch-baseline"
  repository  = "YOUR-REPO"
  target      = "branch"
  enforcement = "evaluate" # Default rollout (D9): evaluate first, flip to "active" after insights review

  conditions {
    ref_name {
      include = ["~DEFAULT_BRANCH"]
      exclude = []
    }
  }

  # D10 Default is an EMPTY bypass list. The block below is the shape of the
  # single break-glass exception if the customer decides to grant one:
  # a named team, PR-only mode, with expiry + review governed per doc 11.
  # bypass_actors {
  #   actor_id    = 1234567        # team id in YOUR-ORG
  #   actor_type  = "Team"
  #   bypass_mode = "pull_request" # never "always" for break-glass
  # }

  rules {
    deletion         = true # D6
    non_fast_forward = true # D5 — the force-push block

    pull_request {
      required_approving_review_count   = 1     # D2 Default; 2 for critical tier
      require_code_owner_review         = false # D3 — enable only after CODEOWNERS hygiene
      dismiss_stale_reviews_on_push     = true
      require_last_push_approval        = false
      required_review_thread_resolution = false
    }

    required_status_checks {
      strict_required_status_checks_policy = false # D4 trade-off: strict = up-to-date branch required
      required_check {
        context = "ci/YOUR-ORG-build" # replace with the customer's real check context
        # integration_id = 0          # pin the producing app so the context can't be spoofed
      }
    }
  }
}
