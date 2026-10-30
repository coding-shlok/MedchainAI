# Blockchain demo: how to present it (about 10 minutes)

## Before you walk in
1. Plug in the laptop. Close other heavy apps.
2. Run it once at home: it takes about 1 to 2 minutes.
3. Keep `MedChainAI_Blockchain_Dashboard.html` (in Downloads) as a backup. It opens in any browser, offline.

## Command to run live
```bash
cd /Users/pratikshah/Downloads/medchain-ai
source .venv/bin/activate
python demo/blockchain_demo.py --pause
```
`--pause` waits for Enter between stages so you can talk. The dashboard opens in the browser at the end.

## Talk track
| Min | Do | Say |
|---|---|---|
| 0-1 | Slide or dashboard top | Hospitals train one skin-cancer model without sharing images. The blockchain makes the training history tamper-evident and enforces the rules, so nobody has to trust the server. |
| 1-2 | Stage 1 | A fresh local Ethereum chain (Hardhat) starts and 3 contracts deploy: ParticipantRegistry (who, stake, reputation), FLOrchestrator (rounds, hash chain), IncentiveToken (rewards). |
| 2-4 | Stage 2 | 10 hospitals, 8 rounds. Every round is startRound, submitUpdate, updateReputation, finalizeRound, distributeRewards: 182 real transactions. 3 hospitals attack with poisoned updates. Only hashes go on-chain, never weights. |
| 4-5 | Dashboard, section 2 (Python brain) | The blockchain does not judge anyone: Python does, off-chain (reputation.py). Drag the round slider: honest hospitals agree with the group (positive cosine), the three attackers point the opposite way (negative cosine), so their score collapses and they are rejected. Only that verdict goes on-chain. Then section 3: each block stores its model hash and its parent's; the red hospitals are rejected for four rounds, then banned. Accuracy stays about 96%. |
| 5-6 | Stage 3 | The auditor rebuilds history from the chain's event log only and checks 5 properties (C1 to C5). It passes. `verifyLineage()` on the contract returns true. |
| 6-7 | Stage 4 / dashboard "Tamper" button | Change one number in a stored model file. The chain is untouched, but re-hashing the file no longer matches the on-chain hash, so check C1 fails. Restore it and it passes. |
| 7-9 | Stage 5 | Attack the contracts: a stranger starting a round, rewriting a finished round, submitting twice, bad weights, a banned hospital. Every one is refused by the contract with a revert reason. |
| 9-10 | Dashboard section 4 | Gas: submitUpdate about 190k to 220k gas, independent of model size, because only 32-byte hashes are stored. |

## Honest limits (say them first)
- It is a single local test chain (Hardhat), not a public or multi-node network. There is no real consensus or network latency.
- The contracts are not security-audited.
- The training in this demo is on a small synthetic benchmark so it finishes in about a minute. The real ISIC image results use a simulated chain; only gas and the contract tests are on the real EVM.
- Attacks present from round 0 are caught cleanly. Attacks that start later are handled poorly by the current trust settings.

## Questions to expect
- Why not store the model on-chain? Cost: roughly a billion gas per round for a ResNet-50. Hash on-chain, file off-chain.
- Is this decentralised? No: an admin account starts and finalises rounds (a consortium setting). The chain stops the admin from cheating in specific ways (weights must sum to 1, no rewriting finished rounds) and makes other cheating detectable.
- Who can stop an attacker making 100 identities? Only the stake requirement; it makes identities costly, not impossible.
- Why Solidity and Hardhat? Standard tooling and an exact gas metric.
- What does the blockchain not do? It cannot judge whether a model update is good; the trust score does that off-chain.
