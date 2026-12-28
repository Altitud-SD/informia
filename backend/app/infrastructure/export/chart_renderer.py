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
    plt.rcParams["font.family"] = "sans-serif"
    plt.rcParams["font.sans-serif"] = ["Arial", "DejaVu Sans"]
    ax.axhspan(90, 109, color="#E5E7EB", alpha=0.6)
    ax.axhline(100, color="#4B5563", linestyle="--", linewidth=0.8)
    ax.plot(labels, values, marker="o", color="#000000", linewidth=2.0, markersize=5.5)

    for idx, val in enumerate(values):
        ax.annotate(
            f"{int(val) if val.is_integer() else val}",
            (idx, val),
            textcoords="offset points",
            xytext=(0, 8),
            ha="center",
            fontsize=8.5,
            fontweight="bold",
            color="#000000",
        )

    ax.set_ylim(40, 160)
    ax.set_yticks(range(40, 161, 20))
    ax.set_title(title, fontsize=10, fontweight="bold", color="#000000", pad=10)
    ax.grid(axis="y", linestyle=":", color="#9CA3AF", alpha=0.6)
    ax.tick_params(colors="#000000")
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.spines["left"].set_color("#000000")
    ax.spines["bottom"].set_color("#000000")
    plt.xticks(fontsize=8.5)
    plt.yticks(fontsize=8)
    plt.tight_layout()

    buffer = BytesIO()
    fig.savefig(buffer, format="png", dpi=200)
    plt.close(fig)
    buffer.seek(0)
    return buffer
