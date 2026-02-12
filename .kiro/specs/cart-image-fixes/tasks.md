# Implementation Plan

- [x] 1. Fix immediate image serving issues

  - [x] 1.1 Create placeholder product images in correct directory structure

    - Generate placeholder images for missing product images
    - Place images in `backend/uploads/products/` directory
    - Use product names from database to create appropriate filenames
    - _Requirements: 1.1, 3.1_

  - [x] 1.2 Implement image path normalization middleware

    - Create middleware to intercept image requests
    - Normalize database paths (`/images/products/`) to file system paths (`/uploads/products/`)
    - Serve fallback images when originals are missing
    - _Requirements: 1.4, 1.5_

  - [ ]\* 1.3 Write property test for fallback image serving

    - **Property 1: Fallback image serving**
    - **Validates: Requirements 1.1**

  - [ ]\* 1.4 Write property test for path normalization
    - **Property 3: Path normalization correctness**
    - **Validates: Requirements 1.4**

- [ ] 2. Enhance cart system for guest users

  - [ ] 2.1 Implement local storage cart functionality

    - Create LocalCartService class for guest cart operations
    - Implement cart persistence in browser local storage
    - Add cart state management for non-authenticated users
    - _Requirements: 2.1_

  - [ ] 2.2 Modify cart hook to support guest and authenticated modes

    - Update useCart hook to detect authentication status
    - Route cart operations to local storage or API based on auth state
    - Implement seamless switching between storage modes
    - _Requirements: 2.1, 2.2_

  - [ ]\* 2.3 Write property test for guest cart persistence

    - **Property 5: Guest cart local storage persistence**
    - **Validates: Requirements 2.1**

  - [ ]\* 2.4 Write property test for authenticated cart persistence
    - **Property 6: Authenticated cart server persistence**
    - **Validates: Requirements 2.2**

- [ ] 3. Implement cart merging for login transitions

  - [ ] 3.1 Create cart merging service

    - Implement logic to merge local and server cart items
    - Handle duplicate products by combining quantities
    - Preserve cart item metadata during merge
    - _Requirements: 2.3_

  - [ ] 3.2 Integrate cart merging with authentication flow

    - Trigger cart merge when guest user logs in
    - Update authentication hooks to handle cart synchronization
    - Provide user feedback during merge operations
    - _Requirements: 2.3, 2.5_

  - [ ]\* 3.3 Write property test for cart merging

    - **Property 7: Cart merging consistency**
    - **Validates: Requirements 2.3**

  - [ ]\* 3.4 Write property test for cart state consistency
    - **Property 9: Cart state consistency across authentication changes**
    - **Validates: Requirements 2.5**

- [ ] 4. Add comprehensive error handling and logging

  - [ ] 4.1 Implement image serving error logging

    - Add logging for missing image requests
    - Create administrative dashboard for missing images
    - Track image serving statistics
    - _Requirements: 1.2, 3.2_

  - [ ] 4.2 Enhance cart error handling

    - Add graceful fallbacks for cart operation failures
    - Implement user-friendly error messages
    - Add retry mechanisms for network failures
    - _Requirements: 2.4, 3.2_

  - [ ]\* 4.3 Write property test for error logging

    - **Property 2: Missing image logging**
    - **Validates: Requirements 1.2**

  - [ ]\* 4.4 Write property test for authentication failure fallback
    - **Property 8: Authentication failure fallback**
    - **Validates: Requirements 2.4**

- [ ] 5. Create data migration and administrative tools

  - [ ] 5.1 Build image path migration utility

    - Scan database for image path inconsistencies
    - Create utility to fix database paths or move files
    - Generate missing placeholder images
    - _Requirements: 3.3, 3.1_

  - [ ] 5.2 Add image path validation to product operations

    - Validate image paths during product creation/updates
    - Prevent invalid image paths from being stored
    - Provide feedback for invalid image uploads
    - _Requirements: 3.4_

  - [ ]\* 5.3 Write property test for migration utility

    - **Property 12: Migration utility correctness**
    - **Validates: Requirements 3.3**

  - [ ]\* 5.4 Write property test for image path validation
    - **Property 13: Image path validation**
    - **Validates: Requirements 3.4**

- [ ] 6. Checkpoint - Ensure all tests pass

  - Ensure all tests pass, ask the user if questions arise.

- [ ] 7. Update frontend components for better image handling

  - [ ] 7.1 Enhance ProductCard component with better image loading

    - Add loading states for images
    - Implement error boundaries for image failures
    - Use LazyImage component consistently
    - _Requirements: 1.3_

  - [ ] 7.2 Update cart components to handle guest/authenticated modes
    - Modify cart display to work with local storage
    - Add indicators for cart synchronization status
    - Handle cart merge notifications
    - _Requirements: 2.1, 2.2, 2.3_

- [ ] 8. Final integration and testing

  - [ ] 8.1 Test complete user workflows

    - Test guest user adding items and logging in
    - Verify image loading with missing files
    - Test cart persistence across browser sessions
    - _Requirements: All_

  - [ ]\* 8.2 Write integration tests for complete workflows
    - Test end-to-end guest-to-authenticated user journey
    - Test image serving under various failure conditions
    - Test cart operations across authentication state changes

- [ ] 9. Final Checkpoint - Make sure all tests are passing
  - Ensure all tests pass, ask the user if questions arise.
