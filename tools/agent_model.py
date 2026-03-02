"""
agent_model.py — Layer 3 Tool
Mesa Agent-Based Model for pedestrian crowd simulation.
Architecture SOP: architecture/03-agent-simulation.md
"""
import random
import networkx as nx
import mesa


# Density thresholds — from gemini.md §2.5 (INVARIANT)
CRUSH_DENSITY      = 5.0   # people/m² — agents stop moving
CONGESTION_DENSITY = 4.0   # people/m² — agents slow to 50%


class PedestrianAgent(mesa.Agent):
    """
    Represents a single pedestrian navigating toward the nearest exit.
    - step(): find shortest path to exit, move one node, slow/stop at high density
    """

    def __init__(self, unique_id: int, model: "CrowdModel", start_node: str):
        super().__init__(unique_id, model)
        self.current_node = start_node
        self.reached_exit = False
        self.path: list[str] = []

    def step(self):
        if self.reached_exit:
            return

        # Compute path to nearest exit if we don't have one or it's stale
        if not self.path or self.current_node not in self.path:
            self.path = self._find_path_to_exit()
            if not self.path:
                return  # trapped — no path to any exit

        # Check current density — stop if crush level
        current_density = self.model.zone_density(self.current_node)
        if current_density >= CRUSH_DENSITY:
            return  # agent stops (crush simulation)

        # Slow at congestion level — 50% chance to skip move
        if current_density >= CONGESTION_DENSITY:
            if random.random() < 0.5:
                return

        # Move to next node on path
        if len(self.path) > 1:
            next_node_idx = self.path.index(self.current_node) + 1
            if next_node_idx < len(self.path):
                next_node = self.path[next_node_idx]
                self.model.move_agent(self, self.current_node, next_node)
                self.current_node = next_node

                # Check if reached exit
                if self.model.G.nodes[self.current_node].get("type") == "exit":
                    self.reached_exit = True

    def _find_path_to_exit(self) -> list[str]:
        """Dijkstra to nearest exit node. Returns node list or []."""
        exits = [
            n for n, d in self.model.G.nodes(data=True) if d.get("type") == "exit"
        ]
        best_path = []
        best_len = float("inf")
        for exit_node in exits:
            try:
                path = nx.shortest_path(
                    self.model.G,
                    source=self.current_node,
                    target=exit_node,
                    weight=None,
                )
                if len(path) < best_len:
                    best_len = len(path)
                    best_path = path
            except nx.NetworkXNoPath:
                continue
        return best_path


class CrowdModel(mesa.Model):
    """
    Simulates N pedestrian agents flowing through a NetworkX venue graph.
    Records per-zone agent counts at each timestep.
    """

    def __init__(
        self,
        G: nx.DiGraph,
        crowd_size: int = 1000,
        timesteps: int = 50,
        agent_speed: float = 1.4,
    ):
        super().__init__()
        self.G = G
        self.crowd_size = crowd_size
        self.timesteps = timesteps
        self.agent_speed = agent_speed
        self.schedule = mesa.time.RandomActivation(self)

        # zone_population: {zone_id: set of agent unique_ids}
        self.zone_population: dict[str, set] = {n: set() for n in G.nodes}

        # Snapshots recorded at each timestep
        self.snapshots: list[dict] = []

        # Spawn agents at entry nodes
        entry_nodes = [n for n, d in G.nodes(data=True) if d.get("type") == "entry"]
        if not entry_nodes:
            entry_nodes = list(G.nodes)[:1]  # fallback: first node

        for i in range(crowd_size):
            start = random.choice(entry_nodes)
            agent = PedestrianAgent(i, self, start)
            self.schedule.add(agent)
            self.zone_population[start].add(i)

    def zone_density(self, node_id: str) -> float:
        """Current density for a zone in people/m²."""
        area = max(self.G.nodes[node_id].get("area_m2", 25.0), 1.0)
        count = len(self.zone_population.get(node_id, set()))
        return count / area

    def move_agent(self, agent: PedestrianAgent, from_node: str, to_node: str):
        """Update zone_population when an agent moves."""
        self.zone_population.get(from_node, set()).discard(agent.unique_id)
        if to_node in self.zone_population:
            self.zone_population[to_node].add(agent.unique_id)

    def step(self):
        self.schedule.step()

    def run(self) -> list[dict]:
        """
        Run the full simulation and return snapshots list.
        Each snapshot: {t: int, zone_counts: {zone_id: int}}
        """
        for t in range(self.timesteps):
            self.step()
            snapshot = {
                "t": t,
                "zone_counts": {
                    node: len(pop)
                    for node, pop in self.zone_population.items()
                },
            }
            self.snapshots.append(snapshot)
        return self.snapshots
