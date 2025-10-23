;; Wellness Vitality Protocol
;;
;; A decentralized health and fitness tracking system that enables users to monitor
;; their personal wellness indicators, establish custom health targets, and unlock
;; achievement milestones. Built on Stacks blockchain for enhanced privacy and data autonomy.

;; Error code definitions
(define-constant fail-caller-unauthorized (err u1001))
(define-constant fail-metric-invalid (err u1002))
(define-constant fail-metric-bounds (err u1003))
(define-constant fail-objective-missing (err u1004))
(define-constant fail-metric-upper-limit (err u1005))
(define-constant fail-account-not-found (err u1006))
(define-constant fail-milestone-exists (err u1007))
(define-constant fail-duplicate-entry (err u1008))

;; Core achievement registry
(define-map achievement-registry
  { achievement-code: uint }
  {
    display-name: (string-utf8 50),
    detail: (string-utf8 255),
    type-label: (string-utf8 20),
    requirement-amount: uint
  }
)

;; User account records
(define-map account-registry
  { account-id: principal }
  {
    registration-timestamp: uint,
    vitality-score: uint,
    consistency-streak: uint
  }
)

;; Daily wellness recordings
(define-map wellness-records
  { account-id: principal, recording-date: uint }
  {
    restfulness-hours: uint,
    fluid-intake-ml: uint,
    mindfulness-time-mins: uint,
    logged-timestamp: uint
  }
)

;; Personal health objectives
(define-map health-targets
  { account-id: principal }
  {
    target-rest-hours: uint,
    target-fluid-ml: uint,
    target-mindfulness-mins: uint,
    modification-timestamp: uint
  }
)

;; User achievement records
(define-map milestone-acquisitions
  { account-id: principal, achievement-code: uint }
  {
    unlock-timestamp: uint,
    milestone-title: (string-utf8 50)
  }
)

;; ===== PUBLIC FUNCTIONS =====

;; Initialize achievement definitions on contract deployment
(define-public (setup-achievement-catalog)
  (begin
    ;; First achievement in catalog
    (map-set achievement-registry { achievement-code: u1 }
      {
        display-name: u"Week Warrior",
        detail: u"Maintain consistent logging for 7 consecutive days",
        type-label: u"streak",
        requirement-amount: u7
      }
    )
    ;; Second achievement
    (map-set achievement-registry { achievement-code: u2 }
      {
        display-name: u"Month Master",
        detail: u"Track wellness for 30 consecutive days without breaks",
        type-label: u"streak",
        requirement-amount: u30
      }
    )
    ;; Third achievement
    (map-set achievement-registry { achievement-code: u3 }
      {
        display-name: u"Century Champion",
        detail: u"Achieve 100 days of consistent wellness tracking",
        type-label: u"streak",
        requirement-amount: u100
      }
    )
    ;; Fourth achievement - score milestone
    (map-set achievement-registry { achievement-code: u4 }
      {
        display-name: u"Vitality Ascendant",
        detail: u"Reach a vitality score of 50 points",
        type-label: u"score",
        requirement-amount: u50
      }
    )
    ;; Fifth achievement
    (map-set achievement-registry { achievement-code: u5 }
      {
        display-name: u"Wellness Virtuoso",
        detail: u"Reach a vitality score of 75 points",
        type-label: u"score",
        requirement-amount: u75
      }
    )
    ;; Sixth achievement - highest score
    (map-set achievement-registry { achievement-code: u6 }
      {
        display-name: u"Peak Performance",
        detail: u"Attain a vitality score of 90 points or higher",
        type-label: u"score",
        requirement-amount: u90
      }
    )
    (ok true)
  )
)

;; Record all daily health metrics
(define-public (log-daily-wellness restfulness fluid-intake mindfulness)
  (let (
    (caller tx-sender)
    (now (unwrap-panic (get-block-info? time u0)))
    (normalized-date (normalize-date now))
    (existing-record (map-get? wellness-records { account-id: caller, recording-date: normalized-date }))
  )
    ;; Check validation before proceeding
    (asserts! (and (validate-health-input u"restfulness-hours" restfulness) 
                    (validate-health-input u"fluid-intake-ml" fluid-intake)
                    (validate-health-input u"mindfulness-time-mins" mindfulness))
      fail-metric-bounds)
    
    ;; Prevent duplicate same-day entries
    (asserts! (is-none existing-record) fail-duplicate-entry)
    
    ;; Ensure user account exists before recording
    (asserts! (is-eq (setup-account-if-needed caller) true) fail-caller-unauthorized)
    
    ;; Store the metrics
    (map-set wellness-records
      { account-id: caller, recording-date: normalized-date }
      {
        restfulness-hours: restfulness,
        fluid-intake-ml: fluid-intake,
        mindfulness-time-mins: mindfulness,
        logged-timestamp: now
      }
    )
    
    ;; Recalculate and update vitality score
    (let (
      (fresh-score (recompute-vitality-index caller))
    )
      ;; Check for achievement unlocks
      (check-and-award-milestone caller u4)
      (check-and-award-milestone caller u5)
      (check-and-award-milestone caller u6)
      (ok fresh-score)
    )
  )
)

;; Define personal wellness objectives
(define-public (configure-health-targets rest-goal fluid-goal mindfulness-goal)
  (let (
    (caller tx-sender)
    (timestamp (unwrap-panic (get-block-info? time u0)))
  )
    ;; Initialize caller if needed
    (asserts! (is-eq (setup-account-if-needed caller) true) fail-caller-unauthorized)
    
    ;; Store the objectives
    (map-set health-targets
      { account-id: caller }
      {
        target-rest-hours: rest-goal,
        target-fluid-ml: fluid-goal,
        target-mindfulness-mins: mindfulness-goal,
        modification-timestamp: timestamp
      }
    )
    (ok true)
  )
)

;; Modify a single wellness metric
(define-public (adjust-singular-metric metric-name fresh-value)
  (let (
    (caller tx-sender)
    (now (unwrap-panic (get-block-info? time u0)))
    (normalized-date (normalize-date now))
    (existing (map-get? wellness-records { account-id: caller, recording-date: normalized-date }))
  )
    ;; Validation check
    (asserts! (validate-health-input metric-name fresh-value) fail-metric-bounds)
    
    ;; Ensure a record exists for today to update
    (asserts! (is-some existing) fail-account-not-found)
    
    ;; Get the current record and update the appropriate field
    (let (
      (current (unwrap-panic existing))
      (updated (if (is-eq metric-name u"restfulness-hours")
        (merge current { restfulness-hours: fresh-value })
        (if (is-eq metric-name u"fluid-intake-ml")
          (merge current { fluid-intake-ml: fresh-value })
          (if (is-eq metric-name u"mindfulness-time-mins")
            (merge current { mindfulness-time-mins: fresh-value })
            current
          )
        )
      ))
    )
      (map-set wellness-records 
        { account-id: caller, recording-date: normalized-date }
        updated
      )
      (ok true)
    )

;; Retrieve all user milestones with achievement details
(define-read-only (enumerate-achievements (user-principal principal))
  (let (
    (has-account (map-get? account-registry { account-id: user-principal }))
  )
    (if (is-some has-account)
      (ok u6)
      fail-account-not-found
    )
  )
)

;; Validate whether user has specific achievement
(define-read-only (verify-achievement-status (user-principal principal) (achievement-code uint))
  (let (
    (achievement-record (map-get? milestone-acquisitions { account-id: user-principal, achievement-code: achievement-code }))
  )
    (if (is-some achievement-record)
      (ok true)
      (ok false)
    )
  )
)
  )
)

;; ===== READ-ONLY FUNCTIONS =====

;; Query user account information
(define-read-only (fetch-account-info user-principal)
  (let (
    (account-data (map-get? account-registry { account-id: user-principal }))
  )
    (if (is-some account-data)
      (ok (unwrap-panic account-data))
      fail-account-not-found
    )
  )
)

;; Query daily wellness data for a specific date
(define-read-only (query-wellness-record user-principal query-date)
  (let (
    (record (map-get? wellness-records { account-id: user-principal, recording-date: query-date }))
  )
    (if (is-some record)
      (ok (unwrap-panic record))
      fail-account-not-found
    )
  )
)

;; Retrieve current health objectives
(define-read-only (fetch-health-objectives user-principal)
  (let (
    (targets (map-get? health-targets { account-id: user-principal }))
  )
    (if (is-some targets)
      (ok (unwrap-panic targets))
      fail-objective-missing
    )
  )
)

;; List all earned achievements for a user
(define-read-only (get-milestone-list user-principal)
  (ok u0)
)

;; ===== PRIVATE HELPER FUNCTIONS =====

;; Create account entry if user doesn't exist yet
(define-private (setup-account-if-needed (user-principal principal))
  (if (is-some (map-get? account-registry { account-id: user-principal }))
    true
    (begin
      (map-set account-registry
        { account-id: user-principal }
        {
          registration-timestamp: (unwrap-panic (get-block-info? time u0)),
          vitality-score: u0,
          consistency-streak: u0
        }
      )
      true
    )
  )
)

;; Validate health metric against acceptable ranges
(define-private (validate-health-input (metric-identifier (string-utf8 20)) (value uint))
  (if (is-eq metric-identifier u"restfulness-hours")
    (and (>= value u0) (<= value u24))
    (if (is-eq metric-identifier u"fluid-intake-ml")
      (and (>= value u0) (<= value u10000))
      (if (is-eq metric-identifier u"mindfulness-time-mins")
        (and (>= value u0) (<= value u1440))
        false
      )
    )
  )
)

;; Convert timestamp to normalized date (seconds since epoch per day)
(define-private (normalize-date (timestamp uint))
  (let (
    (secs-daily (* u60 u60 u24))
    (day-count (/ timestamp secs-daily))
  )
    (* day-count secs-daily)
  )
)

;; Compute updated vitality score based on recent metrics and consistency
(define-private (recompute-vitality-index (user-principal principal))
  (let (
    (account (unwrap! (map-get? account-registry { account-id: user-principal }) u0))
    (objectives (unwrap! (map-get? health-targets { account-id: user-principal }) u0))
    (current-moment (unwrap-panic (get-block-info? time u0)))
    (prior-day-ts (- current-moment (* u60 u60 u24)))
    (yesterday-entry (map-get? wellness-records { account-id: user-principal, recording-date: prior-day-ts }))
  )
    (if (is-some yesterday-entry)
      (let (
        (metrics (unwrap-panic yesterday-entry))
        (rest-achievement (if (> (get target-rest-hours objectives) u0)
          (if (<= (* u100 (/ (get restfulness-hours metrics) (get target-rest-hours objectives))) u100)
            (* u100 (/ (get restfulness-hours metrics) (get target-rest-hours objectives)))
            u100)
          u0))
        (fluid-achievement (if (> (get target-fluid-ml objectives) u0)
          (if (<= (* u100 (/ (get fluid-intake-ml metrics) (get target-fluid-ml objectives))) u100)
            (* u100 (/ (get fluid-intake-ml metrics) (get target-fluid-ml objectives)))
            u100)
          u0))
        (mindfulness-achievement (if (> (get target-mindfulness-mins objectives) u0)
          (if (<= (* u100 (/ (get mindfulness-time-mins metrics) (get target-mindfulness-mins objectives))) u100)
            (* u100 (/ (get mindfulness-time-mins metrics) (get target-mindfulness-mins objectives)))
            u100)
          u0))
        (avg-attainment (/ (+ rest-achievement fluid-achievement mindfulness-achievement) u3))
        (existing-score (get vitality-score account))
        (revised-score (+ (/ existing-score u10) (* (/ avg-attainment u100) u90)))
      )
        (map-set account-registry 
          { account-id: user-principal }
          (merge account { vitality-score: revised-score })
        )
        revised-score
      )
      (let (
        (existing-score (get vitality-score account))
        (revised-score (if (> existing-score u5) (- existing-score u5) u0))
      )
        (map-set account-registry 
          { account-id: user-principal }
          (merge account { vitality-score: revised-score })
        )
        revised-score
      )
    )
  )
)

;; Check if user qualifies for achievement and award if not yet earned
(define-private (check-and-award-milestone (user-principal principal) (milestone-code uint))
  (let (
    (achievement-spec (map-get? achievement-registry { achievement-code: milestone-code }))
    (already-earned (map-get? milestone-acquisitions { account-id: user-principal, achievement-code: milestone-code }))
    (current-time (unwrap-panic (get-block-info? time u0)))
  )
    (if (and (is-some achievement-spec) (is-none already-earned))
      (let (
        (spec-details (unwrap-panic achievement-spec))
        (target-val (get requirement-amount spec-details))
        (qualifies (if (is-eq (get type-label spec-details) u"streak")
          (>= (get consistency-streak (unwrap! (map-get? account-registry { account-id: user-principal }) (begin (ok false) (err u0)))) target-val)
          (if (is-eq (get type-label spec-details) u"score")
            (>= (get vitality-score (unwrap! (map-get? account-registry { account-id: user-principal }) (begin (ok false) (err u0)))) target-val)
            false
          )
        ))
      )
        (if qualifies
          (begin
            (map-set milestone-acquisitions
              { account-id: user-principal, achievement-code: milestone-code }
              {
                unlock-timestamp: current-time,
                milestone-title: (get display-name spec-details)
              }
            )
            (ok true)
          )
          (ok false)
        )
      )
      (ok false)
    )
  )
)
