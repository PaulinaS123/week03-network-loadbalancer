# QA Test Report — Multi-Subnet Network & Load Balancing

## 1. Test Environment

- Course: AD371 — Week 03
- Test date: December 5, 2026
- Environment: macOS, Docker Desktop
- Backend: Node.js and Express
- Load balancer: Nginx 1.28.3
- Gateway: http://localhost:8083
- Public subnet: 172.30.10.0/24
- Private subnet: 172.30.20.0/24
- Testing tools: cURL, Docker CLI, Chrome DevTools

## 2. QA Checklist

| ID | Test | Actual Result | Status |
|---|---|---|---|
| QA-01 | Docker Compose validation | Valid configuration | Pass |
| QA-02 | Container deployment | Three containers running | Pass |
| QA-03 | Backend health | Both healthy | Pass |
| QA-04 | Nginx syntax | Configuration valid | Pass |
| QA-05 | Round-robin distribution | Five requests per backend | Pass |
| QA-06 | Backend failure simulation | Backend 1 exited with code 137 | Pass |
| QA-07 | Automatic failover | 10/10 HTTP 200 from Backend 2 | Pass |
| QA-08 | Backend recovery | 50/50 distribution restored | Pass |
| QA-09 | Public network membership | Nginx only | Pass |
| QA-10 | Private network membership | All three containers | Pass |
| QA-11 | Private network isolation | Internal: true | Pass |
| QA-12 | Backend 1 port bindings | Empty | Pass |
| QA-13 | Backend 2 port bindings | Empty | Pass |
| QA-14 | Direct host port 3001 | Connection refused | Pass |
| QA-15 | Direct host port 3002 | Connection refused | Pass |
| QA-16 | Gateway health | HTTP 200 OK | Pass |
| QA-17 | Nginx traffic logs | Upstream routing verified | Pass |
| QA-18 | Frontend functionality | Backend identifier displayed | Pass |
| QA-19 | Browser Network | 13/13 HTTP 200 | Pass |
| QA-20 | Browser Console | No errors observed | Pass |
| QA-21 | Backend 1 non-root user | UID 1000 | Pass |
| QA-22 | Backend 2 non-root user | UID 1000 | Pass |
| QA-23 | Security rebuild | Both backends healthy | Pass |
| QA-24 | Regression health check | HTTP 200 OK | Pass |
| QA-25 | Regression load balancing | 10/10 HTTP 200, 50/50 distribution | Pass |

## 3. Traffic Distribution Results

| Scenario | Backend 1 | Backend 2 | Successful Responses |
|---|---|---|---|
| Normal operation | 5 | 5 | 10/10 |
| Backend 1 stopped | 0 | 10 | 10/10 |
| Backend 1 recovered | 5 | 5 | 10/10 |
| After security correction | 5 | 5 | 10/10 |

No failed responses were observed in these test batches.

## 4. Network Isolation Results

| Container | Public IP | Private IP |
|---|---|---|
| Load balancer | 172.30.10.2 | 172.30.20.4 |
| Backend 1 | None | 172.30.20.2 |
| Backend 2 | None | 172.30.20.3 |

IP addresses were observed during testing and are dynamically assigned.

- Only Nginx is connected to both subnets.
- Neither backend publishes a host port.
- Direct connections to localhost:3001 and localhost:3002 failed.
- The authorized gateway returned HTTP 200.

## 5. Test Commands

### Round-Robin Test

```bash
for i in {1..10}; do
  curl -sS --max-time 10 -w '\nHTTP Status: %{http_code}\n' \
    http://localhost:8083/api/server
done
```

### Failover and Recovery

```bash
docker compose stop backend1
docker compose ps -a
```

Repeat the ten-request test.

```bash
docker compose start backend1
sleep 10
```

Repeat the ten-request test to verify recovery.

### Network Isolation

```bash
docker inspect "$(docker compose ps -q backend1)" \
  --format '{{json .HostConfig.PortBindings}}'

docker inspect "$(docker compose ps -q backend2)" \
  --format '{{json .HostConfig.PortBindings}}'

curl -i --connect-timeout 3 http://localhost:3001/healthz
curl -i --connect-timeout 3 http://localhost:3002/healthz

curl -i http://localhost:8083/healthz
```

### Security Verification

```bash
docker compose exec backend1 id
docker compose exec backend2 id
```

Both containers returned:

uid=1000(node) gid=1000(node) groups=1000(node)

## 6. AI Security Correction

The initial AI-generated Dockerfile omitted a non-root user.

Both containers originally returned uid=0(root).

The Dockerfile was corrected by adding:

- COPY --chown=node:node . .
- USER node

After rebuilding, both containers returned uid=1000(node).
Health checks and round-robin regression tests passed.

## 7. Known Limitations

- Nginx is a single point of failure.
- HTTPS/TLS is not configured in this local demonstration.
- Nginx uses passive upstream failure detection.
- DNS errors during the intentional backend outage were expected.
- Direct private-IP connectivity was not independently tested.
- Keep-alive headers were verified, but TCP connection reuse was not measured.
- Continuous traffic during the exact shutdown transition was not tested.
- Full failover testing was performed before the non-root correction;
  health and round-robin regression testing passed afterward.

## 8. QA Summary

| Metric | Result |
|---|---|
| Total checklist tests | 25 |
| Passed | 25 |
| Failed | 0 |
| Pending within checklist | 0 |

The application demonstrated network segmentation, round-robin
load balancing, automatic failover, backend recovery, and improved
container security within the tested scenarios.