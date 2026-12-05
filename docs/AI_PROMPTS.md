# AI Disclosure & Architecture Audit

## 1. AI Tool Used

- Tool: ChatGPT
- Course: AD371 — Week 03
- Purpose: AI-assisted network architecture, infrastructure configuration,
  application development, security auditing, and testing.

## 2. Prompt Log

The initial request included the complete Week 03 assignment instructions.

Additional exact user prompts included:

> now lets continue with the next assignment at the end we will record all videos

> for the ui does the assignment say to build a dashboard like that one showing the requests?

Additional interactions included sharing Docker configuration results,
network inspection outputs, HTTP responses, and browser screenshots
for analysis and verification.

## 3. AI-Generated Components

- Node.js and Express backend.
- Dockerfile and Docker Compose configuration.
- Public and private bridge networks.
- Nginx reverse proxy and upstream configuration.
- Minimal TravelHub frontend.
- QA testing commands and documentation.

## 4. Architecture Audit

| Audit Area | Finding | Result |
|---|---|---|
| Backend port exposure | No published host ports | Pass |
| Public subnet | Only Nginx connected | Pass |
| Private subnet | Internal network enabled | Pass |
| Dual-homing | Only Nginx connected to both networks | Pass |
| Service discovery | Docker DNS service names | Pass |
| Static IP dependencies | None in Nginx configuration | Pass |
| Load balancing | Round-robin distribution | Pass |
| Failover | Retry directives configured | Pass |
| Timeouts | Connection and response timeouts configured | Pass |
| Container privileges | Backend initially ran as root | Corrected |

## 5. Identified AI Security Omission

The initial AI-generated Dockerfile did not specify a non-root
runtime user.

The following commands confirmed the issue:

```bash
docker compose exec backend1 id
docker compose exec backend2 id
```

Both containers returned:

uid=0(root) gid=0(root)

Running the application as root grants unnecessary privileges
inside the container and violates the principle of least privilege.

## 6. Manual Correction

The Dockerfile was updated with:

```dockerfile
COPY --chown=node:node . .

USER node
```

The application was rebuilt using:

```bash
docker compose up -d --build
```

Both containers subsequently returned:

uid=1000(node) gid=1000(node) groups=1000(node)

## 7. Regression Testing

After the security correction:

- Both backend containers remained healthy.
- The gateway returned HTTP 200 OK.
- All ten regression requests returned HTTP 200.
- Round-robin distribution remained evenly balanced.
- Nginx did not require a restart.

## 8. AI Output Evaluation

The AI-generated network topology correctly implemented network
segmentation, service discovery, load balancing, and failover.

However, the initial Dockerfile overlooked non-root execution.
This security omission was identified through runtime inspection
and corrected before submission.

The omission concerned container privileges rather than subnet
configuration. No subnet or port-exposure misconfigurations were
identified during testing.

## 9. Lessons Learned

AI-generated infrastructure should not be trusted without validation.

Network membership, published ports, runtime privileges, DNS
resolution, and failure handling must be independently inspected
and tested.

AI accelerated development, but manual verification was necessary
to confirm security and application behavior.