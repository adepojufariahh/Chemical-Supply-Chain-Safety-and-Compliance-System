;; Chemical Registry Contract
;; Manages the core database of chemical substances with hazard classifications

;; Constants
(define-constant CONTRACT-OWNER tx-sender)
(define-constant ERR-NOT-AUTHORIZED (err u100))
(define-constant ERR-CHEMICAL-EXISTS (err u101))
(define-constant ERR-CHEMICAL-NOT-FOUND (err u102))
(define-constant ERR-INVALID-INPUT (err u103))

;; Data Variables
(define-data-var next-chemical-id uint u1)

;; Data Maps
(define-map chemicals
  { chemical-id: (string-ascii 20) }
  {
    name: (string-utf8 100),
    cas-number: (string-ascii 20),
    molecular-formula: (string-ascii 50),
    hazard-class: uint,
    safety-rating: uint,
    regulatory-status: (string-ascii 20),
    created-by: principal,
    created-at: uint,
    updated-at: uint
  }
)

(define-map chemical-properties
  { chemical-id: (string-ascii 20) }
  {
    physical-state: (string-ascii 10),
    boiling-point: int,
    melting-point: int,
    density: uint,
    ph-level: uint,
    flash-point: int,
    auto-ignition-temp: int
  }
)

(define-map authorized-users principal bool)

;; Authorization Functions
(define-private (is-authorized (user principal))
  (or (is-eq user CONTRACT-OWNER)
      (default-to false (map-get? authorized-users user))))

(define-public (add-authorized-user (user principal))
  (begin
    (asserts! (is-eq tx-sender CONTRACT-OWNER) ERR-NOT-AUTHORIZED)
    (ok (map-set authorized-users user true))))

(define-public (remove-authorized-user (user principal))
  (begin
    (asserts! (is-eq tx-sender CONTRACT-OWNER) ERR-NOT-AUTHORIZED)
    (ok (map-delete authorized-users user))))

;; Core Functions
(define-public (register-chemical
  (chemical-id (string-ascii 20))
  (name (string-utf8 100))
  (cas-number (string-ascii 20))
  (molecular-formula (string-ascii 50))
  (hazard-class uint)
  (safety-rating uint))
  (begin
    (asserts! (is-authorized tx-sender) ERR-NOT-AUTHORIZED)
    (asserts! (is-none (map-get? chemicals { chemical-id: chemical-id })) ERR-CHEMICAL-EXISTS)
    (asserts! (and (> (len chemical-id) u0) (<= (len chemical-id) u20)) ERR-INVALID-INPUT)
    (asserts! (and (> hazard-class u0) (<= hazard-class u9)) ERR-INVALID-INPUT)
    (asserts! (<= safety-rating u5) ERR-INVALID-INPUT)

    (map-set chemicals
      { chemical-id: chemical-id }
      {
        name: name,
        cas-number: cas-number,
        molecular-formula: molecular-formula,
        hazard-class: hazard-class,
        safety-rating: safety-rating,
        regulatory-status: "pending",
        created-by: tx-sender,
        created-at: block-height,
        updated-at: block-height
      })
    (ok chemical-id)))

(define-public (update-chemical
  (chemical-id (string-ascii 20))
  (name (string-utf8 100))
  (hazard-class uint)
  (safety-rating uint)
  (regulatory-status (string-ascii 20)))
  (let ((chemical (unwrap! (map-get? chemicals { chemical-id: chemical-id }) ERR-CHEMICAL-NOT-FOUND)))
    (asserts! (is-authorized tx-sender) ERR-NOT-AUTHORIZED)
    (asserts! (and (> hazard-class u0) (<= hazard-class u9)) ERR-INVALID-INPUT)
    (asserts! (<= safety-rating u5) ERR-INVALID-INPUT)

    (map-set chemicals
      { chemical-id: chemical-id }
      (merge chemical {
        name: name,
        hazard-class: hazard-class,
        safety-rating: safety-rating,
        regulatory-status: regulatory-status,
        updated-at: block-height
      }))
    (ok true)))

(define-public (set-chemical-properties
  (chemical-id (string-ascii 20))
  (physical-state (string-ascii 10))
  (boiling-point int)
  (melting-point int)
  (density uint)
  (ph-level uint)
  (flash-point int)
  (auto-ignition-temp int))
  (begin
    (asserts! (is-authorized tx-sender) ERR-NOT-AUTHORIZED)
    (asserts! (is-some (map-get? chemicals { chemical-id: chemical-id })) ERR-CHEMICAL-NOT-FOUND)
    (asserts! (<= ph-level u14) ERR-INVALID-INPUT)

    (map-set chemical-properties
      { chemical-id: chemical-id }
      {
        physical-state: physical-state,
        boiling-point: boiling-point,
        melting-point: melting-point,
        density: density,
        ph-level: ph-level,
        flash-point: flash-point,
        auto-ignition-temp: auto-ignition-temp
      })
    (ok true)))

;; Read Functions
(define-read-only (get-chemical (chemical-id (string-ascii 20)))
  (map-get? chemicals { chemical-id: chemical-id }))

(define-read-only (get-chemical-properties (chemical-id (string-ascii 20)))
  (map-get? chemical-properties { chemical-id: chemical-id }))

(define-read-only (is-chemical-registered (chemical-id (string-ascii 20)))
  (is-some (map-get? chemicals { chemical-id: chemical-id })))

(define-read-only (get-hazard-level (chemical-id (string-ascii 20)))
  (match (map-get? chemicals { chemical-id: chemical-id })
    chemical (some (get hazard-class chemical))
    none))

(define-read-only (get-safety-rating (chemical-id (string-ascii 20)))
  (match (map-get? chemicals { chemical-id: chemical-id })
    chemical (some (get safety-rating chemical))
    none))
