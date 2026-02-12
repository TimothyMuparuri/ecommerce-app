import { execSync } from "child_process";
import path from "path";

/**
 * Integration Test Runner
 * Runs all integration tests and provides comprehensive reporting
 */

interface TestResult {
  suite: string;
  passed: boolean;
  duration: number;
  errors?: string[];
}

class IntegrationTestRunner {
  private results: TestResult[] = [];

  async runAllTests(): Promise<void> {
    console.log("🚀 Starting Integration Test Suite...\n");

    const testSuites = [
      "user-workflow.test.ts",
      "admin-workflow.test.ts",
      "api-endpoints.test.ts",
    ];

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
      execSync(`npx jest ${testPath} --verbose`, {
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
    console.log("📊 Integration Test Report");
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
      console.log("🎉 All integration tests passed!");
    } else {
      console.log(
        `⚠️  ${failedTests} test suite(s) failed. Please review the errors above.`
      );
      process.exit(1);
    }
  }
}

// Run tests if this file is executed directly
if (require.main === module) {
  const runner = new IntegrationTestRunner();
  runner.runAllTests().catch((error) => {
    console.error("Failed to run integration tests:", error);
    process.exit(1);
  });
}

export default IntegrationTestRunner;
