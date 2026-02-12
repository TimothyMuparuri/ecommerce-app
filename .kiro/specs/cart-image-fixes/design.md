# Design Document

## Overview

This design addresses two critical issues in the e-commerce application: missing product images returning 404 errors and cart functionality not working properly. The solution involves implementing robust image handling with fallbacks, fixing path mismatches between database and file system, and enhancing cart functionality to work for both guest and authenticated users.

## Architecture

The solution consists of three main components:

1. **Enhanced Image Service**: Handles image serving with fallback mechanisms and path normalization
2. **Hybrid Cart System**: Supports both local storage (guest users) and server-side storage (authenticated users)
3. **Data Migration Utilities**: Tools to fix existing data inconsistencies

## Components and Interfaces

### Image Service Enhancement

**ImageService Class**

- `serveImageWithFallback(imagePath: string): Promise<Buffer | string>`
- `normalizeImagePath(dbPath: string): string`
- `createPlaceholderImage(productName: string): Buffer`
- `validateImageExists(imagePath: string): boolean`

**Static File Middleware Enhancement**

- Custom middleware to intercept image requests
- Automatic fallback to placeholder when images are missing
- Path normalization for database/filesystem mismatches

### Hybrid Cart System

**CartManager Class**

- `addToCart(product: Product, quantity: number, isGuest: boolean): Promise<boolean>`
- `getCart(isGuest: boolean): Promise<Cart>`
- `mergeGuestCartWithUserCart(userId: number): Promise<void>`
- `syncCartState(): Promise<void>`

**LocalCartService Class**

- `saveToLocalStorage(cart: Cart): void`
- `loadFromLocalStorage(): Cart | null`
- `clearLocalStorage(): void`

### Data Migration Utilities

**ImagePathMigration Class**

- `scanForMissingImages(): Promise<MissingImage[]>`
- `fixImagePaths(): Promise<void>`
- `generatePlaceholderImages(): Promise<void>`

## Data Models

### Enhanced Cart Model

```typescript
interface Cart {
  items: CartItem[];
  subtotal: number;
  item_count: number;
  total_quantity: number;
  calculations?: CartCalculation;
  isLocal?: boolean; // Indicates if cart is stored locally
  lastSynced?: Date; // Last sync with server
}

interface CartItem {
  product_id: number;
  product: Product;
  quantity: number;
  line_total: number;
  added_at: Date;
}
```

### Image Metadata Model

```typescript
interface ImageMetadata {
  original_path: string;
  normalized_path: string;
  exists: boolean;
  fallback_used: boolean;
  last_checked: Date;
}
```

## Error Handling

### Image Loading Errors

- 404 errors automatically trigger fallback image serving
- Missing images are logged for administrative review
- Frontend gracefully handles image loading failures with skeleton loaders

### Cart Operation Errors

- Authentication failures fall back to local storage
- Network errors maintain local cart state
- Sync conflicts are resolved with user confirmation

### Data Consistency Errors

- Path mismatches are automatically normalized
- Database inconsistencies are logged and queued for manual review
- Migration utilities provide batch fixing capabilities

## Testing Strategy

The testing approach combines unit tests for individual components and property-based tests for system-wide behaviors.

**Unit Testing:**

- Image service fallback mechanisms
- Cart state management operations
- Path normalization functions
- Local storage operations

**Property-Based Testing:**

- Cart state consistency across authentication changes
- Image serving reliability under various path conditions
- Data migration correctness

**Testing Framework:** Jest with fast-check for property-based testing, configured to run 100 iterations per property test.

## Correctness Properties

_A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees._

### Image System Properties

**Property 1: Fallback image serving**
_For any_ image path request where the target file does not exist, the Image_System should return a fallback placeholder image instead of a 404 error
**Validates: Requirements 1.1**

**Property 2: Missing image logging**
_For any_ fallback image served, the system should create a corresponding log entry containing the missing image path
**Validates: Requirements 1.2**

**Property 3: Path normalization correctness**
_For any_ database image path and existing file system structure, the path normalization function should correctly map database paths to existing files when possible
**Validates: Requirements 1.4**

**Property 4: Image serving reliability**
_For any_ valid image path in the system, the Image_System should return a successful response (either actual image or fallback) without 404 errors
**Validates: Requirements 1.5**

### Cart System Properties

**Property 5: Guest cart local storage persistence**
_For any_ product added to cart by a guest user, the cart data should be persisted in local storage and retrievable
**Validates: Requirements 2.1**

**Property 6: Authenticated cart server persistence**
_For any_ product added to cart by an authenticated user, the cart data should be persisted on the server and retrievable via API
**Validates: Requirements 2.2**

**Property 7: Cart merging consistency**
_For any_ guest user with local cart items who logs in, the resulting merged cart should contain all items from both local and server carts without data loss
**Validates: Requirements 2.3**

**Property 8: Authentication failure fallback**
_For any_ cart operation that fails due to authentication issues, the system should provide fallback functionality and maintain cart state
**Validates: Requirements 2.4**

**Property 9: Cart state consistency across authentication changes**
_For any_ sequence of authentication state changes (login/logout), cart contents should remain consistent and accessible
**Validates: Requirements 2.5**

### Administrative System Properties

**Property 10: Automatic placeholder generation**
_For any_ missing product image encountered, the system should automatically create a placeholder image in the correct directory structure
**Validates: Requirements 3.1**

**Property 11: Error logging completeness**
_For any_ cart operation error, the system should create a corresponding log entry with sufficient detail for debugging
**Validates: Requirements 3.2**

**Property 12: Migration utility correctness**
_For any_ set of inconsistent image paths between database and file system, the migration utility should correctly identify and fix all inconsistencies
**Validates: Requirements 3.3**

**Property 13: Image path validation**
_For any_ product creation or update operation, the system should validate image paths and reject invalid formats
**Validates: Requirements 3.4**

**Property 14: Administrative tool completeness**
_For any_ missing image file in the system, the administrative tools should correctly identify it and provide resolution options
**Validates: Requirements 3.5**
