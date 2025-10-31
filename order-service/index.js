const express = require('express');
const { Queue, QueueEvents } = require("bullmq")
const app = express();
const PORT = 3000;

// Middleware to parse JSON
app.use(express.json());

// Basic route
app.get('/', (req, res) => {
  res.send('Hello from Order Service!');
});

/** Create Queue for User Verification */
const verifyUser = new Queue("user-verification-queue");

/** Get the Response Data After Worker Proccess the Data */
const verificationQueueEvents = new QueueEvents("user-verification-queue");


/** Create Queue for Sending Emails */
const sendEmailQueue = new Queue("email-queue");

// Function to wait for a specific job's outcome
function checkUserVerification(jobId) {
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      verificationQueueEvents.removeListener("completed", onCompleted);
      verificationQueueEvents.removeListener("failed", onFailed);
    };

    const onCompleted = ({ jobId: completedJobId, returnvalue }) => {
      if (jobId === completedJobId) {
        cleanup();
        const { isValidUser, userData } = returnvalue;
        console.log('Completed Job Rest:', userData);
        resolve({ isValidUser, rest: userData });
      }
    };

    const onFailed = ({ jobId: failedJobId, failedReason }) => {
      if (jobId === failedJobId) {
        cleanup();
        reject(new Error(failedReason));
      }
    };

    verificationQueueEvents.on("completed", onCompleted);
    verificationQueueEvents.on("failed", onFailed);
  });
}


app.post("/order", async (req, res) => {
  try {
    const { orderId, productName, price, userId } = req.body;

    const job = await verifyUser.add("Verify User", { userId });

    const { isValidUser, rest } = await checkUserVerification(job.id);

    console.log('Received Rest from Worker:', rest);

    if (!isValidUser) {
      return res.send({
        message: "Invalid User"
      });
    }

    const mailJob = await sendEmailQueue.add("Send Emails", {
      from: "info@stacktech.in",
      to: rest.email,
      subject: "Booking Confirmation",
      body: "Your Booking has been Confirmed, Product will be delivered in 2 to 3 working days"
    })

    res.send({ message: "Valid User", rest, mailJob: mailJob.id });

  } catch (error) {
    console.error('Order processing failed:', error);
    res.status(500).send({ message: "An error occurred during order processing." });
  }
});



// Start server
app.listen(PORT, () => {
  console.log(`Order service is running on http://localhost:${PORT}`);
});
