# Secret values go from here straight to Secret Manager. "Ephemeral" and "write-only" keep them out
# of the plan and the state file. Raise secrets_version to replace them.

ephemeral "random_password" "made_here" {
  for_each = toset(["better-auth-secret", "proxy-secret"])

  length  = 48
  special = false
}

locals {
  secrets = {
    BETTER_AUTH_SECRET = "better-auth-secret"
    PROXY_SECRET       = "proxy-secret"
    DATABASE_URL       = "database-url"
    SMTP_URL           = "smtp-url"
  }
}

resource "google_secret_manager_secret" "this" {
  for_each = toset(values(local.secrets))

  secret_id = "mizan-${each.key}"
  replication {
    auto {}
  }

  depends_on = [google_project_service.used]
}

resource "google_secret_manager_secret_version" "this" {
  for_each = google_secret_manager_secret.this

  secret = each.value.id
  secret_data_wo = lookup(
    { "database-url" = var.database_url, "smtp-url" = var.smtp_url },
    each.key,
    try(ephemeral.random_password.made_here[each.key].result, null),
  )
  secret_data_wo_version = var.secrets_version
}

# The API reads every secret. The two Next.js apps only read the one they share with it.
resource "google_service_account" "run" {
  for_each = toset(["api", "next"])

  account_id = "mizan-${each.key}"
}

resource "google_secret_manager_secret_iam_member" "api" {
  for_each = google_secret_manager_secret.this

  secret_id = each.value.id
  role      = "roles/secretmanager.secretAccessor"
  member    = google_service_account.run["api"].member
}

resource "google_secret_manager_secret_iam_member" "next" {
  secret_id = google_secret_manager_secret.this["proxy-secret"].id
  role      = "roles/secretmanager.secretAccessor"
  member    = google_service_account.run["next"].member
}
