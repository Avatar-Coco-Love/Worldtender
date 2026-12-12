// § reporter: one line per failure and a count, never full logs (CLAUDE.md "Keeping context small").
import type { Reporter, TestCase, TestModule } from 'vitest/node';

export default class OneLineReporter implements Reporter {
  private passed = 0;
  private failed = 0;
  private lines: string[] = [];

  onTestCaseResult(test: TestCase): void {
    const result = test.result();
    if (result.state === 'passed') { this.passed++; return; }
    if (result.state !== 'failed') return;
    this.failed++;
    for (const err of result.errors ?? []) {
      for (const line of String(err.message ?? err).split('\n').filter(Boolean)) {
        this.lines.push(`FAIL ${test.fullName}: ${line}`);
      }
    }
  }

  onTestRunEnd(modules: ReadonlyArray<TestModule>, unhandled: ReadonlyArray<{ message?: string }>): void {
    for (const m of modules) {
      for (const err of m.errors()) this.lines.push(`FAIL ${m.moduleId}: ${String(err.message).split('\n')[0]}`);
    }
    for (const err of unhandled) this.lines.push(`FAIL unhandled: ${String(err.message).split('\n')[0]}`);
    for (const line of this.lines) console.log(line);
    console.log(`${this.passed} passed, ${this.failed} failed`);
  }
}
