# Testing Nginx Proxy Manager Timeouts

This setup allows you to test custom timeout configurations in Nginx Proxy Manager using a simple Node.js application that has a slow endpoint.

## How to Run

Prerequisites: Make sure you have Docker and Docker Compose installed.

File Structure: Place the files in the following structure:

```
.
├── docker-compose.yml
├── README.md
└── app/
    ├── Dockerfile
    ├── index.js
    └── package.json
```

Start Services: Open your terminal in the root directory and run:

```
docker-compose up -d
```

## How to Test Timeouts

Access Nginx Proxy Manager:

Open your browser and go to http://localhost:81.

Log in with the default credentials:

Email: admin@example.com

Password: changeme

You will be prompted to change these details immediately.

Configure the Proxy Host:

In the Nginx Proxy Manager UI, navigate to Hosts > Proxy Hosts.

Click Add Proxy Host.

In the Details tab:

Domain Names: localhost

Scheme: http

Forward Hostname / IP: simple-node-app (this is the container name)

Forward Port: 3000

Switch to the Advanced tab.

In the Custom Nginx Configuration box, add your timeout settings. By default, Nginx has a 60-second timeout. To test our 90-second slow route, you need to increase it.

```
# Set a 2-minute (120 seconds) timeout

proxy_connect_timeout 120s;
proxy_send_timeout 120s;
proxy_read_timeout 120s;
send_timeout 120s;
```

Click Save.

Test the Endpoints:

Fast Endpoint: Open http://myapp.local/. You should see the "Hello World" message instantly.

Slow Endpoint: Open http://myapp.local/slow. Your browser will wait for about 90 seconds, and then you should see the delayed response message. If you get a "504 Gateway Time-out" error, your timeout values in the proxy manager are too low.

## Stopping the Services

To stop and remove the containers, run:

docker-compose down
