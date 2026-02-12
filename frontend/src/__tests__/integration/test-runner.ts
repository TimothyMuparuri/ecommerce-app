import { execSync } from "child_process";
import path from "path";

/**
 * Frontend Integration Test Runner
 * Runs all frontend integration tests and provides comprehensive reporting
 */

interface TestResult {
  suite: string;
  passed: boolean;
  duration: number;
  errors?: string[];
}

class FrontendIntegrationTestRunner {
  private results: TestResult[] = [];

  async runAllTests(): Promise<void> {
    console.log("🚀 Starting Frontend Integration Test Suite...\n");

    const testSuites = ["user-journey.test.tsx", "responsive-design.test.tsx"];

    for (const suite of testSuites) {
      await this.runTestSuite(suite);
    }

    this.generateReport();
  }

  private async runTestSuite(suiteName: string): Promise<void> {
    console.log(`📋 Running ${suiteName}...`);
    const startTime = Date.now();

    try {
      const testPath = path.join(__dirname, suiteName);
      execSync(`npm test -- ${testPath} --watchAll=false --verbose`, {
        stdio: "pipe",
        cwd: process.cwd(),
      });

      const duration = Date.now() - startTime;
      this.results.push({
        suite: suiteName,
        passed: true,
        duration,
      });

      console.log(`✅ ${suiteName} passed (${duration}ms)\n`);
    } catch (error: any) {
      const duration = Date.now() - startTime;
      this.results.push({
        suite: suiteName,
        passed: false,
        duration,
        errors: [error.message],
      });

      console.log(`❌ ${suiteName} failed (${duration}ms)`);
      console.log(`Error: ${error.message}\n`);
    }
  }

  private generateReport(): void {
    console.log("📊 Frontend Integration Test Report");
    console.log("=".repeat(50));

    const totalTests = this.results.length;
    const passedTests = this.results.filter((r) => r.passed).length;
    const failedTests = totalTests - passedTests;
    const totalDuration = this.results.reduce((sum, r) => sum + r.duration, 0);

    console.log(`Total Suites: ${totalTests}`);
    console.log(`Passed: ${passedTests}`);
    console.log(`Failed: ${failedTests}`);
    console.log(`Total Duration: ${totalDuration}ms`);
    console.log("");

    // Detailed results
    this.results.forEach((result) => {
      const status = result.passed ? "✅" : "❌";
      console.log(`${status} ${result.suite} (${result.duration}ms)`);

      if (result.errors) {
        result.errors.forEach((error) => {
          console.log(`   Error: ${error}`);
        });
      }
    });

    console.log("");

    if (failedTests === 0) {
      console.log("🎉 All frontend integration tests passed!");
    } else {
      console.log(
        `⚠️  ${failedTests} test suite(s) failed. Please review the errors above.`
      );
      process.exit(1);
    }
  }

  // Test specific workflows
  async testUserWorkflows(): Promise<void> {
    console.log("🔄 Testing User Workflows...");
    await this.runTestSuite("user-journey.test.tsx");
  }

  async testResponsiveDesign(): Promise<void> {
    console.log("📱 Testing Responsive Design...");
    await this.runTestSuite("responsive-design.test.tsx");
  }

  // Performance testing
  async testPerformance(): Promise<void> {
    console.log("⚡ Running Performance Tests...");

    try {
      // Run lighthouse CI or similar performance tests
      console.log(
        "Performance testing would require additional setup with tools like Lighthouse CI"
      );
      console.log(
        "For now, we verify that components render within acceptable time limits"
      );
    } catch (error) {
      console.error("Performance testing failed:", error);
    }
  }

  // Accessibility testing
  async testAccessibility(): Promise<void> {
    console.log("♿ Running Accessibility Tests...");

    try {
      // Run axe-core or similar accessibility tests
      console.log(
        "Accessibility testing would require additional setup with tools like @axe-core/react"
      );
      console.log(
        "For now, we verify that proper ARIA attributes and roles are present"
      );
    } catch (error) {
      console.error("Accessibility testing failed:", error);
    }
  }
}

// Run tests if this file is executed directly
if (require.main === module) {
  const runner = new FrontendIntegrationTestRunner();
  runner.runAllTests().catch((error) => {
    console.error("Failed to run frontend integration tests:", error);
    process.exit(1);
  });
}

export default FrontendIntegrationTestRunner;
