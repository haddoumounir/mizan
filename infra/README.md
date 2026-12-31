# Google Cloud

Terraform for the whole of Mizan on Cloud Run. **It has been checked with `terraform validate` and
never applied:** the live site runs on Vercel.

```mermaid
flowchart LR
  person(["Visitor"]) --> web["mizan-web"] & admin["mizan-admin"]
  web & admin --> api
  subgraph service["mizan-api"]
    api["API"] -- "localhost" --> forecast["Forecast"]
  end
  api --> db[("Postgres, outside")]
  job["mizan-migrate, a job"] --> db
```

- **Cloud Run, not Kubernetes.** Four small containers that can sleep do not need a cluster.
- **The forecast has no address of its own.** It runs next to the API, which reaches it on localhost.
- **Two accounts.** The web and admin apps can read one secret, the API all of them.
- **No secret in the state file.** Values are passed on with write-only arguments, and two of them are
  made by Terraform and never shown.

## Use it

You need a project with billing, `gcloud auth application-default login`, and Terraform 1.11 or newer.
Keep the state somewhere shared, such as a bucket, before more than one person uses it.

```bash
export TF_VAR_project=my-project TF_VAR_image_tag=$(git rev-parse HEAD)
export TF_VAR_database_url=... TF_VAR_smtp_url=...
terraform init
terraform apply -target=google_artifact_registry_repository.images
```

Build the four images in `deploy/` and push them as `api`, `forecast`, `web` and `admin` with that tag
to the address in `terraform output images`. Then:

```bash
terraform apply
gcloud run jobs execute mizan-migrate --region europe-west1 --wait
```

Raising `secrets_version` makes new secrets, which signs everybody out.
