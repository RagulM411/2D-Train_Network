# Phase 01 — Project Foundation (`G0084`: 2D-Train Network)

This document establishes the foundational design, rules, state machine, configuration values, and development requirements for **G0084 (2D-Train Network)** prior to implementation.

---

## 1. G0084 Identity

- **Project Code:** `G0084`
- **Working Title:** 2D-Train Network
- **Genre:** 2D Railway Dispatch & Network Routing Simulation
- **Perspective:** 2D Top-Down Schematic / Overhead Rail Map
- **Core Fantasy:** Act as a railway network dispatcher managing switches, signals, and train routes in real time to keep rail traffic flowing safely and on schedule.
- **Visual & Audio Direction:**
  - Clean, high-contrast 2D schematic aesthetic (distinct track beds, active switch indicators, color/label-coded stations and trains).
  - Clear visual feedback for switch states, signal aspects (Go / Stop), train occupancy, and collision warnings.

---

## 2. Game Objective

- **Primary Objective:** Route incoming trains from their entry/origin points to their designated destination stations safely and efficiently.
- **Success Criteria:** Deliver the required number of trains (`targetDeliveries`) to their matching destinations within each level without exceeding the collision/derailment limit (zero-tolerance or configured lives).
- **Failure Criteria:** A train-to-train collision, derailment at an open/invalid switch, or exceeding the maximum allowed missed/wrong deliveries.

---

## 3. Railway Environment

### 3.1 Track Network
- **Track Segments:** Straight and curved rail pieces forming connected paths between nodes.
- **Junctions / Switches:** Interactive nodes where a single incoming track splits into two (or more) outgoing branches. Only one branch is active at a time; players toggle switches to route trains.
- **Signals:** Trackside control points (`GREEN` = proceed, `RED` = halt) that allow the player to hold a train before a busy junction.
- **Entry / Spawn Portals:** Edge nodes where trains enter the network according to the level's spawn schedule.

### 3.2 Train Entities
- Each train consists of a **Locomotive** (with a destination identifier/color) and optional **Cars**.
- **Properties:** `id`, `destinationId`, `speed`, `currentSegment`, `progress` (0.0 to 1.0 along segment), `direction`, `state` (`MOVING`, `STOPPED_AT_SIGNAL`, `ARRIVED`, `CRASHED`).

### 3.3 Coordinate & Grid System
- Fixed logical canvas/world space (e.g., `1280 × 720` logical units) with optional grid snapping for clean track layout and predictable collision bounds.

---

## 4. Destination System

- **Destination Stations:** Named and color-coded terminal or pass-through platforms (e.g., `Station A` [Red], `Station B` [Blue], `Station C` [Green]).
- **Matching Rule:** Each spawned train carries a visible destination badge/color matching one of the active stations in the level.
- **Arrival Handling:**
  - **Correct Destination:** Train enters the matching station, unloads/despawns cleanly, increments `deliveredCount`, and awards points.
  - **Wrong Destination:** Train enters a non-matching station; counts as a routing error (penalizes score and/or deducts a life/integrity point).

---

## 5. Gameplay Rules

1. **Player Controls:**
   - Click/tap a **Switch** to toggle its active outgoing branch (blocked if a train is currently occupying the switch).
   - Click/tap a **Signal** to toggle between `GREEN` (proceed) and `RED` (stop).
2. **Movement & Physics:**
   - Trains move continuously along their current track segment at their configured speed.
   - Trains automatically decelerate/stop at `RED` signals and resume when the signal turns `GREEN`.
3. **Collision & Derailment:**
   - Two trains occupying overlapping bounding boxes on the same or intersecting track trigger a **Collision** (`GAME_OVER` or life loss).
   - Entering a switch from an unaligned branch (if applicable) triggers a **Derailment**.
4. **Scoring:**
   - `+100` points per correct delivery.
   - `+25` time/efficiency bonus for uninterrupted routing.
   - `-50` points (or life loss) for wrong-destination arrival.

---

## 6. Two-Level Progression

### Level 1 — *Foundational Dispatch*
- **Focus:** Learn switch toggling, basic signal holds, and destination matching.
- **Network:** 1–2 entry portals, 2 destination stations (`A`, `B`), 2–3 switches.
- **Pacing:** Slower train speed, generous spawn interval, low concurrent train count (max 2–3 active).
- **Win Condition:** Complete `5` correct deliveries.

### Level 2 — *Central Hub*
- **Focus:** Multi-junction coordination, simultaneous train management, and signal timing.
- **Network:** 2–3 entry portals, 3 destination stations (`A`, `B`, `C`), 4–6 switches, crossing/shared trunk line.
- **Pacing:** Faster train speed, shorter spawn interval, higher concurrent train count (max 4–6 active).
- **Win Condition:** Complete `10` correct deliveries.

### Progression Rule
- **Level 1** is unlocked by default.
- Completing **Level 1** unlocks **Level 2**.
- Completing **Level 2** transitions the player to the **Victory** state.

---

## 7. Game States

```text
BOOT ──▶ MENU ──▶ LEVEL_SELECT ──▶ PLAYING
                      ▲               │
                      │         ┌─────┴─────┐
                      │         ▼           ▼
                      │      PAUSED    LEVEL_COMPLETE ──▶ (Next Level / VICTORY)
                      │                     │
                      └─────── GAME_OVER ◀──┘
```

| State | Description | Allowed Transitions |
| :--- | :--- | :--- |
| `BOOT` | Initialize assets, config, and canvas. | `MENU` |
| `MENU` | Title screen with Start / Level Select. | `LEVEL_SELECT`, `PLAYING` |
| `LEVEL_SELECT` | Choose between unlocked levels (Level 1, Level 2). | `PLAYING`, `MENU` |
| `PLAYING` | Active simulation loop, input handling, HUD updates. | `PAUSED`, `LEVEL_COMPLETE`, `GAME_OVER` |
| `PAUSED` | Simulation frozen; resume or return to menu. | `PLAYING`, `MENU` |
| `LEVEL_COMPLETE` | Level quota met; show summary and Next Level button. | `PLAYING` (next level), `VICTORY`, `MENU` |
| `GAME_OVER` | Collision/derailment or max errors reached; Retry or Menu. | `PLAYING` (retry), `MENU` |
| `VICTORY` | All levels (Level 1 & Level 2) completed. | `MENU`, `LEVEL_SELECT` |

---

## 8. Configuration Values

All tunable gameplay and engine constants should live in a centralized configuration module:

```json
{
  "gameId": "G0084",
  "viewport": {
    "width": 1280,
    "height": 720,
    "targetFps": 60
  },
  "gameplay": {
    "maxLives": 1,
    "switchLockWhileOccupied": true,
    "pointsPerDelivery": 100,
    "efficiencyBonus": 25,
    "wrongDestinationPenalty": 50
  },
  "levels": {
    "1": {
      "name": "Foundational Dispatch",
      "targetDeliveries": 5,
      "trainSpeed": 90,
      "spawnIntervalMs": 4500,
      "maxConcurrentTrains": 3,
      "destinations": ["A", "B"]
    },
    "2": {
      "name": "Central Hub",
      "targetDeliveries": 10,
      "trainSpeed": 120,
      "spawnIntervalMs": 3200,
      "maxConcurrentTrains": 5,
      "destinations": ["A", "B", "C"]
    }
  }
}
```

---

## 9. Development Requirements (Pre-Implementation)

1. **Tech Stack:**
   - **Runtime:** Modern Web Browser (HTML5 Canvas 2D + ES Modules / TypeScript or Vanilla JS).
   - **Build/Dev:** Zero-dependency static setup or lightweight Vite dev server.
2. **Architecture & Module Boundaries:**
   - `config/` — Centralized constants and level definitions.
   - `engine/` — Fixed-timestep game loop, state machine, input manager.
   - `world/` — Track graph, switches, signals, stations, train physics & collision detection.
   - `ui/` — HUD (score, deliveries, level indicator) and state overlays (Menu, Pause, Game Over, Victory).
3. **Verification Criteria Before Phase 02:**
   - All game states, transitions, and level configs are finalized.
   - Track graph data model supports junctions, signals, and destination nodes.
   - Collision and arrival rules are unambiguous and testable.
