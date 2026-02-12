import { ShippingAddressRequest, BillingAddressRequest } from "../types";

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

export class CheckoutValidation {
  /**
   * Validate shipping address
   */
  static validateShippingAddress(
    address: ShippingAddressRequest
  ): ValidationResult {
    const errors: string[] = [];

    // Required fields
    if (!address.first_name?.trim()) {
      errors.push("First name is required");
    } else if (address.first_name.length > 50) {
      errors.push("First name must be 50 characters or less");
    }

    if (!address.last_name?.trim()) {
      errors.push("Last name is required");
    } else if (address.last_name.length > 50) {
      errors.push("Last name must be 50 characters or less");
    }

    if (!address.street?.trim()) {
      errors.push("Street address is required");
    } else if (address.street.length > 100) {
      errors.push("Street address must be 100 characters or less");
    }

    if (address.street2 && address.street2.length > 100) {
      errors.push("Street address line 2 must be 100 characters or less");
    }

    if (!address.city?.trim()) {
      errors.push("City is required");
    } else if (address.city.length > 50) {
      errors.push("City must be 50 characters or less");
    }

    if (!address.state?.trim()) {
      errors.push("State is required");
    } else if (address.state.length > 50) {
      errors.push("State must be 50 characters or less");
    }

    if (!address.postal_code?.trim()) {
      errors.push("Postal code is required");
    } else {
      // Validate postal code format (US ZIP code)
      const zipRegex = /^\d{5}(-\d{4})?$/;
      if (!zipRegex.test(address.postal_code)) {
        errors.push("Invalid postal code format (use XXXXX or XXXXX-XXXX)");
      }
    }

    if (!address.country?.trim()) {
      errors.push("Country is required");
    } else if (address.country.length > 50) {
      errors.push("Country must be 50 characters or less");
    }

    // Optional fields validation
    if (address.company && address.company.length > 100) {
      errors.push("Company name must be 100 characters or less");
    }

    if (address.phone && address.phone.length > 20) {
      errors.push("Phone number must be 20 characters or less");
    }

    // Validate phone format if provided
    if (address.phone?.trim()) {
      const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
      const cleanPhone = address.phone.replace(/[\s\-\(\)\.]/g, "");
      if (!phoneRegex.test(cleanPhone)) {
        errors.push("Invalid phone number format");
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validate billing address
   */
  static validateBillingAddress(
    address: BillingAddressRequest
  ): ValidationResult {
    // If same as shipping, no validation needed
    if (address.same_as_shipping) {
      return { isValid: true, errors: [] };
    }

    // Use same validation as shipping address
    return this.validateShippingAddress(address);
  }

  /**
   * Validate payment method
   */
  static validatePaymentMethod(paymentMethod: string): ValidationResult {
    const errors: string[] = [];

    if (!paymentMethod?.trim()) {
      errors.push("Payment method is required");
    }

    const validMethods = ["credit_card", "debit_card", "paypal", "stripe"];
    if (paymentMethod && !validMethods.includes(paymentMethod)) {
      errors.push("Invalid payment method");
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validate complete checkout form
   */
  static validateCheckoutForm(data: {
    shipping_address: ShippingAddressRequest;
    billing_address: BillingAddressRequest;
    payment_method: string;
    notes?: string;
  }): ValidationResult {
    const errors: string[] = [];

    // Validate shipping address
    const shippingValidation = this.validateShippingAddress(
      data.shipping_address
    );
    if (!shippingValidation.isValid) {
      errors.push(
        ...shippingValidation.errors.map((err) => `Shipping: ${err}`)
      );
    }

    // Validate billing address
    const billingValidation = this.validateBillingAddress(data.billing_address);
    if (!billingValidation.isValid) {
      errors.push(...billingValidation.errors.map((err) => `Billing: ${err}`));
    }

    // Validate payment method
    const paymentValidation = this.validatePaymentMethod(data.payment_method);
    if (!paymentValidation.isValid) {
      errors.push(...paymentValidation.errors.map((err) => `Payment: ${err}`));
    }

    // Validate notes if provided
    if (data.notes && data.notes.length > 500) {
      errors.push("Order notes must be 500 characters or less");
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Sanitize address input
   */
  static sanitizeAddress(
    address: ShippingAddressRequest | BillingAddressRequest
  ): ShippingAddressRequest | BillingAddressRequest {
    return {
      ...address,
      first_name: address.first_name?.trim(),
      last_name: address.last_name?.trim(),
      company: address.company?.trim() || undefined,
      street: address.street?.trim(),
      street2: address.street2?.trim() || undefined,
      city: address.city?.trim(),
      state: address.state?.trim(),
      postal_code: address.postal_code?.trim(),
      country: address.country?.trim(),
      phone: address.phone?.trim() || undefined,
    };
  }
}
