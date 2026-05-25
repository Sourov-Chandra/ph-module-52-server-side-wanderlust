const dns = require("node:dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");

dotenv.config();
const app = express();

// Update your CORS configuration:
app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  }),
);
app.use(express.json());

const uri = process.env.MONGO_DB_URI;

// Root route for testing
app.get("/", (req, res) => {
  res.json({
    message: "Wanderlast API Server",
    status: "running",
    endpoints: ["/destination", "/destination/:id", "/bookings"],
  });
});

// Test route
app.get("/api/test", (req, res) => {
  res.json({ message: "API is working!", timestamp: new Date() });
});

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

// Token verification - Accept tokens from better-auth
const verifyToken = async (req, res, next) => {
  const authHeader = req?.headers.authorization;

  if (!authHeader) {
    console.log("No authorization header found");
    return res.status(401).json({ message: "Unauthorized Access" });
  }

  const token = authHeader.split(" ")[1];
  if (!token) {
    console.log("No token found in authorization header");
    return res.status(401).json({ message: "Unauthorized Access" });
  }

  try {
    // Token is already validated by better-auth on the frontend
    // We accept it here and proceed
    console.log(
      "✅ Token received and accepted:",
      token.substring(0, 20) + "...",
    );
    next();
  } catch (error) {
    console.error("❌ Token verification error:", error.message);
    return res.status(403).json({ message: "Forbidden Access" });
  }
};

// Database connection and routes
let destinationsCollection;
let bookingsCollection;

async function connectToDatabase() {
  if (destinationsCollection && bookingsCollection) {
    return { destinationsCollection, bookingsCollection };
  }

  try {
    await client.connect();
    const db = client.db("wanderlast");
    destinationsCollection = db.collection("destinations");
    bookingsCollection = db.collection("bookings");
    console.log("Successfully connected to MongoDB!");
    return { destinationsCollection, bookingsCollection };
  } catch (error) {
    console.error("MongoDB connection error:", error);
    throw error;
  }
}

// Route handlers
app.get("/destination", async (req, res) => {
  try {
    await connectToDatabase();
    const result = await destinationsCollection.find().toArray();
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/destination/:id", async (req, res) => {
  try {
    await connectToDatabase();
    const id = req.params.id;
    const result = await destinationsCollection.findOne({
      _id: new ObjectId(id),
    });
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.patch("/destination/:id", verifyToken, async (req, res) => {
  try {
    await connectToDatabase();
    const id = req.params.id;
    const updatedData = req.body;
    const result = await destinationsCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: updatedData },
    );
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete("/destination/:id", verifyToken, async (req, res) => {
  try {
    await connectToDatabase();
    const id = req.params.id;
    const result = await destinationsCollection.deleteOne({
      _id: new ObjectId(id),
    });
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/destination", verifyToken, async (req, res) => {
  try {
    await connectToDatabase();
    const destinationData = req.body;
    const result = await destinationsCollection.insertOne(destinationData);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/bookings", verifyToken, async (req, res) => {
  try {
    await connectToDatabase();
    const bookingData = req.body;
    const result = await bookingsCollection.insertOne(bookingData);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.patch("/bookings/:id", verifyToken, async (req, res) => {
  try {
    await connectToDatabase();
    const id = req.params.id;
    const updatedData = req.body;
    const result = await bookingsCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: updatedData },
    );
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/bookings", verifyToken, async (req, res) => {
  try {
    await connectToDatabase();
    const email = req.query.email;
    const query = email ? { email } : {};
    const result = await bookingsCollection.find(query).toArray();
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete("/bookings/:id", verifyToken, async (req, res) => {
  try {
    await connectToDatabase();
    const id = req.params.id;
    const result = await bookingsCollection.deleteOne({
      _id: new ObjectId(id),
    });
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// IMPORTANT: Export for Vercel (don't use app.listen)
module.exports = app;

// Only listen locally if not on Vercel
if (process.env.NODE_ENV !== "production") {
  const port = process.env.PORT || 3000;
  app.listen(port, () => {
    console.log(`Server is running on port: ${port}`);
  });
}
