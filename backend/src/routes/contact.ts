import express from "express";
import { Request, Response } from "express";
import { body, validationResult } from "express-validator";

const router = express.Router();

// Contact form validation middleware
const contactValidation = [
  body("name")
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage("Name must be between 2 and 100 characters"),
  body("email")
    .isEmail()
    .normalizeEmail()
    .withMessage("Please provide a valid email address"),
  body("phone")
    .optional()
    .isMobilePhone("any")
    .withMessage("Please provide a valid phone number"),
  body("subject")
    .trim()
    .isLength({ min: 5, max: 200 })
    .withMessage("Subject must be between 5 and 200 characters"),
  body("message")
    .trim()
    .isLength({ min: 10, max: 2000 })
    .withMessage("Message must be between 10 and 2000 characters"),
  body("storeId")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Store ID must be a valid number"),
  body("inquiryType")
    .isIn(["general", "support", "sales", "repair", "complaint"])
    .withMessage("Please select a valid inquiry type"),
];

// Submit contact form
router.post("/", contactValidation, async (req: Request, res: Response) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: errors.array(),
      });
    }

    const { name, email, phone, subject, message, storeId, inquiryType } =
      req.body;

    // In a real application, you would:
    // 1. Save the inquiry to the database
    // 2. Send email notifications to appropriate store personnel
    // 3. Send confirmation email to the customer

    // For now, we'll simulate the process
    const inquiry = {
      id: Date.now(), // Simple ID generation for demo
      name,
      email,
      phone,
      subject,
      message,
      storeId,
      inquiryType,
      status: "pending",
      createdAt: new Date().toISOString(),
      assignedTo: getAssignedPersonnel(inquiryType, storeId),
    };

    // Simulate email sending (in real app, use email service)
    console.log("Contact inquiry received:", inquiry);
    console.log(`Email would be sent to: ${inquiry.assignedTo}`);

    return res.status(201).json({
      success: true,
      message:
        "Your inquiry has been submitted successfully. We will contact you within 24 hours.",
      data: {
        inquiryId: inquiry.id,
        status: inquiry.status,
        assignedTo: inquiry.assignedTo,
      },
    });
  } catch (error) {
    console.error("Error submitting contact form:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to submit your inquiry. Please try again later.",
    });
  }
});

// Helper function to determine who should handle the inquiry
function getAssignedPersonnel(inquiryType: string, storeId?: number): string {
  const storeEmails = {
    1: "downtown@techstore.com",
    2: "northvalley@techstore.com",
    3: "eastside@techstore.com",
  };

  switch (inquiryType) {
    case "support":
    case "repair":
      return storeId
        ? storeEmails[storeId as keyof typeof storeEmails] ||
            "support@techstore.com"
        : "support@techstore.com";
    case "sales":
      return storeId
        ? storeEmails[storeId as keyof typeof storeEmails] ||
            "sales@techstore.com"
        : "sales@techstore.com";
    case "complaint":
      return "management@techstore.com";
    default:
      return "info@techstore.com";
  }
}

// Get contact information (general company contact details)
router.get("/info", (req: Request, res: Response) => {
  try {
    const contactInfo = {
      company: "TechStore",
      headquarters: {
        address: {
          street: "123 Main Street",
          city: "Downtown",
          state: "CA",
          zipCode: "90210",
          country: "USA",
        },
        phone: "(555) 123-4567",
        email: "info@techstore.com",
      },
      support: {
        phone: "(555) 999-TECH",
        email: "support@techstore.com",
        hours: "Monday-Friday: 8:00 AM - 8:00 PM PST",
      },
      sales: {
        phone: "(555) 999-SALE",
        email: "sales@techstore.com",
        hours: "Monday-Saturday: 9:00 AM - 7:00 PM PST",
      },
      socialMedia: {
        facebook: "https://facebook.com/techstore",
        twitter: "https://twitter.com/techstore",
        instagram: "https://instagram.com/techstore",
        linkedin: "https://linkedin.com/company/techstore",
      },
    };

    res.json({
      success: true,
      data: contactInfo,
    });
  } catch (error) {
    console.error("Error fetching contact info:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch contact information",
    });
  }
});

export default router;
