# Roadmap

Goals for the Wellesley College Simulator, in the order they will be worked. This file records what is wanted and the rules for sequencing. Detailed task lists are added under each phase as it is planned.

## Sequencing rules

1. **Exterior first.** The exterior is finished to full fidelity before interior work starts.
2. **College buildings are the scope.** Town buildings are context, not a fidelity target.
3. **Size parity with Stanford is no longer a goal.** The build may grow, since interiors make this map larger than Stanford's.

## Phase 0: Housekeeping

- [ ] Remove the transfer-size cap tied to Stanford's build (`tools/build.mjs`) and the README text that frames it as a release check.

## Phase 1: Exterior, to 100% fidelity

### Correctness

- [ ] Walkable arches and colonnades. Many are blocked today. Every arch, arcade, colonnade and covered passage on a College building should be passable on foot.
- [ ] Window and door placement on every College building, matched to references.
- [ ] Clipping: no geometry intersecting or showing through where it should not.

### Buildings

- [ ] French House, built accurately.
- [ ] Butler Boathouse docks.
- [ ] Off-campus buildings. They are in poor shape now. Treatment to be decided (see open questions).

### Grounds

- [ ] Flowers and plants in many more spots across campus.
- [ ] The botanical gardens.
- [ ] The Hunnewell garden.

### Campus systems

- [ ] Weather controls: let the player choose the weather, in addition to the live observation.
- [ ] The carillon in Galen Stone Tower.

## Phase 2: Interiors, high fidelity

Starts when Phase 1 is complete.

### Navigation

- [ ] Hallways that make each building accurately navigable, replacing the invented connecting halls.
- [ ] Professors' offices.

### Places

- [ ] Davis Museum, including the works on display.
- [ ] The tunnel system.
- [ ] The gym (Keohane Sports Center).
- [ ] Kat's dorm rooms.
- [ ] The rare books room and the archives in Clapp Library.

## Easter eggs

To add when the place each one belongs to is built.

- [ ] A warning when you try to swim in Lake Waban: it is full of lead, snapping turtles and first-years' pennies.
- [ ] The 9¾ passage with the trans flag.
- [ ] The rare books room and the archives in Clapp Library.
- [ ] The carillon plays "America the Beautiful".

## Open questions

- Which garden is "the Hunnewell garden": the H. H. Hunnewell Arboretum on campus, or the Hunnewell estate's topiary garden across Lake Waban?
- Which residence halls and room numbers are "my dorm rooms", and are there photographs to work from?
- Where is the 9¾ passage, and what does it look like?
- Off-campus buildings: remove them, reduce them to plain massing, or repair them?
- Davis Museum works: public-domain works only, or everything on display?
- Professors' offices: generic offices by department, or named individuals' offices?
