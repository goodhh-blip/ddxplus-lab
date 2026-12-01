"""DDXPlus 实验核心正确性测试。"""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "python-lab"))

from data import load_dataset
from bayes import estimate_network, infer
from tree import build_tree, predict, rules, tree_size


def main():
    train, test, features, labels = load_dataset()
    assert (len(train), len(test), len(features), len(labels)) == (4000, 1000, 16, 5)

    network = estimate_network(train, features, labels)
    assert len(network) == 17
    assert abs(sum(network["Disease"]["cpt"].values()) - 1.0) < 1e-9
    for feature in features:
        cpt = network[feature]["cpt"]
        for label in labels:
            assert abs(cpt[label, 0] + cpt[label, 1] - 1.0) < 1e-9, (feature, label)

    posterior, z, trace = infer(network, "Disease", {"E_201": 1, "E_123": 0})
    assert abs(sum(p for _, p in posterior) - 1.0) < 1e-9
    assert len(trace) == 14

    tree = build_tree(train, [*features, "age", "sex"], max_depth=4, min_leaf=8)
    assert sum(rule["n"] for rule in rules(tree)) == len(train)
    assert tree_size(tree) == {"nodes": 17, "leaves": 9, "depth": 4}
    assert predict(tree, {})["fallback"] is True

    print("all model tests passed")


if __name__ == "__main__":
    main()
