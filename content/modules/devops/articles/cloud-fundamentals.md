---
title: Cloud fundamentals - AWS with Azure and GCP equivalents
summary: Regions and availability zones, the core compute, storage, database and networking services with their Azure and GCP equivalents, VPC design, IAM, the shared responsibility model and how cloud costs really add up.
level: beginner
minutes: 15
---
Cloud questions show up in nearly every DevOps, SRE and backend interview, and Indian service and product companies alike expect you to know at least one provider well. This article uses AWS as the main example, because it is the most commonly asked, and maps every service to its Azure and Google Cloud equivalent. After reading it you can design a basic highly available architecture inside a VPC, explain IAM and the shared responsibility model, and talk about cost like someone who has seen a real bill.

## Regions, availability zones and edge locations

- A **region** is a geographic area such as Mumbai (`ap-south-1`) or Hyderabad (`ap-south-2`) on AWS. Regions are independent; data stays in the region you choose unless you copy it out, which matters for data residency rules.
- An **availability zone (AZ)** is one or more separate data centres within a region, with independent power, cooling and networking, connected to the other AZs by fast, low-latency links. Most regions have three or more.
- **Edge locations** are many smaller sites used by the CDN and DNS to serve users close to where they are.

The design rule: **spread across at least two AZs** for high availability within a region. A single AZ failure is rare but real. Spanning **multiple regions** protects against a regional outage and serves distant users faster, but adds cost and data replication complexity; most applications start multi-AZ and add a second region only when the business needs it.

## Core services and their equivalents

Service names change occasionally (Azure Active Directory became Microsoft Entra ID in 2023, for example), so treat this table as a map as of 2026 and check each provider's comparison pages.

| Category | AWS | Azure | Google Cloud |
|---|---|---|---|
| Virtual machines | EC2 | Virtual Machines | Compute Engine |
| Serverless functions | Lambda | Functions | Cloud Run functions |
| Serverless containers | Fargate (with ECS or EKS), App Runner | Container Apps | Cloud Run |
| Managed Kubernetes | EKS | AKS | GKE |
| Object storage | S3 | Blob Storage | Cloud Storage |
| Block storage | EBS | Managed Disks | Persistent Disk |
| Shared file storage | EFS | Azure Files | Filestore |
| Managed relational DB | RDS, Aurora | Azure SQL Database, Azure Database for PostgreSQL/MySQL | Cloud SQL, AlloyDB |
| NoSQL key-value/document | DynamoDB | Cosmos DB | Firestore, Bigtable |
| Data warehouse | Redshift | Synapse Analytics, Fabric | BigQuery |
| Private network | VPC | Virtual Network (VNet) | VPC |
| Load balancing | Elastic Load Balancing (ALB, NLB) | Load Balancer, Application Gateway | Cloud Load Balancing |
| DNS | Route 53 | Azure DNS | Cloud DNS |
| CDN | CloudFront | Front Door, Azure CDN | Cloud CDN |
| Queues and pub/sub | SQS, SNS | Service Bus, Event Grid | Pub/Sub |
| Identity and access | IAM | Microsoft Entra ID with Azure RBAC | Cloud IAM |
| Secrets | Secrets Manager | Key Vault | Secret Manager |
| Monitoring and logs | CloudWatch | Azure Monitor | Cloud Monitoring, Cloud Logging |

### Compute choices

From most control to least: **VMs** (you manage the OS, patching and scaling groups), **containers** on a managed orchestrator (you manage images and cluster settings), **serverless containers** (you supply an image, the platform scales it, often to zero), and **functions** (you supply code; billed per invocation and duration, with limits on run time and cold-start latency). Pick the least operational burden that meets your performance, cost and control needs. An **auto scaling group** (AWS) keeps a fleet of identical VMs at the right size and replaces unhealthy ones.

### Storage types

- **Object storage** (S3) stores files as objects in buckets, accessed over HTTP. Virtually unlimited and very durable: S3 Standard is designed for 99.999999999% (eleven nines) durability by storing data redundantly across multiple AZs. Ideal for backups, logs, images, static websites and data lakes. Not a file system: you replace objects whole rather than editing them in place.
- **Block storage** (EBS) is a virtual disk attached to one VM in one AZ, used for the OS and databases that need low-latency random reads and writes.
- **File storage** (EFS) is a network file system that many machines mount at once.

Object storage has **storage classes**: frequent access, infrequent access, and archive tiers that are much cheaper to store but charge to retrieve and may take minutes to hours. **Lifecycle rules** move old objects to cheaper tiers automatically.

### Databases

Managed relational databases handle backups, patching, replication and failover. **Multi-AZ** deployment keeps a synchronous standby in another AZ for automatic failover (availability). **Read replicas** copy data asynchronously to serve more reads (scale), and can lag behind the primary. NoSQL services such as DynamoDB scale horizontally with predictable latency but require you to design around access patterns and keys up front.

## VPC: your private network

A **VPC** is an isolated virtual network in one region. You choose its IP range in CIDR notation, for example `10.0.0.0/16` (65,536 addresses), and divide it into **subnets**, each living in one AZ, for example `10.0.1.0/24`.

- A **public subnet** has a route to an **internet gateway**, so resources with public IPs can be reached from and reach the internet. Put load balancers and bastion hosts (or nothing) here.
- A **private subnet** has no direct route from the internet. Application servers and databases live here. To download updates or call external APIs, private resources go out through a **NAT gateway** placed in a public subnet; nothing can initiate a connection back in.
- **Route tables** decide where traffic for each destination goes.
- **Security groups** are virtual firewalls attached to instances or network interfaces. They are **stateful** (return traffic is automatically allowed) and contain **allow rules only**. A common pattern: the database's security group allows port 5432 only from the app servers' security group.
- **Network ACLs** apply at the subnet level, are **stateless** (you must allow return traffic explicitly) and support both allow and deny rules, evaluated in order.
- **VPC endpoints** let private resources reach services like S3 without going through the internet or a NAT gateway, which is both safer and cheaper.
- **VPC peering** or a **transit gateway** connects VPCs; site-to-site VPN or a dedicated link connects your office or data centre.

A classic highly available three-tier design:

```flow
title: Three-tier web app across two AZs
Users -> Route 53: shop.example.com
Route 53 -> CloudFront: static assets cached at the edge
Route 53 -> Load balancer: public subnets, both AZs
Load balancer -> App AZ-a: private subnet
Load balancer -> App AZ-b: private subnet
App AZ-a -> Primary DB: private subnet
App AZ-b -> Primary DB: private subnet
Primary DB -> Standby DB: synchronous Multi-AZ copy
App AZ-a -> NAT gateway: outbound updates only
App AZ-a -> S3: via VPC endpoint
note: If one AZ fails, the load balancer stops sending traffic there and the database fails over to the standby.
```

## IAM: who can do what

**Identity and access management** answers "who is this, and what may they do to which resources?"

- **Users** represent people (increasingly federated from a corporate identity provider with single sign-on rather than created one by one).
- **Groups** collect users so permissions are assigned once.
- **Roles** are identities with no long-term password or keys. A person, an EC2 instance, a Lambda function or a CI pipeline **assumes** a role and receives **temporary credentials**. Prefer roles over long-lived access keys everywhere.
- **Policies** are JSON documents attached to identities or resources that allow or deny actions.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["s3:GetObject", "s3:PutObject"],
      "Resource": "arn:aws:s3:::shop-invoices/*"
    }
  ]
}
```

This policy lets its holder read and write objects in one bucket and nothing else. (`2012-10-17` is the policy language version, not a date you change.) AWS evaluates requests with a few rules worth memorising: everything is **denied by default**, an explicit **allow** grants access, and an explicit **deny** always wins over any allow.

Best practices: **least privilege** (grant only the actions and resources needed, then tighten using access logs), roles instead of access keys, **MFA** for all humans, lock away the root account and use it almost never, and separate environments into different accounts (or subscriptions or projects) so a mistake in dev cannot touch production. Azure expresses permissions as role assignments at a scope (management group, subscription, resource group, resource); GCP grants roles to principals on a resource hierarchy (organisation, folder, project). The ideas carry over.

## The shared responsibility model

The provider is responsible for **security of the cloud**: physical data centres, hardware, the global network and the virtualisation layer. You are responsible for **security in the cloud**: your data, identities and permissions, network rules, encryption choices and application code. Where the line falls depends on the service:

| You manage | VM (IaaS) | Managed DB or containers (PaaS) | Functions or SaaS |
|---|---|---|---|
| Data, access and IAM | You | You | You |
| Application code | You | You | You (functions) |
| OS patches and runtime | You | Provider | Provider |
| Physical, network, hypervisor | Provider | Provider | Provider |

Most real cloud breaches come from the customer side: a public storage bucket, an over-permissive role, a leaked access key in a Git repository, or an unpatched VM.

> **Common mistake:** Saying "it's in the cloud, so the provider handles security and backups". The provider keeps the service running; whether your bucket is public, your database is backed up with a tested restore, and your keys are rotated is your job.

## Cost basics

Cloud is pay-as-you-go, which means it is easy to pay for things you forgot about.

- **Compute pricing models**: **on-demand** (full price, no commitment); **reserved instances or savings plans** (commit to one or three years of usage for a large discount); **spot or preemptible** capacity (spare capacity at a deep discount that can be reclaimed at short notice, great for batch jobs, CI runners and fault-tolerant workers).
- **Right-sizing**: most VMs are over-provisioned. Check CPU and memory utilisation and scale down; turn off non-production environments at night and on weekends.
- **Data transfer**: traffic *into* the cloud is usually free; traffic *out* to the internet, and often between AZs or regions, is charged per GB. **NAT gateways** charge per hour and per GB processed, a frequent surprise; VPC endpoints for S3 and similar services avoid much of it.
- **Storage**: delete unattached disks, old snapshots and forgotten buckets; use lifecycle rules and archive tiers.
- **Visibility**: **tag** every resource with owner, team and environment, set **budgets and alerts**, and review the cost explorer regularly. This practice of shared ownership of cloud spend is called **FinOps**.

## Interview questions

**Q:** What is the difference between a region and an availability zone?

A region is a separate geographic area with its own set of services. An availability zone is an isolated data centre group within a region, with independent power and networking. Deploying across several AZs protects against a data-centre failure; deploying across regions protects against a regional outage.

**Q:** Security group versus network ACL?

Security groups attach to instances or interfaces, are stateful and only have allow rules. Network ACLs attach to subnets, are stateless so return traffic must be allowed explicitly, and support both allow and deny rules evaluated in order.

**Q:** How do instances in a private subnet reach the internet?

Through a NAT gateway in a public subnet, which forwards outbound connections and their responses but does not allow inbound connections to be initiated. For AWS services such as S3, a VPC endpoint avoids the internet path entirely.

**Q:** What is an IAM role and why prefer it over access keys?

A role is an identity that grants temporary credentials to whoever assumes it, such as an EC2 instance, a Lambda function or a CI pipeline. Temporary credentials expire automatically, so there are no long-lived secrets to leak or rotate.

**Q:** Explain the shared responsibility model.

The provider secures the underlying infrastructure: facilities, hardware, network and virtualisation. The customer secures what they put in the cloud: data, identities, permissions, network configuration and, depending on the service, the operating system and application. The more managed the service, the more the provider takes on.

**Q:** S3 versus EBS versus EFS?

S3 is object storage accessed over HTTP, massively scalable and durable, for files, backups and static assets. EBS is a block device attached to one instance in one AZ, for OS disks and databases. EFS is a shared network file system that many instances can mount simultaneously.

**Q:** How would you reduce a growing cloud bill?

Make spend visible with tags, budgets and alerts, then right-size over-provisioned instances, switch off idle non-production resources, use savings plans for steady workloads and spot for interruptible ones, add storage lifecycle rules, clean up unattached disks and snapshots, and cut data transfer costs with VPC endpoints, caching and keeping chatty services in the same AZ.

**Q:** What does Multi-AZ mean for a managed database?

A synchronous standby copy runs in another availability zone, and the service fails over to it automatically if the primary or its AZ fails. It is for availability, not for scaling reads; read replicas do that.

## Further reading

- [AWS shared responsibility model](https://aws.amazon.com/compliance/shared-responsibility-model/)
- [AWS Well-Architected Framework](https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html)
- [Amazon VPC user guide](https://docs.aws.amazon.com/vpc/latest/userguide/what-is-amazon-vpc.html)
- [Azure for AWS professionals (Microsoft Learn)](https://learn.microsoft.com/en-us/azure/architecture/aws-professional/)
- [AWS IAM user guide](https://docs.aws.amazon.com/IAM/latest/UserGuide/introduction.html)
