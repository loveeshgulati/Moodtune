const express = require('express');
const app = express();
const mongoose = require('mongoose');
const User = require("./models/userModel");
const path = require("path");
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require("jsonwebtoken");
const cookieparser = require("cookie-parser");
const bodyParser = require("body-parser");
const axios = require('axios'); // For communication with Flask
const port = 3000;

// Configure CORS
app.use(cors({
  origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
  credentials: true
}));

// Configure body parser with increased limits for image uploads
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Static file serving
app.use(express.static('public'));
app.use(express.static(__dirname));

// Cookie parser
app.use(cookieparser());

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Mongoose connection
main()
  .then(() => {
    console.log("Database connected");
  })
  .catch(err => console.log(err));

async function main() {
  await mongoose.connect('mongodb://127.0.0.1:27017/MoodTune');
}

// -----------------------------------SIGNUP ROUTE----------------------------------
app.get("/signup", (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'signup.html'));
});

app.get("/moodtune/signup", (req, res) => {
  res.redirect('/signup');
});

app.post("/signup", async (req, res) => {
  const { email, username, password } = req.body;

  try {
    let existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: "User already registered" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    let newUser = await User.create({
      email,
      username,
      password: hashedPassword,
    });

    let token = jwt.sign({ email: email }, "MY_SECRET_KEY");

    res.cookie("token", token, {
      httpOnly: false,
      secure: process.env.NODE_ENV === "production",
    });

    return res.json({ success: true, redirect: '/' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

app.post("/moodtune/signup", async (req, res) => {
  const { email, username, password } = req.body;

  try {
    let existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).send("User already registered");
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    let newUser = await User.create({
      email,
      username,
      password: hashedPassword,
    });

    let token = jwt.sign({ email: email }, "MY_SECRET_KEY");

    res.cookie("token", token, {
      httpOnly: false,
      secure: process.env.NODE_ENV === "production",
    });

    return res.sendFile(path.join(__dirname, "public", "index.html"));
  } catch (err) {
    console.error(err);
    return res.status(500).send("Internal server error");
  }
});

// -----------------------------------LOGIN ROUTE-----------------------------------
app.get("/login", (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.get("/moodtune/login", (req, res) => {
  res.redirect('/login');
});

app.post("/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ error: 'User not found' });
    }

    const match = await bcrypt.compare(password, user.password);
    if (match) {
      const token = jwt.sign({ email: email }, "MY_SECRET_KEY");
      res.cookie("token", token, { httpOnly: true, secure: process.env.NODE_ENV === 'production' });
      return res.json({ success: true, redirect: '/' });
    } else {
      return res.status(401).json({ error: 'Invalid password' });
    }
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'An error occurred' });
  }
});

app.post("/moodtune/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).send('User not found');
    }

    const match = await bcrypt.compare(password, user.password);
    if (match) {
      const token = jwt.sign({ email: email }, "MY_SECRET_KEY");
      res.cookie("token", token, { httpOnly: true, secure: process.env.NODE_ENV === 'production' });
      return res.sendFile(path.join(__dirname, 'public', 'index.html'));
    } else {
      return res.status(401).send('Invalid password');
    }
  } catch (error) {
    console.error(error);
    return res.status(500).send('An error occurred');
  }
});

// ----------------------------- EMOTION DETECTION API -----------------------------
app.post("/detect-emotion", async (req, res) => {
  const { image } = req.body; // Image data sent from the frontend in base64

  try {
    // Remove the data URL prefix if present
    const base64Data = image.replace(/^data:image\/[a-z]+;base64,/, "");
    
    // Communicate with the Flask backend for emotion detection
    const flaskResponse = await axios.post('http://localhost:5000/detect-emotion', { 
      image: base64Data 
    });

    const detectedEmotion = flaskResponse.data.emotion;
    
    // Return JSON response instead of redirect
    return res.json({ emotion: detectedEmotion });

  } catch (error) {
    console.error("Error in communication with Flask backend:", error);
    return res.status(500).json({ error: 'Error detecting emotion' });
  }
});

// Routes for different moods
app.get("/happy", (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'happy.html'));
});

app.get("/love", (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'love.html'));
});

app.get("/neutral", (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'neutral.html'));
});

app.get("/sad", (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'sad.html'));
});

// Main route
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start the server
app.listen(port, () => console.log(`Server running on port ${port}`));
