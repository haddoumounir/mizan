variable "project" {
  description = "The Google Cloud project, with billing turned on"
  type        = string
}

variable "region" {
  type    = string
  default = "europe-west1"
}

variable "image_tag" {
  description = "The version to run, such as a commit. Its four images must be in the registry"
  type        = string
}

variable "email_from" {
  type    = string
  default = "Mizan <mizan@localhost>"
}

variable "database_url" {
  description = "Postgres, for example on Neon. Set it as TF_VAR_database_url"
  type        = string
  sensitive   = true
  ephemeral   = true
}

variable "smtp_url" {
  description = "Where emails are sent. Set it as TF_VAR_smtp_url"
  type        = string
  sensitive   = true
  ephemeral   = true
}

variable "secrets_version" {
  description = "Raise it by one to store new secret values"
  type        = number
  default     = 1
}

output "urls" {
  value = local.urls
}

output "images" {
  description = "Where to push the images"
  value       = google_artifact_registry_repository.images.registry_uri
}
