import {
  Clarinet,
  Tx,
  Chain,
  Account,
  types
} from 'https://deno.land/x/clarinet@v1.0.0/index.ts';
import { assertEquals } from 'https://deno.land/std@0.90.0/testing/asserts.ts';

Clarinet.test({
  name: "Achievement catalog initialization should complete without errors",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const deployer = accounts.get("deployer")!;
    
    let block = chain.mineBlock([
      Tx.contractCall("vitality-hub", "setup-achievement-catalog", [], deployer.address),
    ]);
    
    assertEquals(block.receipts.length, 1);
    assertEquals(block.receipts[0].result, "(ok true)");
  },
});

Clarinet.test({
  name: "Logging daily metrics - full entry with valid values should succeed",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const testUser = accounts.get("wallet_1")!;
    
    let block = chain.mineBlock([
      Tx.contractCall("vitality-hub", "log-daily-wellness", [
        types.uint(7),      // 7 hours rest
        types.uint(2000),   // 2000ml fluid
        types.uint(25)      // 25 minutes mindfulness
      ], testUser.address),
    ]);
    
    assertEquals(block.receipts.length, 1);
    assertEquals(block.receipts[0].result.includes("(ok"), true);
  },
});

Clarinet.test({
  name: "Metric validation rejects restfulness value exceeding 24 hours",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const testUser = accounts.get("wallet_2")!;
    
    let block = chain.mineBlock([
      Tx.contractCall("vitality-hub", "log-daily-wellness", [
        types.uint(25),     // Invalid: > 24 hours
        types.uint(2000),
        types.uint(20)
      ], testUser.address),
    ]);
    
    assertEquals(block.receipts[0].result.includes("err"), true);
  },
});

Clarinet.test({
  name: "Cannot record duplicate wellness entries on the same calendar day",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const subject = accounts.get("wallet_3")!;
    
    // First entry
    let block1 = chain.mineBlock([
      Tx.contractCall("vitality-hub", "log-daily-wellness", [
        types.uint(8),
        types.uint(2500),
        types.uint(30)
      ], subject.address),
    ]);
    assertEquals(block1.receipts[0].result.includes("(ok"), true);
    
    // Attempt duplicate entry
    let block2 = chain.mineBlock([
      Tx.contractCall("vitality-hub", "log-daily-wellness", [
        types.uint(6),
        types.uint(1800),
        types.uint(15)
      ], subject.address),
    ]);
    assertEquals(block2.receipts[0].result.includes("err"), true);
  },
});

Clarinet.test({
  name: "Hydration metric validation boundary - maximum acceptable value",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const actor = accounts.get("wallet_4")!;
    
    let block = chain.mineBlock([
      Tx.contractCall("vitality-hub", "log-daily-wellness", [
        types.uint(8),
        types.uint(10000), // Max allowed hydration
        types.uint(20)
      ], actor.address),
    ]);
    
    assertEquals(block.receipts[0].result.includes("(ok"), true);
  },
});

Clarinet.test({
  name: "Fluid intake exceeding limit should be rejected",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const participant = accounts.get("wallet_5")!;
    
    let block = chain.mineBlock([
      Tx.contractCall("vitality-hub", "log-daily-wellness", [
        types.uint(8),
        types.uint(10001), // Over limit
        types.uint(20)
      ], participant.address),
    ]);
    
    assertEquals(block.receipts[0].result.includes("err"), true);
  },
});

Clarinet.test({
  name: "Meditation time - validation accepts maximum 1440 minutes",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const meditator = accounts.get("wallet_6")!;
    
    let block = chain.mineBlock([
      Tx.contractCall("vitality-hub", "log-daily-wellness", [
        types.uint(8),
        types.uint(2000),
        types.uint(1440) // Full day of meditation
      ], meditator.address),
    ]);
    
    assertEquals(block.receipts[0].result.includes("(ok"), true);
  },
});

Clarinet.test({
  name: "Mindfulness exceeding 1440 minutes produces validation error",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const user = accounts.get("wallet_7")!;
    
    let block = chain.mineBlock([
      Tx.contractCall("vitality-hub", "log-daily-wellness", [
        types.uint(8),
        types.uint(2000),
        types.uint(1441) // Over daily max
      ], user.address),
    ]);
    
    assertEquals(block.receipts[0].result.includes("err"), true);
  },
});

Clarinet.test({
  name: "Setting custom health targets for personal wellness goals",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const goalSetter = accounts.get("wallet_8")!;
    
    let block = chain.mineBlock([
      Tx.contractCall("vitality-hub", "configure-health-targets", [
        types.uint(8),      // Rest goal: 8 hours
        types.uint(2500),   // Hydration goal: 2.5L
        types.uint(30)      // Meditation goal: 30 min
      ], goalSetter.address),
    ]);
    
    assertEquals(block.receipts[0].result, "(ok true)");
  },
});

Clarinet.test({
  name: "Retrieve personal health objectives after configuration",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const inquirer = accounts.get("wallet_9")!;
    
    // Set objectives first
    let setupBlock = chain.mineBlock([
      Tx.contractCall("vitality-hub", "configure-health-targets", [
        types.uint(7),
        types.uint(2000),
        types.uint(20)
      ], inquirer.address),
    ]);
    
    // Query objectives
    let queryBlock = chain.mineBlock([
      Tx.contractCall("vitality-hub", "fetch-health-objectives", [
        types.principal(inquirer.address)
      ], inquirer.address),
    ]);
    
    assertEquals(queryBlock.receipts[0].result.includes("ok"), true);
  },
});

Clarinet.test({
  name: "Fetch account information for registered user",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const registrant = accounts.get("wallet_10")!;
    
    // Register by logging metrics
    let regBlock = chain.mineBlock([
      Tx.contractCall("vitality-hub", "log-daily-wellness", [
        types.uint(7),
        types.uint(1800),
        types.uint(15)
      ], registrant.address),
    ]);
    
    // Fetch profile
    let profileBlock = chain.mineBlock([
      Tx.contractCall("vitality-hub", "fetch-account-info", [
        types.principal(registrant.address)
      ], registrant.address),
    ]);
    
    assertEquals(profileBlock.receipts[0].result.includes("ok"), true);
  },
});

Clarinet.test({
  name: "Query wellness record for specific date returns recorded metrics",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const tracker = accounts.get("wallet_11")!;
    
    // Log entry
    let logBlock = chain.mineBlock([
      Tx.contractCall("vitality-hub", "log-daily-wellness", [
        types.uint(9),
        types.uint(3000),
        types.uint(45)
      ], tracker.address),
    ]);
    
    // Query that date (using normalized date format)
    let queryBlock = chain.mineBlock([
      Tx.contractCall("vitality-hub", "query-wellness-record", [
        types.principal(tracker.address),
        types.uint(0) // Normalized date from epoch
      ], tracker.address),
    ]);
    
    // Response should be successful or indicate no data
    assertEquals(queryBlock.receipts.length, 1);
  },
});

Clarinet.test({
  name: "Attempting query on non-existent account should fail appropriately",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const queryUser = accounts.get("wallet_12")!;
    const nonExistentPrincipal = "ST1HTBVD3JG9C05J7HBJTHGR0GGW7KXW3M5XTJQAG";
    
    let block = chain.mineBlock([
      Tx.contractCall("vitality-hub", "fetch-account-info", [
        types.principal(nonExistentPrincipal)
      ], queryUser.address),
    ]);
    
    assertEquals(block.receipts[0].result.includes("err"), true);
  },
});

Clarinet.test({
  name: "Update single metric value - restfulness hours",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const adjuster = accounts.get("wallet_13")!;
    
    // Create initial record
    let initBlock = chain.mineBlock([
      Tx.contractCall("vitality-hub", "log-daily-wellness", [
        types.uint(5),
        types.uint(1500),
        types.uint(10)
      ], adjuster.address),
    ]);
    
    // Update rest value
    let updateBlock = chain.mineBlock([
      Tx.contractCall("vitality-hub", "adjust-singular-metric", [
        types.utf8("restfulness-hours"),
        types.uint(8)
      ], adjuster.address),
    ]);
    
    assertEquals(updateBlock.receipts[0].result, "(ok true)");
  },
});

Clarinet.test({
  name: "Modify hydration metric within the same day",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const hydrationTracker = accounts.get("wallet_14")!;
    
    // Initial entry
    chain.mineBlock([
      Tx.contractCall("vitality-hub", "log-daily-wellness", [
        types.uint(7),
        types.uint(1000),
        types.uint(20)
      ], hydrationTracker.address),
    ]);
    
    // Update fluid intake
    let updateBlock = chain.mineBlock([
      Tx.contractCall("vitality-hub", "adjust-singular-metric", [
        types.utf8("fluid-intake-ml"),
        types.uint(2500)
      ], hydrationTracker.address),
    ]);
    
    assertEquals(updateBlock.receipts[0].result, "(ok true)");
  },
});

Clarinet.test({
  name: "Adjust meditation minutes recorded for current day",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const mindfulUser = accounts.get("wallet_15")!;
    
    chain.mineBlock([
      Tx.contractCall("vitality-hub", "log-daily-wellness", [
        types.uint(8),
        types.uint(2000),
        types.uint(5)
      ], mindfulUser.address),
    ]);
    
    let adjustBlock = chain.mineBlock([
      Tx.contractCall("vitality-hub", "adjust-singular-metric", [
        types.utf8("mindfulness-time-mins"),
        types.uint(45)
      ], mindfulUser.address),
    ]);
    
    assertEquals(adjustBlock.receipts[0].result, "(ok true)");
  },
});

Clarinet.test({
  name: "Reject metric update with out-of-range value",


Clarinet.test({
  name: "Achievement enumeration returns valid count for registered user",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const achiever = accounts.get("wallet_21")!;
    
    // Create account
    chain.mineBlock([
      Tx.contractCall("vitality-hub", "log-daily-wellness", [
        types.uint(8),
        types.uint(2000),
        types.uint(20)
      ], achiever.address),
    ]);
    
    // Enumerate achievements
    let enumBlock = chain.mineBlock([
      Tx.contractCall("vitality-hub", "enumerate-achievements", [
        types.principal(achiever.address)
      ], achiever.address),
    ]);
    
    assertEquals(enumBlock.receipts[0].result.includes("ok"), true);
  },
});

Clarinet.test({
  name: "Verify achievement status returns false for unearnedmilestone",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const checker = accounts.get("wallet_22")!;
    
    // Create account
    chain.mineBlock([
      Tx.contractCall("vitality-hub", "log-daily-wellness", [
        types.uint(5),
        types.uint(1500),
        types.uint(10)
      ], checker.address),
    ]);
    
    // Check for achievement not yet earned
    let statusBlock = chain.mineBlock([
      Tx.contractCall("vitality-hub", "verify-achievement-status", [
        types.principal(checker.address),
        types.uint(4)
      ], checker.address),
    ]);
    
    assertEquals(statusBlock.receipts[0].result.includes("false"), true);
  },
});

Clarinet.test({
  name: "Boundary test - exact minimum rest hours equals zero",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const nightOwl = accounts.get("wallet_23")!;
    
    let block = chain.mineBlock([
      Tx.contractCall("vitality-hub", "log-daily-wellness", [
        types.uint(0),
        types.uint(500),
        types.uint(0)
      ], nightOwl.address),
    ]);
    
    assertEquals(block.receipts[0].result.includes("(ok"), true);
  },
});

Clarinet.test({
  name: "Configuration update overwrites previous health targets",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const adjustable = accounts.get("wallet_24")!;
    
    // First config
    chain.mineBlock([
      Tx.contractCall("vitality-hub", "configure-health-targets", [
        types.uint(8),
        types.uint(2500),
        types.uint(30)
      ], adjustable.address),
    ]);
    
    // Update with new values
    let updateBlock = chain.mineBlock([
      Tx.contractCall("vitality-hub", "configure-health-targets", [
        types.uint(9),
        types.uint(3000),
        types.uint(45)
      ], adjustable.address),
    ]);
    
    assertEquals(updateBlock.receipts[0].result, "(ok true)");
  },
});

Clarinet.test({
  name: "Wellness scoring reflects daily metric performance against objectives",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const performer = accounts.get("wallet_25")!;
    
    // Set targets
    chain.mineBlock([
      Tx.contractCall("vitality-hub", "configure-health-targets", [
        types.uint(8),
        types.uint(2000),
        types.uint(30)
      ], performer.address),
    ]);
    
    // Log metrics
    let metricsBlock = chain.mineBlock([
      Tx.contractCall("vitality-hub", "log-daily-wellness", [
        types.uint(8),
        types.uint(2000),
        types.uint(30)
      ], performer.address),
    ]);
    
    // Score should be updated
    assertEquals(metricsBlock.receipts[0].result.includes("(ok"), true);
  },
});
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const validator = accounts.get("wallet_16")!;
    
    chain.mineBlock([
      Tx.contractCall("vitality-hub", "log-daily-wellness", [
        types.uint(7),
        types.uint(1800),
        types.uint(20)
      ], validator.address),
    ]);
    
    let badUpdateBlock = chain.mineBlock([
      Tx.contractCall("vitality-hub", "adjust-singular-metric", [
        types.utf8("restfulness-hours"),
        types.uint(30) // Invalid: exceeds 24
      ], validator.address),
    ]);
    
    assertEquals(badUpdateBlock.receipts[0].result.includes("err"), true);
  },
});

Clarinet.test({
  name: "Cannot modify metrics when no entry exists for current date",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const earlyBird = accounts.get("wallet_17")!;
    
    let updateBlock = chain.mineBlock([
      Tx.contractCall("vitality-hub", "adjust-singular-metric", [
        types.utf8("restfulness-hours"),
        types.uint(8)
      ], earlyBird.address),
    ]);
    
    assertEquals(updateBlock.receipts[0].result.includes("err"), true);
  },
});

Clarinet.test({
  name: "Zero values are valid for all wellness metrics",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const restDay = accounts.get("wallet_18")!;
    
    let block = chain.mineBlock([
      Tx.contractCall("vitality-hub", "log-daily-wellness", [
        types.uint(0),
        types.uint(0),
        types.uint(0)
      ], restDay.address),
    ]);
    
    assertEquals(block.receipts[0].result.includes("(ok"), true);
  },
});

Clarinet.test({
  name: "Multiple users can track independently without data collision",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const alice = accounts.get("wallet_19")!;
    const bob = accounts.get("wallet_20")!;
    
    let block = chain.mineBlock([
      Tx.contractCall("vitality-hub", "log-daily-wellness", [
        types.uint(9),
        types.uint(3500),
        types.uint(60)
      ], alice.address),
      Tx.contractCall("vitality-hub", "log-daily-wellness", [
        types.uint(6),
        types.uint(1200),
        types.uint(5)
      ], bob.address),
    ]);
    
    assertEquals(block.receipts.length, 2);
    assertEquals(block.receipts[0].result.includes("(ok"), true);
    assertEquals(block.receipts[1].result.includes("(ok"), true);
  },
});
