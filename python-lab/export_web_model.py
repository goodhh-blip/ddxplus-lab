"""从 Python 模型导出浏览器端 model.js。"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "python-lab"))

from data import load_dataset
from bayes import estimate_network
from tree import build_tree


def main():
    train, test, features, labels = load_dataset()
    network = estimate_network(train, features, labels)
    label_keys = list(labels)
    feature_keys = list(features)

    priors = {label: network["Disease"]["cpt"][(label,)] for label in label_keys}
    cpt = {}
    for feature in feature_keys:
        cpt[feature] = {}
        for label in label_keys:
            cpt[feature][label] = {
                "0": network[feature]["cpt"][(label, 0)],
                "1": network[feature]["cpt"][(label, 1)],
            }

    tree = build_tree(train, [*feature_keys, "age", "sex"], max_depth=4, min_leaf=8)

    cases = []
    for label in label_keys:
        count = 0
        for row in test:
            if row["label"] == label and count < 6:
                cases.append(row)
                count += 1

    model = {
        "features": [{"key": key, "name": features[key]} for key in feature_keys],
        "labels": [{"key": key, "name": labels[key]} for key in label_keys],
        "priors": priors,
        "cpt": cpt,
        "tree": tree,
        "cases": cases,
        "ageValues": ["未成年", "18–39", "40–64", "65+"],
        "sexValues": ["女", "男"],
    }

    web = ROOT / "web"
    web.mkdir(exist_ok=True)
    text = "window.MODEL = " + json.dumps(model, ensure_ascii=False) + ";" + chr(10)
    (web / "model.js").write_text(text, encoding="utf-8")
    print("wrote web/model.js", len(text), "bytes; cases", len(cases))


if __name__ == "__main__":
    main()
