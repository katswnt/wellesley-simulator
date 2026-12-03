// West porch of Waban House, based on the NIOST office photograph and 2025 aerial.
export const wabanPorch=[232.1,733.4,235.1,738.35];
// The south wall extends beyond the old four-corner map outline. Keep this
// single outline shared by map painting, walking and roof-contact collision.
export const wabanFootprint=[[235.1,731.4],[249.1,731.4],[249.1,746.2],[238.94,746.2],[238.32,747.28],[235.72,747.28],[235.1,746.2],[233.1,746.2],[233.1,738.4],[235.1,738.4]];
export const wabanPorchPassage=(x,z,feet=-Infinity)=>x>232.25&&x<234.95&&z>733.6&&z<738.15&&feet<38.7;
export const wabanPorchHeight=(x,z,ground)=>wabanPorchPassage(x,z,ground(x,z))?ground(x,z)+.12:null;
