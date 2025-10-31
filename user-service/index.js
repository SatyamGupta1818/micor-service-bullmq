const express = require('express');
const { Queue, Worker } = require("bullmq")
const app = express();
const PORT = 4000;

// Middleware to parse JSON
app.use(express.json());

// Basic route
app.get('/', (req, res) => {
  res.send('Hello from User Service!');
});


/** Mock User Database */
const userDB = [
  {
    id: "123",
    name: "Satyam Gupta",
    password: "flasdjfljfalflasdjfal",
    email: "satyam.gupta@revyog.com"
  }
]



/** Creating a Worker for User Verification */
const userVerificationWorker = new Worker("user-verification-queue", (job) => {
  const userId = job.data.userId;
  console.log(`User verification job received for userId ${userId}`);

  const foundUser = userDB.find((item) => item.id === userId);
  const isValidUser = !!foundUser;

  console.log(`${isValidUser ? "User is Valid" : "Invalid User"}`);

  let rest = {};

  if (isValidUser) {
    const { password, ...userData } = foundUser;
    rest = userData;
    console.log(rest);
  }

  return {
    isValidUser,
    userData: rest
  };
}, {
  connection: { host: "127.0.0.1", port: 6379 }
});



// Start server
app.listen(PORT, () => {
  console.log(`User Service is running on http://localhost:${PORT}`);
});
