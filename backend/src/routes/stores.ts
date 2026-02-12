import express from "express";
import { Request, Response } from "express";

const router = express.Router();

// Mock store data - in a real application, this would come from a database
const stores = [
  {
    id: 1,
    name: "TechStore Downtown",
    address: {
      street: "123 Main Street",
      city: "Downtown",
      state: "CA",
      zipCode: "90210",
      country: "USA",
    },
    phone: "(555) 123-4567",
    email: "downtown@techstore.com",
    hours: {
      monday: "9:00 AM - 8:00 PM",
      tuesday: "9:00 AM - 8:00 PM",
      wednesday: "9:00 AM - 8:00 PM",
      thursday: "9:00 AM - 8:00 PM",
      friday: "9:00 AM - 9:00 PM",
      saturday: "10:00 AM - 9:00 PM",
      sunday: "11:00 AM - 6:00 PM",
    },
    services: [
      "Computer Repair",
      "Technical Support",
      "Product Demos",
      "Training",
    ],
    coordinates: {
      lat: 34.0522,
      lng: -118.2437,
    },
  },
  {
    id: 2,
    name: "TechStore North Valley",
    address: {
      street: "456 Oak Avenue",
      city: "North Valley",
      state: "CA",
      zipCode: "91234",
      country: "USA",
    },
    phone: "(555) 234-5678",
    email: "northvalley@techstore.com",
    hours: {
      monday: "10:00 AM - 7:00 PM",
      tuesday: "10:00 AM - 7:00 PM",
      wednesday: "10:00 AM - 7:00 PM",
      thursday: "10:00 AM - 7:00 PM",
      friday: "10:00 AM - 8:00 PM",
      saturday: "10:00 AM - 8:00 PM",
      sunday: "12:00 PM - 5:00 PM",
    },
    services: ["Computer Repair", "Technical Support", "Business Solutions"],
    coordinates: {
      lat: 34.1684,
      lng: -118.3731,
    },
  },
  {
    id: 3,
    name: "TechStore East Side",
    address: {
      street: "789 Pine Boulevard",
      city: "East Side",
      state: "CA",
      zipCode: "90045",
      country: "USA",
    },
    phone: "(555) 345-6789",
    email: "eastside@techstore.com",
    hours: {
      monday: "9:00 AM - 7:00 PM",
      tuesday: "9:00 AM - 7:00 PM",
      wednesday: "9:00 AM - 7:00 PM",
      thursday: "9:00 AM - 7:00 PM",
      friday: "9:00 AM - 8:00 PM",
      saturday: "9:00 AM - 8:00 PM",
      sunday: "11:00 AM - 6:00 PM",
    },
    services: ["Technical Support", "Product Demos", "Gaming Setup"],
    coordinates: {
      lat: 33.9425,
      lng: -118.4081,
    },
  },
];

// Get all stores
router.get("/", (req: Request, res: Response) => {
  try {
    res.json({
      success: true,
      data: stores,
    });
  } catch (error) {
    console.error("Error fetching stores:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch store information",
    });
  }
});

// Get specific store by ID
router.get("/:id", (req: Request, res: Response) => {
  try {
    const storeId = parseInt(req.params.id);
    const store = stores.find((s) => s.id === storeId);

    if (!store) {
      return res.status(404).json({
        success: false,
        message: "Store not found",
      });
    }

    return res.json({
      success: true,
      data: store,
    });
  } catch (error) {
    console.error("Error fetching store:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch store information",
    });
  }
});

export default router;
