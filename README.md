# TravelHub — Multi-Subnet Network & Load Balancing

AD371 | Week 03 — Multi-Subnet Network Topology & Load Balancer Implementation

## 1. Project Overview

TravelHub demonstrates a segmented network architecture using
Docker Compose, Nginx, and two independent Node.js backend instances.

The application demonstrates:

- Public and private network segmentation.
- Dual-homed reverse proxy configuration.
- Round-robin load balancing.
- Automatic backend failover.
- DNS-based service discovery.
- Backend network isolation.
- Non-root container execution.

## 2. Technology Stack

| Technology | Purpose |
|---|---|
| Node.js | Backend runtime |
| Express | REST API |
| Nginx | Reverse proxy and load balancer |
| Docker | Containerization |
| Docker Compose | Infrastructure orchestration |
| Bridge networks | Network segmentation |
| HTML, CSS, JavaScript | Minimal frontend |
| ChatGPT | AI-assisted development |

## 3. Architecture

```mermaid
flowchart TD
    Client["Browser / Client<br/>localhost:8083"]

    subgraph Public["Public Subnet — 172.30.10.0/24"]
        PublicInterface["Nginx Public Interface<br/>172.30.10.2"]
    end

    LB["Nginx Load Balancer<br/>Round-Robin / Port 80"]

    subgraph Private["Private Subnet — 172.30.20.0/24"]
        PrivateInterface["Nginx Private Interface<br/>172.30.20.4"]
        B1["Backend 1<br/>172.30.20.2:3000"]
        B2["Backend 2<br/>172.30.20.3:3000"]
    end

    Client --> PublicInterface
    PublicInterface --- LB
    LB --- PrivateInterface
    PrivateInterface --> B1
    PrivateInterface --> B2
```

IP addresses represent observed values during testing and may
change when containers are recreated.

### Network Configuration

| Component | Public Network | Private Network | Host Port |
|---|---|---|---|
| Nginx | Yes | Yes | 8083 |
| Backend 1 | No | Yes | None |
| Backend 2 | No | Yes | None |

The private subnet uses `internal: true`.

Only Nginx publishes a host port. Backend containers expose
their application port internally without publishing it to the host.

### Load Balancer Configuration

- Algorithm: Round-robin.
- Backend discovery: Docker DNS service names.
- DNS refresh validity: 5 seconds.
- Maximum upstream failures: 1.
- Failure timeout: 5 seconds.
- Connection timeout: 2 seconds.
- Read and send timeouts: 5 seconds.
- Maximum upstream attempts: 2.
- Upstream keep-alive connections: 16.

## 4. Installation and Setup

### Prerequisites

- Docker Desktop
- Docker Compose
- Node.js and npm for local development
- Git

### Clone the Repository

```bash
git clone https://github.com/PaulinaS123/week03-network-loadbalancer.git

cd week03-network-loadbalancer
```

### Validate and Start

```bash
docker compose config --quiet

docker compose up -d --build

docker compose ps
```

### Validate Nginx

```bash
docker compose exec loadbalancer nginx -t
```

### Open the Application

http://localhost:8083

Click Send New Request to display the backend instance
responsible for processing each request.

## 5. API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | / | Frontend demonstration |
| GET | /api/server | Return backend identity |
| GET | /healthz | Verify application health |

Example response:

```json
{
  "serverId": "Backend 1",
  "hostname": "travelhub-backend-1",
  "status": "healthy"
}
```

The actual server response also includes a timestamp.

## 6. Testing

### Health Check

```bash
curl -i http://localhost:8083/healthz
```

Expected: HTTP 200 OK.

### Round-Robin Distribution

```bash
for i in {1..10}; do
  curl -sS --max-time 10 -w '\nHTTP Status: %{http_code}\n' \
    http://localhost:8083/api/server
done
```

Expected: Five requests per backend.

### Failover

```bash
docker compose stop backend1

docker compose ps -a
```

Repeat the ten-request test.

Expected: All requests return HTTP 200 from Backend 2.

### Recovery

```bash
docker compose start backend1

sleep 10
```

Repeat the ten-request test.

Expected: Round-robin distribution is restored.

### Network Isolation

```bash
docker network inspect \
  week03-network-loadbalancer_private_subnet

docker network inspect \
  week03-network-loadbalancer_public_subnet
```

Verify backend port bindings:

```bash
docker inspect "$(docker compose ps -q backend1)" \
  --format '{{json .HostConfig.PortBindings}}'

docker inspect "$(docker compose ps -q backend2)" \
  --format '{{json .HostConfig.PortBindings}}'
```

Expected: Empty port bindings.

Negative connection tests:

```bash
curl -i --connect-timeout 3 http://localhost:3001/healthz

curl -i --connect-timeout 3 http://localhost:3002/healthz
```

Expected: Connection refused.

### Inspect Traffic Logs

```bash
docker compose logs --tail=20 loadbalancer
```

### Verify Non-Root Execution

```bash
docker compose exec backend1 id

docker compose exec backend2 id
```

Expected: uid=1000(node).

## 7. Actual QA Results

| Test Scenario | Backend 1 | Backend 2 | Successful Responses |
|---|---|---|---|
| Normal operation | 5 | 5 | 10/10 |
| Backend 1 stopped | 0 | 10 | 10/10 |
| Backend 1 recovered | 5 | 5 | 10/10 |
| After security correction | 5 | 5 | 10/10 |

Additional verified results:

- Both backend health checks passed.
- Nginx configuration validation passed.
- Private network isolation was enabled.
- Both backend host port bindings were empty.
- Direct connections to ports 3001 and 3002 failed.
- Gateway health check returned HTTP 200.
- Browser Network returned 13/13 successful HTTP responses.
- No browser Console errors were observed.
- Recovery request times recorded by Nginx ranged from 1 to 6 ms.
- Both backend containers ran as non-root users after correction.

### QA Summary

| Metric | Result |
|---|---|
| Total checklist tests | 25 |
| Passed | 25 |
| Failed | 0 |
| Pending within checklist | 0 |

Detailed results: [QA Test Report](docs/QA_TESTS.md)

## 8. AI Disclosure and Security Audit

ChatGPT assisted with infrastructure configuration,
backend development, frontend implementation, and testing.

The AI-generated architecture correctly implemented isolated
subnets, dual-homing, service discovery, and load balancing.

However, the original Dockerfile omitted a non-root runtime user.

Manual inspection confirmed that both backend containers
initially ran as root.

The Dockerfile was corrected by adding:

```dockerfile
COPY --chown=node:node . .

USER node
```

After rebuilding, both containers ran as UID 1000.
Health checks and round-robin regression testing passed.

Detailed prompt log and audit:
[AI Disclosure and Architecture Audit](docs/AI_PROMPTS.md)

## 9. Known Limitations

- Nginx remains a single point of failure.
- HTTPS/TLS is not configured.
- The gateway is bound to localhost for local demonstration.
- Nginx uses passive upstream failure detection.
- DNS errors are expected during intentional backend outages.
- Direct private-IP connectivity was not independently tested.
- Keep-alive headers were verified, but TCP reuse was not measured.
- Continuous requests during the exact shutdown transition were not tested.
- Full failover testing preceded the non-root correction.
  Health and load-balancing regression tests passed afterward.

## 10. Stop and Clean Up

Stop the containers:

```bash
docker compose stop
```

Restart:

```bash
docker compose start
```

Remove the project containers and networks:

```bash
docker compose down
```

## 11. Conclusion

Network segmentation reduces direct backend exposure, while
a reverse proxy provides a controlled entry point.

Round-robin load balancing distributes traffic across multiple
backend instances, and automatic failover maintains availability
when an individual backend becomes unavailable.

This project demonstrated these concepts through practical
infrastructure deployment, security auditing, and QA testing.

## 12. Assignment Information

- Course: AD371
- Assignment: Week 03 — Network Topology & Load Balancing
- Live Demo: N/A — Local Docker Topology
- Video Demonstration: To be added
