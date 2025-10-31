const express = require('express');
const { Worker } = require("bullmq")
const app = express();
const PORT = 5000;

app.use(express.json());

app.get('/', (req, res) => {
    res.send('Hello from Express!');
});


function sendEmai(from, to, subject, body) {
    console.log(`Mail sent to ${to}`)
}

const sendEmailWorker = new Worker("email-queue", (job) => {
    const { from, to, subject, body } = job.data
    const sendEmailToUser = sendEmai(from, to, subject, body)
}, {
    connection: {
        host: "127.0.0.1", port: 6379
    }
})


app.listen(PORT, () => {
    console.log(`Mail Service is running on http://localhost:${PORT}`);
});
