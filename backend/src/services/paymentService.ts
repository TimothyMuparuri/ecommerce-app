import { CheckoutSession, Order, OrderWithItems } from "../types";
import { EcoCashService, EcoCashPaymentIntent } from "./ecocashService";

export interface PaymentIntent {
  id: string;
  client_secret?: string;
  amount: number;
  currency: string;
  status: string;
  metadata?: Record<string, string>;
  customer_msisdn?: string;
  source_reference?: string;
}

export interface PaymentResult {
  success: boolean;
  payment_intent_id?: string;
  transaction_id?: string;
  error?: string;
  requires_action?: boolean;
  client_secret?: string;
}

export interface RefundResult {
  success: boolean;
  refund_id?: string;
  amount_refunded: number;
  error?: string;
}

export class PaymentService {
  private ecocashService: EcoCashService;

  constructor() {
    this.ecocashService = new EcoCashService();
  }

  /**
   * Create a payment intent for checkout
   */
  async createPaymentIntent(
    checkoutSession: CheckoutSession,
    orderId?: number
  ): Promise<PaymentIntent> {
    try {
      const amount = checkoutSession.totals.total_amount; // EcoCash uses actual amount, not cents

      const ecocashIntent = await this.ecocashService.createPaymentIntent(
        amount,
        "USD",
        `Order for ${checkoutSession.cart_snapshot.items.length} items`,
        {
          checkout_session_id: checkoutSession.id,
          user_id: checkoutSession.user_id.toString(),
          ...(orderId && { order_id: orderId.toString() }),
        }
      );

      return {
        id: ecocashIntent.id,
        amount: ecocashIntent.amount,
        currency: ecocashIntent.currency,
        status: ecocashIntent.status,
        source_reference: ecocashIntent.source_reference,
        metadata: {
          checkout_session_id: checkoutSession.id,
          user_id: checkoutSession.user_id.toString(),
          ...(orderId && { order_id: orderId.toString() }),
        },
      };
    } catch (error) {
      console.error("Error creating payment intent:", error);
      throw new Error("Failed to create payment intent");
    }
  }

  /**
   * Process EcoCash payment
   */
  async processEcoCashPayment(
    customerMsisdn: string,
    amount: number,
    sourceReference: string,
    currency: string = "USD"
  ): Promise<PaymentResult> {
    try {
      const result = await this.ecocashService.processPayment(
        customerMsisdn,
        amount,
        sourceReference,
        currency
      );

      return {
        success: result.success,
        transaction_id: result.transactionId,
        payment_intent_id: sourceReference,
        error: result.error,
      };
    } catch (error) {
      console.error("Error processing EcoCash payment:", error);
      return {
        success: false,
        error: "Failed to process payment",
      };
    }
  }

  /**
   * Retrieve payment status
   */
  async getPaymentIntentStatus(
    paymentIntentId: string
  ): Promise<PaymentResult> {
    try {
      const result = await this.ecocashService.getPaymentStatus(
        paymentIntentId
      );

      return {
        success: result.success,
        payment_intent_id: paymentIntentId,
        transaction_id: result.transactionId,
        error: result.error,
      };
    } catch (error) {
      console.error("Error retrieving payment status:", error);
      return {
        success: false,
        error: "Failed to retrieve payment status",
      };
    }
  }

  /**
   * Cancel a payment intent
   */
  async cancelPaymentIntent(paymentIntentId: string): Promise<PaymentResult> {
    try {
      // EcoCash doesn't have a cancel API, so we just mark it as cancelled locally
      return {
        success: true,
        payment_intent_id: paymentIntentId,
      };
    } catch (error) {
      console.error("Error cancelling payment intent:", error);
      return {
        success: false,
        error: "Failed to cancel payment",
      };
    }
  }

  /**
   * Create a refund for a payment
   */
  async createRefund(
    paymentIntentId: string,
    amount?: number,
    reason?: string
  ): Promise<RefundResult> {
    try {
      // EcoCash refunds would need to be handled manually or through their support
      // For now, we'll return a mock response
      console.log(
        `Refund requested for payment ${paymentIntentId}, amount: ${amount}, reason: ${reason}`
      );

      return {
        success: false,
        error: "Refunds must be processed manually through EcoCash support",
        amount_refunded: 0,
      };
    } catch (error) {
      console.error("Error creating refund:", error);
      return {
        success: false,
        error: "Failed to create refund",
        amount_refunded: 0,
      };
    }
  }

  /**
   * Handle webhook events (EcoCash doesn't have webhooks, so this is a placeholder)
   */
  async handleWebhook(
    payload: string | Buffer,
    signature: string
  ): Promise<{ success: boolean; event?: any; error?: string }> {
    try {
      // EcoCash doesn't have webhooks in their current API
      // This would need to be implemented if they add webhook support
      return {
        success: false,
        error: "EcoCash webhooks not supported",
      };
    } catch (error) {
      console.error("Error handling webhook:", error);
      return {
        success: false,
        error: "Webhook processing failed",
      };
    }
  }

  /**
   * Process webhook event (placeholder)
   */
  async processWebhookEvent(event: any): Promise<void> {
    // Placeholder for webhook event processing
    console.log("Webhook event processing not implemented for EcoCash");
  }

  /**
   * Validate mobile number format
   */
  validateMobileNumber(msisdn: string): boolean {
    return this.ecocashService.validateMsisdn(msisdn);
  }

  /**
   * Format mobile number
   */
  formatMobileNumber(msisdn: string): string {
    return this.ecocashService.formatMsisdn(msisdn);
  }

  /**
   * Validate phone number (alias for validateMobileNumber)
   */
  validatePhoneNumber(msisdn: string): boolean {
    return this.validateMobileNumber(msisdn);
  }

  /**
   * Format phone number (alias for formatMobileNumber)
   */
  formatPhoneNumber(msisdn: string): string {
    return this.formatMobileNumber(msisdn);
  }

  /**
   * Confirm payment intent with EcoCash
   */
  async confirmPaymentIntent(
    paymentIntentId: string,
    customerMsisdn: string,
    amount: number,
    currency: string = "USD"
  ): Promise<PaymentResult> {
    try {
      const result = await this.ecocashService.processPayment(
        customerMsisdn,
        amount,
        paymentIntentId,
        currency
      );

      return {
        success: result.success,
        payment_intent_id: paymentIntentId,
        transaction_id: result.transactionId,
        error: result.error,
      };
    } catch (error) {
      console.error("Error confirming payment intent:", error);
      return {
        success: false,
        error: "Failed to confirm payment",
      };
    }
  }

  /**
   * Get transaction status
   */
  async getTransactionStatus(
    paymentIntentId: string,
    phoneNumber?: string
  ): Promise<PaymentResult & { transactionDetails?: any }> {
    try {
      const result = await this.ecocashService.getPaymentStatus(
        paymentIntentId
      );

      return {
        success: result.success,
        payment_intent_id: paymentIntentId,
        transaction_id: result.transactionId,
        error: result.error,
        transactionDetails: {
          status: result.status,
          message: result.message,
          phoneNumber,
        },
      };
    } catch (error) {
      console.error("Error getting transaction status:", error);
      return {
        success: false,
        error: "Failed to get transaction status",
      };
    }
  }

  /**
   * Lookup transaction
   */
  async lookupTransaction(
    phoneNumber: string,
    sourceReference: string
  ): Promise<{ success: boolean; transaction?: any; error?: string }> {
    try {
      const result = await this.ecocashService.getPaymentStatus(
        sourceReference
      );

      return {
        success: result.success,
        transaction: {
          id: result.transactionId,
          status: result.status,
          message: result.message,
          phoneNumber,
          sourceReference,
        },
        error: result.error,
      };
    } catch (error) {
      console.error("Error looking up transaction:", error);
      return {
        success: false,
        error: "Failed to lookup transaction",
      };
    }
  }

  // Legacy methods for backward compatibility (these will be removed eventually)

  /**
   * Handle successful payment (legacy)
   */
  private async handlePaymentSucceeded(paymentData: any): Promise<void> {
    console.log("Payment succeeded:", paymentData);
    // Implementation would depend on your business logic
  }

  /**
   * Handle failed payment (legacy)
   */
  private async handlePaymentFailed(paymentData: any): Promise<void> {
    console.log("Payment failed:", paymentData);
    // Implementation would depend on your business logic
  }

  /**
   * Handle canceled payment (legacy)
   */
  private async handlePaymentCanceled(paymentData: any): Promise<void> {
    console.log("Payment canceled:", paymentData);
    // Implementation would depend on your business logic
  }
}
