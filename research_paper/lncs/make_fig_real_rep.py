import json
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

R = "/Users/pratikshah/Downloads/medchain-ai/results/isic2019_binary"
hist = json.load(open(f"{R}/reputation.json"))["history"]
sizes = {k: v["num_samples"] for k, v in json.load(open(f"{R}/partition_report.json")).items()}
hospitals = sorted(sizes)
rounds = [h["round"] + 1 for h in hist]
flagged = {"hospital_01", "hospital_03"}
colors = {"hospital_00": "#2f6fed", "hospital_02": "#1f9d55", "hospital_04": "#7a8794",
          "hospital_01": "#e0453c", "hospital_03": "#e0a13c"}

fig, ax = plt.subplots(figsize=(6.4, 3.1), dpi=220)
for h in hospitals:
    ys = [e["reputation_after"].get(h) for e in hist]
    lw = 2.2 if h in flagged else 1.6
    ax.plot(rounds, ys, color=colors[h], lw=lw, label=f"{h.replace('hospital_', 'hospital ')} ({sizes[h]:,} images)")
ax.axvline(11.5, color="#888", lw=1.0, ls="--")
ax.text(11.7, 0.36, "hospitals 01 and 03\nremoved after round 11", fontsize=7, color="#555", va="top")
ax.set_xlabel("Federated round", fontsize=9)
ax.set_ylabel("Reputation", fontsize=9)
ax.set_ylim(0, 1)
ax.set_xlim(1, 20)
ax.set_xticks([1, 5, 10, 15, 20])
ax.set_title("Reputation in the clean binary run on real images (no attacker present)", fontsize=9.5)
ax.legend(fontsize=7, frameon=False, loc="upper center", bbox_to_anchor=(0.5, -0.25), ncol=3)
ax.spines["top"].set_visible(False)
ax.spines["right"].set_visible(False)
plt.tight_layout()
plt.savefig("/Users/pratikshah/Downloads/medchain_paper_assets/fig5_real_reputation.png", bbox_inches="tight", facecolor="white")
print("ok")
