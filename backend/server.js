const express = require("express");
const cors = require("cors");
const app = express();
const PORT = 5000;

// Allow frontend to fetch data
app.use(cors());
app.use(express.json());

// Sample service data
const services = {
  handyman: [
    { name: "John Handyman", location: "Nairobi", rating: "4.8" },
    { name: "FixIt Pro", location: "Westlands", rating: "4.6" }
  ],
  photographer: [
    { name: "Snap Studio", location: "Karen", rating: "4.9" }
  ]
};

// API route to get services by category
app.get("/api/services/:category", (req, res) => {
  const category = req.params.category;
  res.json(services[category] || []);
});

// Start the server
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
