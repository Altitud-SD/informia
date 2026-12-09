from io import BytesIO
from typing import Any

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt


def render_cognitive_profile_chart(
    chart_series: list[dict[str, Any]],
    title: str,
) -> BytesIO | None:
    if len(chart_series) < 2:
        return None

    labels = [str(item["label"]) for item in chart_series]
    values = [float(item["value"]) for item in chart_series]

    fig, ax = plt.subplots(figsize=(6.4, 2.8), dpi=200)
    ax.axhspan(90, 109, color="#DEECEC", alpha=0.6)
    ax.axhline(100, color="#94A3B8", linestyle="--", linewidth=0.8)
    ax.plot(labels, values, marker="o", color="#468486", linewidth=2.2, markersize=6)

    for idx, val in enumerate(values):
        ax.annotate(
            f"{int(val) if val.is_integer() else val}",
            (idx, val),
            textcoords="offset points",
            xytext=(0, 8),
            ha="center",
            fontsize=8.5,
            fontweight="bold",
            color="#2E5658",
        )

    ax.set_ylim(40, 160)
    ax.set_yticks(range(40, 161, 20))
    ax.set_title(title, fontsize=10, fontweight="bold", color="#468486", pad=10)
    ax.grid(axis="y", linestyle=":", alpha=0.5)
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    plt.xticks(fontsize=8.5)
    plt.yticks(fontsize=8)
    plt.tight_layout()

    buffer = BytesIO()
    fig.savefig(buffer, format="png", dpi=200)
    plt.close(fig)
    buffer.seek(0)
    return buffer
