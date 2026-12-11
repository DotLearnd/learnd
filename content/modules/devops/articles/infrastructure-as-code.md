---
title: Infrastructure as code with Terraform
summary: Why infrastructure belongs in code, how Terraform's plan and apply work, what state is and how to store it safely, how to structure modules and environments, and how to detect and fix drift.
level: intermediate
minutes: 14
---
Clicking through a cloud console works for one server. It does not work for three environments, forty services and a team of ten, because nobody can remember what was clicked, review it, or rebuild it after a disaster. Infrastructure as code (IaC) fixes that, and Terraform is the tool most interviewers ask about. After this article you can explain declarative IaC, walk through `init`, `plan` and `apply`, describe what Terraform state is and why remote state with locking matters, structure reusable modules and separate environments, and handle drift and imports.

## Why infrastructure as code

Writing infrastructure as code files in Git gives you:

- **Repeatability**: dev, staging and production built from the same definitions, so they actually match.
- **Review**: infrastructure changes go through pull requests like application code. A reviewer sees "this opens port 22 to the world" before it happens.
- **History and rollback**: Git shows who changed what and why.
- **Disaster recovery**: rebuild an environment from code instead of from memory.
- **Automation**: changes are applied by a pipeline, not by someone with admin rights on a Friday evening.

### Declarative versus imperative

An **imperative** script says *how*: "create a VM; if it exists, skip; then attach a disk". You must handle every existing state yourself. A **declarative** tool lets you say *what*: "there should be one VM of this size with this disk". The tool compares that with reality and works out the steps. Terraform, CloudFormation, Azure Bicep and Kubernetes manifests are declarative. Pulumi and AWS CDK let you write in general-purpose languages but still produce a declarative desired state underneath.

**Provisioning** tools (Terraform) create infrastructure: networks, VMs, databases, DNS records. **Configuration management** tools (Ansible, Chef, Puppet) configure software inside servers. With containers and immutable images, much of the second job has moved into Dockerfiles and image builds.

## Terraform basics

Terraform configuration is written in **HCL** in `.tf` files. The main building blocks:

- **Providers**: plugins that talk to an API (AWS, Azure, Google Cloud, Kubernetes, Cloudflare, GitHub and hundreds more).
- **Resources**: things to create and manage.
- **Data sources**: read existing things you do not manage, such as the latest machine image.
- **Variables** (inputs), **outputs** (values to expose) and **locals** (computed names).

```text
terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"            # any 6.x version, not 7.0
    }
  }
}

provider "aws" {
  region = var.region
}

variable "region" {
  type    = string
  default = "ap-south-1"
}

variable "env" {
  type = string
}

resource "aws_s3_bucket" "invoices" {
  bucket = "shop-invoices-${var.env}"
  tags = {
    env   = var.env
    owner = "payments-team"
  }
}

resource "aws_s3_bucket_versioning" "invoices" {
  bucket = aws_s3_bucket.invoices.id  # a reference: Terraform creates the bucket first
  versioning_configuration {
    status = "Enabled"
  }
}

output "bucket_name" {
  value = aws_s3_bucket.invoices.bucket
}
```

Terraform reads references like `aws_s3_bucket.invoices.id` to build a **dependency graph**. It creates the bucket before the versioning setting, and creates independent resources in parallel. You rarely need to specify order yourself.

## The workflow: init, plan, apply

```bash
terraform init                    # download providers and modules, configure the state backend
terraform fmt -check              # formatting
terraform validate                # syntax and internal consistency
terraform plan -out=tfplan        # show what would change, and save that exact plan
terraform apply tfplan            # apply exactly the reviewed plan
terraform destroy                 # remove everything this configuration manages (careful)
```

The plan output marks each resource `+` create, `~` update in place, `-` destroy, or `-/+` **replace** (destroy and recreate). Read replacements carefully: changing some attributes, such as a database's identifier or an instance's subnet, forces a new resource, which for a database can mean data loss.

```seq
title: What terraform plan and apply do
actors: Engineer, Terraform, State backend, Cloud API
Engineer -> Terraform: terraform plan
Terraform -> State backend: acquire lock, read state
Terraform -> Cloud API: refresh: read current real resources
Cloud API --> Terraform: actual settings
Terraform -> Terraform: diff code vs state vs reality
Terraform --> Engineer: plan: 1 to add, 1 to change, 0 to destroy
note: Nothing has changed yet. The plan is the thing reviewers approve.
Engineer -> Terraform: terraform apply tfplan
Terraform -> Cloud API: create and update resources in graph order
Terraform -> State backend: write new state, release lock
```

## State: Terraform's memory

Terraform must know which real resource corresponds to each block in your code: that `aws_s3_bucket.invoices` is the bucket named `shop-invoices-prod`. It keeps this mapping, plus the last known attributes of every resource, in **state**, a JSON file (`terraform.tfstate` by default).

State lets Terraform:

- map code to real resource IDs,
- calculate diffs efficiently,
- know about resources that have been **removed from code** and should be destroyed,
- track dependencies for correct destroy order.

By default the state file sits on your laptop, which breaks down immediately in a team: two people with two state files will fight, and a lost laptop means Terraform forgets your infrastructure. So in practice:

1. **Use a remote backend**: an S3 bucket, Azure Storage, Google Cloud Storage, or HCP Terraform (Terraform Cloud).
2. **Enable locking** so two applies cannot run at once and corrupt state. On AWS, older setups use a DynamoDB table for the lock; recent Terraform versions (1.10 and later) can lock using a lock file in the S3 bucket itself.
3. **Protect it**: state often contains **secrets in plain text** (database passwords, generated keys), so encrypt the bucket, restrict access tightly, enable versioning to recover from corruption, and never commit state to Git.

```text
terraform {
  backend "s3" {
    bucket       = "acme-terraform-state"
    key          = "shop/prod/terraform.tfstate"
    region       = "ap-south-1"
    encrypt      = true
    use_lockfile = true             # S3-native locking (Terraform 1.10+)
  }
}
```

> **Common mistake:** Editing the state file by hand, or deleting it to "start fresh". Without state, Terraform thinks nothing exists and will try to create duplicates. Use the state commands (`terraform state list`, `state mv`, `state rm`, `import`) or `moved` and `import` blocks instead.

## Modules

A **module** is a folder of Terraform files with inputs and outputs, reused like a function. Instead of copying 200 lines of VPC configuration into every environment, you write (or adopt) a `vpc` module and call it:

```text
module "network" {
  source             = "./modules/vpc"
  cidr_block         = "10.20.0.0/16"
  availability_zones = ["ap-south-1a", "ap-south-1b"]
  env                = var.env
}

resource "aws_instance" "app" {
  ami           = data.aws_ami.app.id
  instance_type = "t3.small"
  subnet_id     = module.network.private_subnet_ids[0]   # module output
}
```

Good modules have a clear purpose, a small set of well-named variables with sensible defaults, outputs for what callers need, and **pinned versions** when sourced from a registry or Git tag so an upstream change cannot silently alter your infrastructure. Public registry modules for common pieces (VPCs, EKS clusters) save a lot of time, but read what they create.

## Environments

Two common approaches:

- **Separate directories (or repositories) per environment**, each with its own backend key and a small file calling shared modules with different variables. Very explicit; the production configuration and state are physically separate. This is the approach most teams prefer for production.
- **Workspaces**: one configuration with several named states (`terraform workspace new staging`). Quick for short-lived copies, such as one per feature branch, but it is easy to apply to the wrong workspace, and every environment must share the same code.

Separate cloud **accounts** (or subscriptions or projects) per environment add a strong boundary on top.

Keep each state reasonably small. One giant state for the whole company makes every plan slow and every apply risky; splitting by system and layer (network, data, applications) limits the **blast radius** of a mistake.

## Drift

**Drift** is when real infrastructure no longer matches the code, usually because someone changed something in the console during an incident, or another tool or script modified it.

- **Detect** it with `terraform plan` (it refreshes real state and shows differences), or `terraform plan -refresh-only` to see what changed outside Terraform without proposing any changes to your resources. Many teams run a scheduled plan in CI and alert when it is not empty.
- **Fix** it by either reverting reality to the code (just `apply`) or, if the manual change was right, updating the code to match and applying so state agrees.
- **Prevent** it by removing most humans' write access to production, making the pipeline the only path for changes, and providing a documented break-glass process for emergencies followed by updating the code.

### Bringing existing resources under Terraform

Resources created by hand can be adopted with an **import**: write the resource block, then use `terraform import` or an `import` block with the real resource's ID, and run plan until it shows no changes. A `moved` block tells Terraform a resource was renamed or moved into a module, so it updates state instead of destroying and recreating.

### Lifecycle safety

```text
resource "aws_db_instance" "orders" {
  identifier = "orders-prod"
  # ... engine, size, storage ...

  lifecycle {
    prevent_destroy = true          # plan fails if this would be destroyed
  }
}
```

`create_before_destroy` makes a replacement create the new resource before deleting the old one, avoiding downtime where the provider allows two to exist at once. `ignore_changes` tells Terraform to leave specific attributes alone, for example a replica count managed by an autoscaler.

## Terraform in a pipeline

A typical setup: on every pull request, run `fmt -check`, `validate`, a security and policy scan (tools such as Checkov, tfsec/Trivy, or policy-as-code with OPA or Sentinel), and `plan`, posting the plan as a PR comment. After review and merge, the pipeline applies the saved plan using a cloud role with the needed permissions, never a person's credentials.

A note on licensing: in 2023 HashiCorp moved Terraform to the Business Source License, and the community forked the last open-source version as **OpenTofu**, now under the Linux Foundation. OpenTofu is largely compatible with Terraform configuration, and either may come up in interviews.

## Interview questions

**Q:** What is Terraform state and why does it matter?

State is Terraform's record of which real resources correspond to which blocks in your code, with their last known attributes. Terraform uses it to compute plans, track dependencies and know what to destroy when code is removed. Losing or corrupting it means Terraform no longer knows what it manages.

**Q:** Why use a remote backend with locking?

A remote backend lets the whole team and the CI pipeline share one source of truth, survives laptops being lost, and can be encrypted and versioned. Locking prevents two applies running at the same time and corrupting the state or making conflicting changes.

**Q:** What happens during terraform plan?

Terraform reads state, refreshes it by querying the real resources through the provider APIs, compares desired configuration against reality, and prints the create, update, replace and destroy actions needed, without changing anything.

**Q:** What is drift and how do you handle it?

Drift is a difference between real infrastructure and the code, usually from manual changes. Detect it with regular plans or refresh-only plans in CI. Fix it by applying the code to revert, or by updating the code to match if the change was intentional, and prevent it by restricting manual write access.

**Q:** How do you manage multiple environments in Terraform?

Commonly with separate directories or root modules per environment, each with its own state, calling shared versioned modules with environment-specific variables, ideally in separate cloud accounts. Workspaces are an alternative for short-lived or identical environments but are easier to misuse.

**Q:** How do you keep secrets safe with Terraform?

Do not hard-code them in `.tf` files; pass them in from a secret manager or pipeline secret variables and mark variables as sensitive. Remember that state may still contain secret values, so encrypt and tightly restrict the state backend.

**Q:** Terraform versus Ansible?

Terraform is a declarative provisioning tool that creates and manages infrastructure resources through cloud APIs and tracks them in state. Ansible is mainly a configuration management and automation tool that runs tasks on existing machines over SSH. They are often used together, though containers and pre-built images have reduced the need for in-server configuration.

**Q:** A plan shows a database will be replaced. What do you do?

Stop and find which attribute forces replacement, because replacing a database usually means data loss. Revert or change that attribute, use a `moved` block if it is only a rename, and protect critical resources with `prevent_destroy`.

## Further reading

- [Terraform documentation](https://developer.hashicorp.com/terraform/docs)
- [Terraform state documentation](https://developer.hashicorp.com/terraform/language/state)
- [HashiCorp Terraform tutorials](https://developer.hashicorp.com/terraform/tutorials)
- [OpenTofu documentation](https://opentofu.org/docs/)
