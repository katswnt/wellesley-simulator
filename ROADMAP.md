# Roadmap

Goals for the Wellesley College Simulator, in the order they will be worked. This file records what is wanted and the rules for sequencing. Detailed task lists are added under each phase as it is planned.

## Sequencing rules

1. **Exterior first.** The exterior is finished to full fidelity before interior work starts.
2. **College buildings are the scope.** Town buildings are context, not a fidelity target.
3. **Size parity with Stanford is no longer a goal.** The build may grow, since interiors make this map larger than Stanford's.

## Release 1: exterior preview

A public, exterior-only build that looks convincing, with interiors marked as coming soon. This goes out before anything else.

- [ ] Interiors switched off behind one flag, with "Interiors coming soon" wherever a visitor would have entered.
- [ ] Transfer-size cap tied to Stanford's build removed (`tools/build.mjs`), along with the README text that frames it as a release check.
- [ ] Town buildings reduced to plain massing.
- [ ] The most visible exterior defects fixed, landmark buildings first.
- [ ] Arches and colonnades walkable wherever the fix is mechanical.
- [ ] French House entrance corrected. Full accuracy follows in Phase 1, once references are in hand.
- [ ] Published from this repository on a host the owner controls.

## Phase 1: Exterior, to 100% fidelity

### Correctness

- [ ] Walkable arches and colonnades. Every arch, arcade, colonnade and covered passage on a College building should be passable on foot.
- [ ] Window and door placement on every College building, matched to references.
- [ ] Clipping: no geometry intersecting or showing through where it should not.

### Buildings

- [ ] French House, built accurately.
- [ ] Butler Boathouse docks.
- [ ] College-owned buildings off the main campus get the same treatment as those on it.

### Grounds

- [ ] Flowers and plants in many more spots across campus.
- [ ] The botanical gardens, including the H. H. Hunnewell Arboretum on campus.
- [ ] The Hunnewell estate's topiary garden across Lake Waban.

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
- [ ] Kat's dorm rooms in Beebe Hall. Room numbers and photographs to come from Kat.
- [ ] The rare books room and the archives in Clapp Library.

## Easter eggs

To add when the place each one belongs to is built.

- [ ] A warning when you try to swim in Lake Waban: it is full of lead, snapping turtles and first-years' pennies.
- [ ] The 9¾ passage with the trans flag. Probably out the back of Green Hall; Kat has photographs.
- [ ] The rare books room and the archives in Clapp Library.
- [ ] The carillon plays "America the Beautiful".

## Decisions

- **Off-campus buildings:** town buildings become plain massing; College-owned ones are built properly.
- **Hunnewell:** both gardens are wanted. The topiary garden across the lake is the one meant by "the Hunnewell garden".

## Open questions

- Davis Museum works: public-domain works only, or everything on display?
- Professors' offices: generic offices by department, or named individuals' offices?
