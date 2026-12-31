# Mizan on Google Cloud: four containers on Cloud Run, their images and their secrets.
# The database stays outside (Neon), so nothing here costs money while nobody visits.

terraform {
  required_version = ">= 1.11"
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 7.0"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.7"
    }
  }
}

provider "google" {
  project = var.project
  region  = var.region
}

data "google_project" "this" {}

locals {
  images = "${google_artifact_registry_repository.images.registry_uri}/%s:${var.image_tag}"
  # Known before the services exist, so web and API can each be told where the other one is.
  urls = {
    for name in ["web", "admin", "api"] :
    name => "https://mizan-${name}-${data.google_project.this.number}.${var.region}.run.app"
  }
}

resource "google_project_service" "used" {
  for_each = toset(["run", "artifactregistry", "secretmanager", "iam"])

  service            = "${each.key}.googleapis.com"
  disable_on_destroy = false
}

resource "google_artifact_registry_repository" "images" {
  repository_id = "mizan"
  format        = "DOCKER"

  cleanup_policies {
    id     = "keep-recent"
    action = "KEEP"
    most_recent_versions { keep_count = 3 }
  }
  cleanup_policies {
    id     = "delete-old"
    action = "DELETE"
    condition { older_than = "1d" }
  }

  depends_on = [google_project_service.used]
}
