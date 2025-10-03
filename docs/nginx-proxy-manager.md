# Deep Dive: How Nginx Proxy Manager Works on Top of Nginx

Nginx Proxy Manager (NPM) acts as a sophisticated dynamic configuration manager for the standard Nginx web server. It provides a graphical user interface (GUI) that abstracts away the complexity of writing manual Nginx configuration files, making it accessible to a wider audience.

## Core Architecture

NPM is a self-contained application, typically run in a Docker container, that bundles several key components:

- **Web UI (Frontend):**  
   The web interface you access on port 81. It's a modern JavaScript application that provides an intuitive way to define your proxy hosts, request SSL certificates, and set up access lists. Its only job is to present a clean interface and send your instructions to the backend.

- **Backend Application (Node.js):**  
   The "brain" of Nginx Proxy Manager. When you save a new proxy host or make a change in the UI, the frontend sends a structured API request to this backend. The backend is responsible for:

  - Validating your input
  - Storing your desired configuration in a database
  - Dynamically generating the actual Nginx configuration (`.conf`) files
  - Interacting with services like Let's Encrypt
  - Telling the Nginx process to apply the new configuration

- **Database (SQLite/MySQL):**  
   All your settings—proxy hosts, users, SSL certificate details, access lists—are stored in a database. This provides persistence, meaning your configuration survives container restarts. By default, it uses a simple SQLite file in your `/data` volume, but it can also be configured to use a more robust MySQL/MariaDB database.

- **Nginx Server:**  
   A standard, unmodified Nginx instance running inside the same container. It's the "engine" that does all the heavy lifting of handling web traffic, routing requests, and terminating SSL connections. It knows nothing about the UI or the backend; it only knows how to read the `.conf` files that the backend generates for it.

---

## End-to-End Workflow: From UI Click to Live Proxy

Let's trace the exact steps that happen when you create a new proxy host with an SSL certificate. This process perfectly illustrates how the components work together.

**Scenario:** You want to proxy the domain `home.myapp.local` to a service running at `192.168.1.50:8000`.

### 1. User Input (The UI)

You navigate to **Proxy Hosts**, click **Add Proxy Host**, and fill in the form:

- **Domain:** `home.myapp.local`
- **Scheme:** `http`
- **Forward Hostname/IP:** `192.168.1.50`
- **Forward Port:** `8000`

You switch to the **SSL** tab, select **Request a new SSL certificate**, and toggle on **Force SSL**.

### 2. API Call

You click **Save**. The UI sends a POST request to the Node.js backend with a JSON object containing all the information you just entered.

### 3. Database Persistence

The backend application receives this request and saves the configuration for `home.myapp.local` as a new entry in its database. This ensures your setup is remembered.

### 4. Configuration Generation

The backend now reads this new entry from the database.  
It uses an internal template to generate a brand new Nginx configuration file. This file will be named something like `/data/nginx/proxy_host/1.conf`.

The generated file contains the correct Nginx syntax, like this:

```nginx
server {
        server_name home.myapp.local;

        # ... other settings ...

        location / {
                proxy_pass http://192.168.1.50:8000; # ... best-practice proxy headers ...
        }
}
```

### 5. SSL Certificate Automation (Let's Encrypt)

Because you requested an SSL certificate, the backend now triggers a separate process, using a tool like certbot behind the scenes.

- It automatically performs the Let's Encrypt challenge to prove you own `home.myapp.local`.
- Once the certificate is issued, the files (`fullchain.pem` and `privkey.pem`) are saved into your `/letsencrypt` volume.
- The backend then updates the generated `.conf` file from Step 4, adding the necessary SSL directives:

```nginx
server {
        listen 443 ssl http2;
        server_name home.myapp.local;

        ssl_certificate /etc/letsencrypt/live/npm-1/fullchain.pem;
        ssl_certificate_key /etc/letsencrypt/live/npm-1/privkey.pem;

        # ... other ssl and proxy settings ...
}
```
