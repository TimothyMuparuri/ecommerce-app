import { OrderWithItems, User } from "../types";

export interface EmailTemplate {
  subject: string;
  html: string;
  text: string;
}

export interface EmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

export class EmailService {
  private fromEmail: string;
  private companyName: string;

  constructor() {
    this.fromEmail = process.env.FROM_EMAIL || "noreply@tech-ecommerce.com";
    this.companyName = process.env.COMPANY_NAME || "Tech E-commerce";
  }

  /**
   * Send order confirmation email
   */
  async sendOrderConfirmation(
    order: OrderWithItems,
    customerEmail: string,
    customerName: string
  ): Promise<EmailResult> {
    try {
      const template = this.generateOrderConfirmationTemplate(
        order,
        customerName
      );

      // In a real implementation, you would use a service like:
      // - SendGrid
      // - AWS SES
      // - Mailgun
      // - Nodemailer with SMTP

      // For now, we'll simulate sending the email
      console.log("=== ORDER CONFIRMATION EMAIL ===");
      console.log(`To: ${customerEmail}`);
      console.log(`Subject: ${template.subject}`);
      console.log(`Content: ${template.text}`);
      console.log("================================");

      return {
        success: true,
        messageId: `mock-${Date.now()}`,
      };
    } catch (error) {
      console.error("Error sending order confirmation email:", error);
      return {
        success: false,
        error: "Failed to send order confirmation email",
      };
    }
  }

  /**
   * Send order status update email
   */
  async sendOrderStatusUpdate(
    order: OrderWithItems,
    customerEmail: string,
    customerName: string,
    oldStatus: string,
    newStatus: string
  ): Promise<EmailResult> {
    try {
      const template = this.generateOrderStatusUpdateTemplate(
        order,
        customerName,
        oldStatus,
        newStatus
      );

      console.log("=== ORDER STATUS UPDATE EMAIL ===");
      console.log(`To: ${customerEmail}`);
      console.log(`Subject: ${template.subject}`);
      console.log(`Content: ${template.text}`);
      console.log("==================================");

      return {
        success: true,
        messageId: `mock-${Date.now()}`,
      };
    } catch (error) {
      console.error("Error sending order status update email:", error);
      return {
        success: false,
        error: "Failed to send order status update email",
      };
    }
  }

  /**
   * Send payment failure notification
   */
  async sendPaymentFailureNotification(
    order: OrderWithItems,
    customerEmail: string,
    customerName: string,
    reason?: string
  ): Promise<EmailResult> {
    try {
      const template = this.generatePaymentFailureTemplate(
        order,
        customerName,
        reason
      );

      console.log("=== PAYMENT FAILURE EMAIL ===");
      console.log(`To: ${customerEmail}`);
      console.log(`Subject: ${template.subject}`);
      console.log(`Content: ${template.text}`);
      console.log("==============================");

      return {
        success: true,
        messageId: `mock-${Date.now()}`,
      };
    } catch (error) {
      console.error("Error sending payment failure notification:", error);
      return {
        success: false,
        error: "Failed to send payment failure notification",
      };
    }
  }

  /**
   * Generate order confirmation email template
   */
  private generateOrderConfirmationTemplate(
    order: OrderWithItems,
    customerName: string
  ): EmailTemplate {
    const subject = `Order Confirmation - ${order.order_number}`;

    const itemsList = order.items
      .map(
        (item) =>
          `- ${item.product_name} (Qty: ${
            item.quantity
          }) - $${item.total_price.toFixed(2)}`
      )
      .join("\n");

    const text = `
Dear ${customerName},

Thank you for your order! We've received your order and are processing it now.

Order Details:
Order Number: ${order.order_number}
Order Date: ${order.created_at.toLocaleDateString()}
Order Status: ${order.status}

Items Ordered:
${itemsList}

Order Summary:
Subtotal: $${order.subtotal.toFixed(2)}
Tax: $${order.tax_amount.toFixed(2)}
Shipping: $${order.shipping_amount.toFixed(2)}
Total: $${order.total_amount.toFixed(2)}

Shipping Address:
${order.shipping_address.street}
${order.shipping_address.city}, ${order.shipping_address.state} ${
      order.shipping_address.postal_code
    }
${order.shipping_address.country}

We'll send you another email when your order ships.

Thank you for shopping with ${this.companyName}!

Best regards,
The ${this.companyName} Team
    `.trim();

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #333;">Order Confirmation</h1>
        <p>Dear ${customerName},</p>
        <p>Thank you for your order! We've received your order and are processing it now.</p>
        
        <div style="background: #f5f5f5; padding: 20px; margin: 20px 0;">
          <h2 style="margin-top: 0;">Order Details</h2>
          <p><strong>Order Number:</strong> ${order.order_number}</p>
          <p><strong>Order Date:</strong> ${order.created_at.toLocaleDateString()}</p>
          <p><strong>Order Status:</strong> ${order.status}</p>
        </div>

        <h3>Items Ordered:</h3>
        <ul>
          ${order.items
            .map(
              (item) => `
            <li>${item.product_name} (Qty: ${
                item.quantity
              }) - $${item.total_price.toFixed(2)}</li>
          `
            )
            .join("")}
        </ul>

        <div style="background: #f9f9f9; padding: 15px; margin: 20px 0;">
          <h3 style="margin-top: 0;">Order Summary</h3>
          <p>Subtotal: $${order.subtotal.toFixed(2)}</p>
          <p>Tax: $${order.tax_amount.toFixed(2)}</p>
          <p>Shipping: $${order.shipping_amount.toFixed(2)}</p>
          <p><strong>Total: $${order.total_amount.toFixed(2)}</strong></p>
        </div>

        <h3>Shipping Address:</h3>
        <p>
          ${order.shipping_address.street}<br>
          ${order.shipping_address.city}, ${order.shipping_address.state} ${
      order.shipping_address.postal_code
    }<br>
          ${order.shipping_address.country}
        </p>

        <p>We'll send you another email when your order ships.</p>
        <p>Thank you for shopping with ${this.companyName}!</p>
        
        <p>Best regards,<br>The ${this.companyName} Team</p>
      </div>
    `;

    return { subject, text, html };
  }

  /**
   * Generate order status update email template
   */
  private generateOrderStatusUpdateTemplate(
    order: OrderWithItems,
    customerName: string,
    oldStatus: string,
    newStatus: string
  ): EmailTemplate {
    const subject = `Order Update - ${order.order_number}`;

    const statusMessages: Record<string, string> = {
      processing: "Your order is being processed and will ship soon.",
      shipped: "Your order has been shipped and is on its way to you.",
      delivered:
        "Your order has been delivered. We hope you enjoy your purchase!",
      canceled:
        "Your order has been canceled. If you have any questions, please contact us.",
    };

    const statusMessage =
      statusMessages[newStatus] ||
      `Your order status has been updated to: ${newStatus}`;

    const text = `
Dear ${customerName},

Your order status has been updated.

Order Number: ${order.order_number}
Previous Status: ${oldStatus}
New Status: ${newStatus}

${statusMessage}

If you have any questions about your order, please don't hesitate to contact us.

Best regards,
The ${this.companyName} Team
    `.trim();

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #333;">Order Update</h1>
        <p>Dear ${customerName},</p>
        <p>Your order status has been updated.</p>
        
        <div style="background: #f5f5f5; padding: 20px; margin: 20px 0;">
          <p><strong>Order Number:</strong> ${order.order_number}</p>
          <p><strong>Previous Status:</strong> ${oldStatus}</p>
          <p><strong>New Status:</strong> ${newStatus}</p>
        </div>

        <p>${statusMessage}</p>
        <p>If you have any questions about your order, please don't hesitate to contact us.</p>
        
        <p>Best regards,<br>The ${this.companyName} Team</p>
      </div>
    `;

    return { subject, text, html };
  }

  /**
   * Generate payment failure email template
   */
  private generatePaymentFailureTemplate(
    order: OrderWithItems,
    customerName: string,
    reason?: string
  ): EmailTemplate {
    const subject = `Payment Issue - Order ${order.order_number}`;

    const text = `
Dear ${customerName},

We encountered an issue processing the payment for your order.

Order Number: ${order.order_number}
${reason ? `Reason: ${reason}` : ""}

Please try placing your order again or contact us for assistance.

We apologize for any inconvenience.

Best regards,
The ${this.companyName} Team
    `.trim();

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #d32f2f;">Payment Issue</h1>
        <p>Dear ${customerName},</p>
        <p>We encountered an issue processing the payment for your order.</p>
        
        <div style="background: #ffebee; padding: 20px; margin: 20px 0; border-left: 4px solid #d32f2f;">
          <p><strong>Order Number:</strong> ${order.order_number}</p>
          ${reason ? `<p><strong>Reason:</strong> ${reason}</p>` : ""}
        </div>

        <p>Please try placing your order again or contact us for assistance.</p>
        <p>We apologize for any inconvenience.</p>
        
        <p>Best regards,<br>The ${this.companyName} Team</p>
      </div>
    `;

    return { subject, text, html };
  }
}
