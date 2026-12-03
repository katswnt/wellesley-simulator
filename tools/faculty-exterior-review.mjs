// The individual address points are inside the stated game polygons. Each
// photo was compared separately with its observed 2025 roof and walking view.
const roster='https://sites.google.com/wellesley.edu/faculty-housing/faculty-housing-facilities/apartment-buildings';
const town=id=>'http://wellesley.jfryan.net/PRCResidential.aspx?PropID='+id;
const group=town(6063);
const addresses='https://arcgisserver.digital.mass.gov/arcgisserver/rest/services/AGOL/MassGIS_Master_Address_Points/MapServer/0';
const reference=(id,footprint,source,photoDate,observed,flora,comparison,parcel,positionProof)=>({
  id,footprint,source,photoDate,observed,flora,comparison,parcel,positionProof,addressSource:addresses,status:'checked'
});
export const facultyExteriorReview=[
  reference('cheever-house',16,'http://wellesley.jfryan.net/Wellesley/Images/MAP%20152%20PHOTOS/152-001%20frnt2013.jpg','2013 Town assessor photograph',
    'The Pines has a pale three-story main block, shuttered windows, a tall round-headed opening over the columned porch, and brick chimneys. A low white balustrade borders the approach.',
    'Clipped shrubs flank the steps. The drive crosses an open lawn with small ornamental and mature trees.',
    'The simulator places the principal portico on the west frontage and the veranda around the curved south end. The 2013 photograph shows the veranda open in front of the enclosed main block. The rear wall reaches the eaves and the steep survey curtains over it are omitted; its windows project ahead of the wall. Their exact arrangement remains approximate.',
    town(6551),'The assessor names The Pines and Cheever House on parcel 152-1. The state point for 828 Washington Street falls inside this footprint. The rounded south-end porch corresponds to the 2025 aerial.'),
  reference('hallowell-house',181,roster,'College housing photograph at 670 Washington Street',
    'Red-brown gables flank a narrow half-timbered bay with pale infill. A long shed dormer breaks the roof beside it.',
    'A leafless tree crosses the gables in the College photograph. Low plantings follow the foreground.',
    'The repeated gables, pale timber panels and dormer face the open lawn. The dense foreground tree and the finer timber pattern differ from the photograph.',
    group,'The Town record identifies Hallowell at 670 Washington Street. Both state and Town address points fall inside this footprint. The gabled projections correspond to the 2025 aerial.'),
  reference('horton-house',218,'http://wellesley.jfryan.net/Wellesley/Images/MAP%20138%20PHOTOS/138-005%20Hor1.JPG','Town assessor photograph of Horton House',
    'Steep red-brick gables meet gray pitched roofs. A broad pale two-story bay has three windows on each level and a brick panel between them.',
    'A large leafless tree stands on the street lawn. Hedges and rounded shrubs flank the pale bay and entrance.',
    'The pale bay and low entrance face Washington Street on the red-brick wing. Roof slopes and smaller gable details are simplified.',
    group,'The assessor identifies its photograph as Horton on parcel 138-5. The state and Town points for 666 Washington Street are inside this footprint. The College winter photograph shows the same window bay.'),
  reference('ridgeway-apartments',159,roster,'College housing photograph at 2 Norfolk Terrace',
    'The former factory has a dark, shingled front with tall rows of white-trimmed sash windows. A pale band separates the lower part of the building from the upper stories.',
    'A mature deciduous tree shades the sidewalk and low shrubs grow along the building edge.',
    'Two projecting bays, cream horizontal trim and a low stone terrace sit below the surveyed roof. Shingle weathering, window proportions and individual shrubs remain approximate.',
    town(5108),'The parcel record names 2–8 Norfolk Terrace as Ridgeway and lists the separate house at 18 Weston Road. The state address points for Nos. 2, 4, 6 and 8 are in the Ridgeway footprint; the Town’s separate No. 18 marker is about 20 m outside it.'),
  reference('shepard-house',206,roster,'College housing photograph at 668 Washington Street',
    'The long light-colored building has steep, repeated gables, dark recessed window bays and grouped pale-framed sash windows.',
    'A clipped hedge runs parallel to the facade, beside an open grass strip and the campus walk.',
    'Four pale gables, two dark glazed vestibules, a brick stack and the clipped hedge follow the east frontage. Leaf-on trees contrast with the winter College image.',
    group,'The assessor identifies Shepard at 668 Washington Street. Both state and Town address points are inside this footprint. The pale multi-gabled frontage matches the repeated projections visible in the aerial.'),
  reference('west-lodge',295,'https://wellesleyhistory.wordpress.com/2014/01/30/the-gates-of-wellesley-college/','College Archives photograph and street view published in 2014',
    'The archive photograph shows a steep gable with pierced trim, an upstairs window pair, a projecting three-window bay and a narrow chimney. The later photograph shows a pale mottled wall and dark window frames through tree cover.',
    'A large spruce and leafy deciduous trees screen much of the lodge from the public sidewalk in the 2014 article. Low shrubs meet the lawn.',
    'The simulated gatehouse has a projecting window bay, a cross gable and an evergreen at the measured east-lawn crown. The gable details rely on the archival view. Foliage obscures the current trim.',
    town(8805),'The state point for 280 Central Street falls inside this footprint at the northwest edge of the campus. The article identifies both views as West Lodge. Its Town parcel includes the wider campus.')
];
