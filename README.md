# Roam Ledger

An exact finite association-search audit related to Xu et al., *Roaming Free in the VR World with MP2*, USENIX ATC2025. [Paper and authors](https://www.usenix.org/conference/atc25/presentation/xu).

96 authored scenarios, six users, three access points, 729 assignments each. Strongest-two-link pruning misses the discrete model oracle in37scenarios. Two adaptive expansion rounds leave10gaps. Against equal unique-assignment budget hash-order search:46wins,5losses,45ties. These are descriptive results under an independent single-Gaussian special case, not wireless measurements, the original MP2 implementation or a new general algorithm.

See [protocol](PROTOCOL.md), [reading ledger](READING.md), [findings](FINDINGS.md), `PAPER_SOURCE.json` and original `results/first/`. Protocol and independent checker were committed before scoring. Fresh full output bytes match. No downloaded paper is redistributed. No original implementation was obtained or claimed run. Attribution remains with the paper authors; no endorsement is implied.

## Verify and serve

```sh
python -m pip install -r requirements.txt
python study/check_seals.py
python study/check.py
node study/check_site.mjs
python -m http.server 8000 --directory website
```

To make a new, separately named reproduction:

```sh
python study/run.py --directory results/new-run
```

Original evidence is sealed; do not overwrite or regenerate it silently. The browser shows saved model outcomes and computes manual assignment totals from verified AP-subset tables. Its export carries the authored inputs, selected assignment, AP calculations and scope. It changes no real network.

## Interface checks and remaining limits

All96 scenario selectors visited in the browser; all five method controls, manual user movement/undo, actual downloaded export, complete729mark landscape, link matrix, registered expansion steps and keyboard skip checked. 390/800width layouts have no document overflow. A real missing-case404 hides calculations/export, and restored retry works. PureNode checks all69,984assignment projections. Axe4.10.3: zero violations/41passes in both themes;10SVGtext contrast incompletes remain. Spoken screen-reader, OS reduced-motion and native200%zoom are not verified. Reduced-motion CSS is present; no autoplay is used. These are scoped checks, not accessibility certification.
