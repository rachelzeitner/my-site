import os
from functools import partialmethod
import daft


class dag(daft.PGM):
    def __init__(self, *args, **kwargs):
        daft.PGM.__init__(self, *args, **kwargs)

    latNode = partialmethod(
        daft.PGM.add_node,
        scale=1.3,
        aspect=2.6,
        fontsize=10,
        plot_params={"facecolor": "aliceblue"},
    )
    detNode = partialmethod(
        daft.PGM.add_node,
        aspect=4.6,
        fontsize=9.5,
        alternate=True,
        plot_params={"facecolor": "aliceblue"},
    )


os.makedirs("public/images/capstone", exist_ok=True)

pgm = dag(dpi=150, alternate_style="outer")
pgm.latNode("avg", "Average daily demand\n(drawn once for the week)", 1.8, 2.5, scale=1.5, aspect=3.4)
pgm.latNode("d", "Daily demand\n(around that average)", 1.8, 1.0, scale=1.5, aspect=3.2)
pgm.detNode("p62", "Week's profit\nif 62 loaves a day", 6.2, 1.55, scale=1.45, aspect=3.6)
pgm.detNode("p88", "Week's profit\nif 88 loaves a day", 6.2, 0.45, scale=1.45, aspect=3.6)
pgm.add_edge("avg", "d")
pgm.add_edge("d", "p62")
pgm.add_edge("d", "p88")
pgm.add_plate([-0.4, 0.35, 4.4, 1.35], label="each of the 7 days", shift=-0.1)
pgm.render()
pgm.savefig("public/images/capstone/inventory-dag.png", dpi=300, facecolor="white")
print("saved public/images/capstone/inventory-dag.png")
