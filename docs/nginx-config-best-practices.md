# Nginx Configuration Best Practices Guide

This guide provides a set of best practices for creating secure, high-performance, and maintainable Nginx configurations.

---

## 1. File Structure & Maintainability

**Keep configuration files organized for long-term maintainability.**

- **Don't Edit `nginx.conf` Directly:**  
   Use `nginx.conf` for global settings (e.g., `worker_processes`, logging). Include other configuration files from separate directories.

- **Use `sites-available` and `sites-enabled`:**  
   This is the standard Debian/Ubuntu convention.

  - `/etc/nginx/sites-available/`: Store the full configuration file for each site or application.
  - `/etc/nginx/sites-enabled/`: Create symbolic links (`ln -s`) from `sites-available` for active sites. Nginx reads from here.

  > This makes it easy to enable/disable sites without deleting their configs.

- **Use Snippets for Reusable Code:**  
   Place reusable config blocks (SSL params, security headers, proxy settings) in `/etc/nginx/snippets/` and include them as needed.

**Example Workflow:**

```bash
# 1. Create your site's configuration
sudo nano /etc/nginx/sites-available/myapp.local.conf

# 2. Enable your site by creating a symlink
sudo ln -s /etc/nginx/sites-available/myapp.local.conf /etc/nginx/sites-enabled/

# 3. Test your configuration for syntax errors
sudo nginx -t

# 4. If the test is successful, reload Nginx
sudo systemctl reload nginx
```

---

## 2. Performance Optimization

- **Enable Gzip Compression:**  
   Reduces the size of text-based assets (HTML, CSS, JS, JSON, XML).

- **Enable Keep-Alive Connections:**  
   Use `keepalive_timeout` to allow multiple requests per TCP connection, reducing latency.

- **Configure Worker Processes:**  
   Set `worker_processes auto;` to match CPU cores.

- **Configure Worker Connections:**  
   `worker_connections` defines simultaneous connections per worker.  
   _Total max connections = worker_processes × worker_connections (e.g., 1024 is a good start)._

- **Cache Static Files:**  
   Use the `expires` directive for static files (images, fonts, CSS, JS) to enable long-term browser caching.

---

## 3. Reverse Proxy (Proxy Pass) Best Practices

- **Pass the Correct Headers:**  
   Ensure your backend receives original client info:

  - `Host`: Original domain requested.
  - `X-Real-IP`: Client's IP address.
  - `X-Forwarded-For`: List of IPs the request passed through.
  - `X-Forwarded-Proto`: Original protocol (`http` or `https`).

- **Proxy Buffering:**  
   `proxy_buffering on;` (default) is efficient for most use cases. Disable only for real-time streaming.

- **Adjust Timeouts:**  
   Set `proxy_read_timeout` to accommodate your longest backend processes.

---

## 4. Security Hardening

- **Disable server_tokens:**  
   `server_tokens off;` hides Nginx version info.

- **Run as a Non-Root User:**  
   Use the `user` directive (e.g., `user www-data;`) in `nginx.conf`.

- **Implement Security Headers:**

  ```nginx
  add_header X-Frame-Options "SAMEORIGIN";
  add_header X-Content-Type-Options "nosniff";
  add_header Referrer-Policy "strict-origin-when-cross-origin";
  ```

- **Configure SSL/TLS (HTTPS) Properly:**

  - Use modern protocols: `ssl_protocols TLSv1.2 TLSv1.3;`
  - Use strong ciphers (see Mozilla SSL Configuration Generator).
  - Enable HSTS:  
     `add_header Strict-Transport-Security "max-age=63072000; includeSubDomains; preload";`
  - Enable OCSP Stapling for better TLS performance.

- **Limit Request Rates:**  
   Use `limit_req_zone` and `limit_req` to protect sensitive endpoints.

---

## 5. Logging

- **Customize Log Formats:**  
   Use `log_format` to include useful info (e.g., `$upstream_response_time`).

- **Separate Logs:**  
   Log errors and access for each site to separate files for easier debugging.

---

## Example: Best-Practice Server Block

Below is an example `/etc/nginx/sites-available/myapp.local.conf` file:

```nginx
# Define a custom log format to include upstream response time
log_format main_ext '$remote_addr - $remote_user [$time_local] "$request" '
                                        '$status $body_bytes_sent "$http_referer" '
                                        '"$http_user_agent" "$http_x_forwarded_for" '
                                        'up_addr=$upstream_addr up_resp_time=$upstream_response_time';

# Upstream server definition (your Node.js app)
upstream node_app {
        server simple-node-app:3000;
}

# Redirect all HTTP traffic to HTTPS
server {
        listen 80;
        server_name myapp.local www.myapp.local;
        return 301 https://$server_name$request_uri;
}

# Main server block for HTTPS traffic
server {
        listen 443 ssl http2;
        server_name myapp.local;

        # SSL/TLS Configuration (Best to put this in a snippet)
        # include snippets/ssl-params.conf;
        ssl_certificate /etc/letsencrypt/live/myapp.local/fullchain.pem;
        ssl_certificate_key /etc/letsencrypt/live/myapp.local/privkey.pem;
        ssl_protocols TLSv1.2 TLSv1.3;
        ssl_prefer_server_ciphers on;
        ssl_ciphers 'ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384:ECDHE-ECDSA-CHACHA20-POLY1305:ECDHE-RSA-CHACHA20-POLY1305:ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256';

        # Logging
        access_log /var/log/nginx/myapp.local.access.log main_ext;
        error_log /var/log/nginx/myapp.local.error.log warn;

        # Security Headers
        server_tokens off;
        add_header X-Frame-Options "SAMEORIGIN" always;
        add_header X-Content-Type-Options "nosniff" always;
        add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;

        # Main reverse proxy location for the app
        location / {
                proxy_pass http://node_app;
                proxy_set_header Host $host;
                proxy_set_header X-Real-IP $remote_addr;
                proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
                proxy_set_header X-Forwarded-Proto $scheme;
                proxy_http_version 1.1;
                proxy_set_header Upgrade $http_upgrade;
                proxy_set_header Connection "upgrade";

                # Custom timeouts for slow backend
                proxy_connect_timeout 120s;
                proxy_send_timeout 120s;
                proxy_read_timeout 120s;
                send_timeout 120s;
        }

        # Serve static assets and enable long-term caching
        location /static/ {
                alias /var/www/myapp/static/;
                expires 1y;
                access_log off;
        }

        # Handle file uploads (example)
        location /upload {
                client_max_body_size 100M;
                proxy_pass http://node_app;
                # (add other proxy headers here as well)
        }
}
```
