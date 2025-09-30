const express = require("express");
const app = express();
const port = 3000;

// A simple, fast endpoint
app.get("/", (req, res) => {
  console.log(`[${new Date().toISOString()}] Received request on /`);
  res.send("Hello! This is the simple Node.js app.");
});

// An endpoint that simulates a long-running process
app.get("/slow", (req, res) => {
  const timeout = 90000; // 90 seconds
  console.log(
    `[${new Date().toISOString()}] Received request on /slow. Waiting for ${
      timeout / 1000
    } seconds...`
  );

  setTimeout(() => {
    console.log(
      `[${new Date().toISOString()}] Responding to /slow request after timeout.`
    );
    res.send(
      `This response was delayed by ${timeout / 1000} seconds to test timeouts.`
    );
  }, timeout);
});

app.listen(port, () => {
  console.log(`Node.js test app listening at http://localhost:${port}`);
});
