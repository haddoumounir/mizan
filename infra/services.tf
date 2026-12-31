# The API and, next to it, the forecast service: only the API can reach that one, on localhost.
resource "google_cloud_run_v2_service" "api" {
  name                = "mizan-api"
  location            = var.region
  deletion_protection = false

  template {
    service_account = google_service_account.run["api"].email
    scaling { max_instance_count = 2 }

    containers {
      name  = "api"
      image = format(local.images, "api")
      ports { container_port = 4100 }
      resources { limits = { cpu = "1", memory = "512Mi" } }

      dynamic "env" {
        for_each = {
          WEB_URL      = local.urls.web
          ADMIN_URL    = local.urls.admin
          EMAIL_FROM   = var.email_from
          FORECAST_URL = "http://127.0.0.1:4200"
        }
        content {
          name  = env.key
          value = env.value
        }
      }
      dynamic "env" {
        for_each = local.secrets
        content {
          name = env.key
          value_source {
            secret_key_ref {
              secret  = google_secret_manager_secret.this[env.value].secret_id
              version = "latest"
            }
          }
        }
      }
      startup_probe {
        tcp_socket { port = 4100 }
        period_seconds    = 1
        failure_threshold = 30
      }
    }

    containers {
      name  = "forecast"
      image = format(local.images, "forecast")
      resources { limits = { cpu = "1", memory = "512Mi" } }
    }
  }

  depends_on = [
    google_secret_manager_secret_version.this,
    google_secret_manager_secret_iam_member.api,
  ]
}

resource "google_cloud_run_v2_service" "next" {
  for_each = toset(["web", "admin"])

  name                = "mizan-${each.key}"
  location            = var.region
  deletion_protection = false

  template {
    service_account = google_service_account.run["next"].email
    scaling { max_instance_count = 2 }

    containers {
      image = format(local.images, each.key)
      ports { container_port = 3000 }
      resources { limits = { cpu = "1", memory = "512Mi" } }

      env {
        name  = "API_URL"
        value = local.urls.api
      }
      env {
        name = "PROXY_SECRET"
        value_source {
          secret_key_ref {
            secret  = google_secret_manager_secret.this["proxy-secret"].secret_id
            version = "latest"
          }
        }
      }
    }
  }

  depends_on = [
    google_secret_manager_secret_version.this,
    google_secret_manager_secret_iam_member.next,
  ]
}

# Everyone may open them: signing in is Mizan's own work, and the API checks every request.
resource "google_cloud_run_v2_service_iam_member" "public" {
  for_each = merge(google_cloud_run_v2_service.next, { api = google_cloud_run_v2_service.api })

  name     = each.value.name
  location = var.region
  role     = "roles/run.invoker"
  member   = "allUsers"
}

# Run it before each new version: `gcloud run jobs execute mizan-migrate --wait`.
resource "google_cloud_run_v2_job" "migrate" {
  name                = "mizan-migrate"
  location            = var.region
  deletion_protection = false

  template {
    template {
      service_account = google_service_account.run["api"].email
      max_retries     = 0

      containers {
        image   = format(local.images, "api")
        command = ["node", "apps/api/dist/migrate.js"]
        env {
          name = "DATABASE_URL"
          value_source {
            secret_key_ref {
              secret  = google_secret_manager_secret.this["database-url"].secret_id
              version = "latest"
            }
          }
        }
      }
    }
  }

  depends_on = [
    google_secret_manager_secret_version.this,
    google_secret_manager_secret_iam_member.api,
  ]
}
