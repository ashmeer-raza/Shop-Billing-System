require("dotenv").config();
const http = require("http");
const mongoose = require("mongoose");
const { Server } = require("socket.io");
const app = require("./app");

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: process.env.CLIENT_URL } });
app.set("io", io); // controllers use req.app.get("io") to send notifications

// Connect to the database before accepting requests, so API calls never race startup.
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected");
    server.listen(process.env.PORT || 5000, () =>
      console.log(`Server running on port ${process.env.PORT || 5000}`),
    );
  })
  .catch((error) => {
    console.error(
      "Could not connect to MongoDB. Check MONGO_URI and Atlas network access.",
      error.message,
    );
    process.exit(1);
  });
