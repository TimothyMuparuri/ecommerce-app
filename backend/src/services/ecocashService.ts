import axios from "axios";
import { randomUUID } from "crypto";

export interface EcoCashPaymentRequest {
  customerMsisdn: string;
  amount: number;
  reason: string;
  currency: string;
  sourceReference: string;
}

export interface EcoCashPaymentResponse {
  success: boolean;
  transactionId?: string;
  status?: string;
  message?: string;
  error?: string;
}

export interface EcoCashPaymentIntent {
  id: string;
  amount: number;
  currency: string;
  status: string;
  customer_msisdn: string;
  source_reference: string;
  created_at: Date;
}

export class EcoCashService {
  private apiKey: string;
  private baseUrl: string;
  private environment: string;

  constructor() {
    this.apiKey = process.env.ECOCASH_API_KEY || "";
    this.baseUrl =
      process.env.ECOCASH_BASE_URL ||
      "https://developers.ecocash.co.zw/api/ecocash_pay";
    this.environment = process.env.ECOCASH_ENVIRONMENT || "sandbox";

    if (!this.apiKey) {
      console.warn("EcoCash API key not configured. Using mock mode.");
    }
  }

  /**
   * Create a payment intent for EcoCash
   */
  async createPaymentIntent(
    amount: number,
    currency: string = "USD",
    reason: string = "Payment",
    metadata?: Record<string, string>
  ): Promise<EcoCashPaymentIntent> {
    const sourceReference = randomUUID();

    const paymentIntent: EcoCashPaymentIntent = {
      id: `eco_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`,
      amount,
      currency,
      status: "requires_payment_method",
      customer_msisdn: "", // Will be filled when customer provides phone number
      source_reference: sourceReference,
      created_at: new Date(),
    };

    return paymentIntent;
  }

  /**
   * Process EcoCash payment
   */
  async processPayment(
    customerMsisdn: string,
    amount: number,
    sourceReference: string,
    currency: string = "USD",
    reason: string = "Payment"
  ): Promise<EcoCashPaymentResponse> {
    try {
      // If no API key, return mock success for development
      if (!this.apiKey || this.apiKey.includes("fake")) {
        console.log("EcoCash mock payment processed:", {
          customerMsisdn,
          amount,
          currency,
          sourceReference,
        });

        return {
          success: true,
          transactionId: `mock_txn_${Date.now()}`,
          status: "completed",
          message: "Payment processed successfully (mock mode)",
        };
      }

      const endpoint =
        this.environment === "sandbox"
          ? "/api/v2/payment/instant/c2b/sandbox"
          : "/api/v2/payment/instant/c2b/live";

      const paymentData: EcoCashPaymentRequest = {
        customerMsisdn,
        amount,
        reason,
        currency,
        sourceReference,
      };

      const response = await axios.post(
        `${this.baseUrl}${endpoint}`,
        paymentData,
        {
          headers: {
            "X-API-KEY": this.apiKey,
            "Content-Type": "application/json",
          },
          timeout: 30000, // 30 seconds timeout
        }
      );

      if (response.status === 200) {
        return {
          success: true,
          transactionId: response.data.transactionId || sourceReference,
          status: "completed",
          message: "Payment processed successfully",
        };
      } else {
        return {
          success: false,
          error: `Payment failed with status: ${response.status}`,
        };
      }
    } catch (error: any) {
      console.error("EcoCash payment error:", error);

      if (error.response) {
        const { status, data } = error.response;

        let errorMessage = "Payment failed";

        switch (status) {
          case 400:
            errorMessage =
              "Invalid payment request. Please check your details.";
            break;
          case 401:
            errorMessage = "Payment service authentication failed.";
            break;
          case 402:
            errorMessage =
              "Payment declined. Please try again or use a different payment method.";
            break;
          case 403:
            errorMessage = "Payment not authorized.";
            break;
          case 404:
            errorMessage = "Payment service not available.";
            break;
          case 409:
            errorMessage = "Duplicate payment request. Please try again.";
            break;
          case 429:
            errorMessage =
              "Too many payment requests. Please wait and try again.";
            break;
          case 500:
            errorMessage = "Payment service error. Please try again later.";
            break;
          default:
            errorMessage = data?.message || `Payment failed (${status})`;
        }

        return {
          success: false,
          error: errorMessage,
        };
      }

      return {
        success: false,
        error: error.message || "Payment processing failed",
      };
    }
  }

  /**
   * Validate Zimbabwean mobile number format
   */
  validateMsisdn(msisdn: string): boolean {
    // Remove any spaces, dashes, or plus signs
    const cleanMsisdn = msisdn.replace(/[\s\-\+]/g, "");

    // Check if it's a valid Zimbabwean mobile number
    // Format: 263XXXXXXXXX (country code + 9 digits)
    // Or: 07XXXXXXXX (local format)
    const zimbabweanMobileRegex = /^(263[0-9]{9}|07[0-9]{8})$/;

    return zimbabweanMobileRegex.test(cleanMsisdn);
  }

  /**
   * Format mobile number to international format
   */
  formatMsisdn(msisdn: string): string {
    const cleanMsisdn = msisdn.replace(/[\s\-\+]/g, "");

    // If it starts with 07, convert to 263 format
    if (cleanMsisdn.startsWith("07")) {
      return "263" + cleanMsisdn.substring(1);
    }

    // If it already starts with 263, return as is
    if (cleanMsisdn.startsWith("263")) {
      return cleanMsisdn;
    }

    // If it's just 9 digits, assume it's missing the 263 prefix
    if (cleanMsisdn.length === 9) {
      return "263" + cleanMsisdn;
    }

    return cleanMsisdn;
  }

  /**
   * Get payment status (for polling)
   */
  async getPaymentStatus(
    transactionId: string
  ): Promise<EcoCashPaymentResponse> {
    // In a real implementation, you would call EcoCash API to check status
    // For now, return mock success
    return {
      success: true,
      transactionId,
      status: "completed",
      message: "Payment completed",
    };
  }
}
