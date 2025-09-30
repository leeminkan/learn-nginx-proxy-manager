# Understanding Nginx Timeout Directives

When proxying requests, three main parties are involved:

- **Client**: The user's web browser.
- **Nginx**: The reverse proxy server.
- **Upstream Server**: Your Node.js application (e.g., `simple-node-app`).

## Timeout Directives Overview

| Directive               | Connection Path  | What it Does                                                                | Common Use Case                                                             |
| ----------------------- | ---------------- | --------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `proxy_connect_timeout` | Nginx → Upstream | Timeout for establishing a connection with the upstream server.             | Increase if the upstream is slow to accept new connections under high load. |
| `proxy_send_timeout`    | Nginx → Upstream | Timeout for transmitting a request to the upstream server (between writes). | Rarely changed; useful if upstream is slow to process incoming data.        |
| `proxy_read_timeout`    | Nginx ← Upstream | Timeout for reading the response from the upstream server.                  | Increase for long-running API calls or reports.                             |
| `send_timeout`          | Nginx ← Client   | Timeout for transmitting the response from Nginx back to the client.        | Increase if clients have very slow or unstable network connections.         |

---

## Detailed Breakdown with Analogy

Imagine: **You (Client)** call a company's **front desk (Nginx)** to ask for info from a **department (Upstream Server)**.

### 1. `proxy_connect_timeout`

- **What it is:** Timeout for Nginx to establish the initial TCP connection with your upstream Node.js app.
- **Analogy:** How long the front desk waits for someone in the department to pick up the phone.
- **In practice:** Only relevant if your Node.js container is down, crashing, or overloaded. Default is usually fine.

### 2. `proxy_send_timeout`

- **What it is:** Timeout for sending the client's request to the upstream server (between two consecutive write operations).
- **Analogy:** After the department picks up, this is how long the front desk waits for the department to say "go ahead" as it relays your question piece by piece.
- **In practice:** Rarely the source of a timeout. Increase only if your Node.js server is very slow at reading incoming request data.

### 3. `proxy_read_timeout`

- **What it is:** Timeout for reading the response from the upstream server (between two consecutive read operations).
- **Analogy:** The department has your full question and says, "Please hold while I look that up." This is how long the front desk is willing to wait for an answer.
- **In practice:** Most common timeout to adjust. For example, if your Node.js app takes 90 seconds to process a request but the default Nginx timeout is 60 seconds, Nginx will return a 504 Gateway Time-out. Set `proxy_read_timeout` to a higher value (e.g., `120s`) for long-running requests.

### 4. `send_timeout`

- **What it is:** Timeout for transmitting the response from Nginx back to the client (between two write operations).
- **Analogy:** The front desk has the answer and is telling it to you. If your phone connection is bad and you aren't acknowledging, the front desk will eventually hang up.
- **In practice:** Relevant if users are on very slow or unreliable networks. The server has the response ready, but the client isn't receiving it fast enough.

---
