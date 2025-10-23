# Wellness Vitality Protocol

Building a more connected approach to personal health management through decentralized wellness tracking on the Stacks blockchain.

## What This Project Does

The Wellness Vitality Protocol provides individuals with cryptographically secured personal health monitoring capabilities. Users maintain complete control over their wellness data while tracking three fundamental health dimensions: rest cycles, hydration patterns, and meditation practices. The system calculates a continuous vitality index and delivers milestone rewards to encourage sustained engagement with healthy behaviors.

## Key Features

**Personal Wellness Dashboard**
- Track essential health indicators without intermediaries
- Monitor rest duration (hours slept)
- Quantify daily hydration intake
- Record mindfulness meditation sessions

**Adaptive Health Scoring**
- Dynamic vitality calculation based on personal objectives
- Real-time wellness assessment
- Consistency-based scoring adjustments
- Progress visualization

**Achievement Recognition System**
- Unlock badges for sustained commitment
- Celebrate wellness milestones
- Track personal bests and streaks
- Immutable achievement records on-chain

**User-Centric Data Sovereignty**
- Only you access your health information
- Principal-based authentication and privacy
- Verifiable and transparent record-keeping
- No corporate data harvesting

## Smart Contract Architecture

### Data Model

The protocol maintains several interconnected data registries:

- **Account Registry**: User profile storage with vitality scores and consistency metrics
- **Wellness Records**: Daily health metric snapshots timestamped and immutable
- **Health Targets**: Personal goal definitions for rest, hydration, and meditation
- **Achievement Registry**: Badge definitions and requirement thresholds
- **Milestone Acquisitions**: User achievement history with timestamps

### Core Functions

**Initialization**
```clarity
(setup-achievement-catalog)
```
Sets up the achievement system with six milestone types at contract launch.

**Data Recording**
```clarity
(log-daily-wellness restfulness fluid-intake mindfulness)
```
Record your daily health metrics. Validates all inputs against reasonable ranges and prevents duplicate same-day entries.

**Personal Configuration**
```clarity
(configure-health-targets rest-goal fluid-goal mindfulness-goal)
```
Define your personal wellness targets for the vitality calculation algorithm.

**Metric Adjustment**
```clarity
(adjust-singular-metric metric-name fresh-value)
```
Modify an individual metric value for the current day if needed.

### Read-Only Queries

**Profile Information**
```clarity
(fetch-account-info user-principal)
```
Retrieve account details including join date, current vitality score, and streak data.

**Historical Records**
```clarity
(query-wellness-record user-principal query-date)
```
Access wellness metrics from any date in history.

**Objective Retrieval**
```clarity
(fetch-health-objectives user-principal)
```
View your configured health targets.

**Achievement List**
```clarity
(get-milestone-list user-principal)
```
Display all earned achievements and unlock timestamps.

## Metric Specifications

### Rest Hours
- Valid range: 0 to 24 hours
- Represents hours of sleep in a 24-hour period
- Used in vitality calculation and wellness assessment

### Fluid Intake
- Valid range: 0 to 10,000 milliliters
- Typically represents total daily water consumption
- Component of holistic health scoring

### Mindfulness Meditation
- Valid range: 0 to 1,440 minutes (24 hours)
- Records dedicated meditation or mindfulness practice time
- Third pillar of wellness calculation

## Getting Started

### Prerequisites
- Clarinet CLI installed
- Stacks testnet account (for testing)
- Basic Clarity contract knowledge

### Running Tests
```bash
clarinet test
```

### Local Testing Environment
```bash
clarinet console
```

Once in the console, deploy achievement definitions:
```clarity
(contract-call? .vitality-hub setup-achievement-catalog)
```

Then test a wellness entry:
```clarity
(contract-call? .vitality-hub log-daily-wellness u8 u2500 u30)
```

## Implementation Notes

### Vitality Scoring Algorithm

The protocol calculates your vitality score using a weighted average approach:

1. Compare each daily metric against your configured targets
2. Calculate achievement percentage for each metric (capped at 100%)
3. Average the three percentages
4. Blend with previous score (10% historical weight, 90% current performance)
5. Penalize lack of tracking (score decays by 5 points if no metrics recorded)

### Achievement System

Six achievement milestones are available:

| Achievement | Type | Requirement |
|------------|------|-------------|
| Week Warrior | Streak | 7 consecutive logged days |
| Month Master | Streak | 30 consecutive logged days |
| Century Champion | Streak | 100 consecutive logged days |
| Vitality Ascendant | Score | Vitality index reaches 50 points |
| Wellness Virtuoso | Score | Vitality index reaches 75 points |
| Peak Performance | Score | Vitality index reaches 90 points |

## Security Model

### Data Isolation
Each user's data is indexed by their principal and completely inaccessible to other parties. There is no administrative override or data exposure mechanism.

### Immutability
All historical records are permanent. Once recorded, metrics cannot be deleted—only updates to today's values are permitted.

### Input Validation
All metric values are validated against realistic bounds. The contract rejects obviously erroneous values (negative, impossibly high, or invalid metric types).

### One-Entry-Per-Day
Daily metrics can only be recorded once per calendar day, preventing spam and maintaining data integrity.

## Development Roadmap

- Tier 2 social features (community challenges, friend comparisons)
- Integration with wearable device APIs
- Advanced analytics and trend visualization
- Custom achievement creation
- Multi-blockchain deployment

## Technical Foundation

This project uses:
- **Clarity** language for smart contract development
- **Stacks** blockchain for decentralized execution
- **Clarinet** framework for local development and testing

## Licensing & Contributing

This is an open-source project. Contributions and suggestions are welcome. Please review the contributing guidelines before submitting pull requests.

## Support & Questions

For detailed questions about the protocol's mechanics, contract behavior, or deployment guidance, please open an issue in the repository.

---

Built with ❤️ for personal health autonomy.
