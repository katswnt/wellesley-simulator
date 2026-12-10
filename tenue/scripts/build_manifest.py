"""Build data/objects.json (the asset manifest) and fill entries.json object/room.
Every entry gets exactly one primary object; objects may carry many entries."""
import json, pathlib
D = pathlib.Path(__file__).resolve().parent.parent / "data"
# id: (label, room, stop, hero, route, candidate, license, entries)
OBJ = {
 "coatrack": ("Coat rack, Studio 54 coat-check tag in a pocket","ante","Front door",False,"build","","ours",["Studio 54"]),
 "aeron": ("Aeron chair (1994 original)","ante","Assistant's desk",True,"buy","https://www.cgtrader.com/3d-models/furniture/chair/herman-miller-aeron-chair","check: Royalty Free unverified; trade dress",[]),
 "adesk": ("Assistant's desk","ante","Assistant's desk",False,"build","","ours",[]),
 "msgpad": ("'While you were out' pad","ante","Assistant's desk",True,"data","","ours",["Bob Packwood","Gennifer Flowers","Jack Kevorkian","Squeaky Fromme","Jessica Hahn","Jean Harris","Jerry Falwell","Anna Nicole Smith"]),
 "newspaper": ("Morning papers (fictional mastheads)","ante","Assistant's desk",True,"data","","ours",["George Wallace","Eldridge Cleaver","Angela Davis","Ruth Ginsburg","Donna Shalala","Marian Wright Edelman","PETA","Special K"]),
 "fax": ("Fax machine","ante","Assistant's desk",True,"cc","https://sketchfab.com/3d-models/semi-vintage-fax-machine-3d-model-c0e57e9137504e81a81131f727c45ec9","CC BY (credit)",[]),
 "ansmach": ("Answering machine","ante","Assistant's desk",True,"cc","https://sketchfab.com/3d-models/answering-machine-de06095a3b4d46f09b218cdb51b51a0f","check",[]),
 "envelope": ("Interoffice envelope","ante","Assistant's desk",True,"data","","ours",[]),
 "pages": ("Wall of pages (next issue's layouts)","ante","Assistant's desk",True,"data","","ours",["Tina Brown","James Truman","Holly Brubach","S. I. Newhouse"]),
 "flyers": ("Flyers pinned by the door","ante","Front door",True,"data","","ours",["Wigstock","Stonewall","BAM","MOCA/MoMA/La Mama"]),
 "edesk": ("Editor's desk, parchment top","office","Editor's desk",False,"build","","ours",["Jean Michel Frank"]),
 "rolodex": ("Rolodex","office","Editor's desk",True,"cc","https://opengameart.org/content/rolodex","CC0",["Barry Diller","David Geffen","Michael Ovitz","Michael Eisner","CAA","Ed Schlossberg","Eileen Ford"]),
 "calendar": ("Desk calendar with reservations","office","Editor's desk",True,"data","","ours",["Spago","Wolfgang Puck","Claridge's","The Connaught","Chateau Marmont","\"44\"","The Raleigh","Esalen","St. Barts","South Beach"]),
 "seating": ("Dinner seating chart and place cards","office","Editor's desk",True,"data","","ours",["Anne Bass","C. Z. Guest","Gayfryd Steinberg","Tina Chow"]),
 "phone": ("Phone","office","Editor's desk",True,"cc","https://sketchfab.com/3d-models/1990s-office-phone-dd8c0d799c614231b95a30ee0aa63c10","CC BY (credit)",[]),
 "hermes": ("Hermès desk set (no logo)","office","Editor's desk",True,"build","","ours; trade dress caution",["Hermès"]),
 "ashtray": ("Ashtray of matchbooks","office","Editor's desk",True,"build","","ours; matchbooks from templates",["Siegfried & Roy"]),
 "galleys": ("Bound galleys","office","Editor's desk",True,"data","","ours",["Jay McInerney","Susan Minot","Mona Simpson","Jamaica Kincaid"]),
 "programs": ("Theater programs and ticket stubs","office","Editor's desk",True,"data","","ours",["Wendy Wasserstein","Anna Deavere Smith","Karen Finley","Peter Martins"]),
 "postcards": ("Postcards tucked in the blotter","office","Editor's desk",True,"data","","ours",["Palais-Royal","Place des Vosges","Père Lachaise"]),
 "tizio": ("Tizio lamp","office","Editor's desk",False,"cc","https://flyingarchitecture.com/3d-models/light-06","check",[]),
 "echair": ("Editor's chair","office","Editor's desk",False,"buy","","check",[]),
 "sofa": ("LC2 sofa","office","Seating area",True,"build","","ours (no free sofa found); trade dress caution",[]),
 "lc2a": ("LC2 armchairs (2)","office","Seating area",True,"cc","https://cgtrader.com/free-3d-models/furniture/chair/lc2-poltrona-armchair","Royalty Free No AI; extraction clause",["Le Corbusier"]),
 "ctable": ("Parchment coffee table","office","Seating area",True,"build","","ours",[]),
 "mags": ("Magazines on the coffee table","office","Seating area",True,"data","","ours + public-domain 1920s Vogue scans",["The Face","Out"]),
 "wiggle": ("Wiggle Side Chair","office","Seating area",True,"build","https://www.cgtrader.com/3d-models/furniture/chair/easy-edge-wiggle-side-chair-by-vitra","check, or build",["Frank Gehry"]),
 "redwall": ("The red wall","office","Seating area",False,"build","","ours",["Diana Vreeland"]),
 "genthe": ("Framed Genthe photograph of Isadora Duncan","office","Seating area",True,"pd","https://www.loc.gov/pictures/collection/agc/scope.html","LoC: no known restrictions (check item)",["Isadora Duncan (How did she die?)"]),
 "crates": ("Art crates (Gagosian, Mary Boone)","office","Art crates",True,"build","","ours; small credited images on cards",["Larry Gagosian","Mary Boone","Francesco Clemente","Eric Fischl","Cy Twombly","Anselm Kiefer","Jenny Holzer","Freud: Bella, Lucian, Sigmund"]),
 "wegman": ("Wegman print, back to the room","office","Art crates",True,"build","","ours",["William Wegman"]),
 "lighttable": ("Light table, contact sheets, slides","office","Art crates",True,"data","","ours; small credited images on cards",["Richard Avedon","Irving Penn","Cecil Beaton","Annie Leibovitz","Herb Ritts","Steven Meisel","Robert Mapplethorpe","Cindy Sherman"]),
 "shelf": ("Bookshelf (door to the screening room)","office","Bookshelf",True,"data","","spines ours; PD texts from Gutenberg",["April is the cruellest month","For a long time I used to go to bed early","Mrs. Dalloway","The Magic Mountain","The Good Soldier","Tom Jones","Henry Fielding","Molly Bloom","Ezra Pound","André Gide","Our Lady of the Flowers","Marguerite Duras","Vladimir Nabokov","Humbert Humbert","Sylvia Plath","Frank O'Hara","American Psycho","Bret Easton Ellis","Fear of Flying","Day of the Locust","Even Cowgirls Get the Blues","Ken Kesey","Barbarians at the Gate","Fran Lebowitz","Janet Malcolm","Quentin Crisp","Randy Shilts","Larry Kramer","Louis Kahn"]),
 "radio": ("Radio and CD tower","office","Window",True,"build","","fictional station; PD 1920s records",["Marian Anderson","The White Album","Courtney Love","Eddie Vedder","Evan Dando","Juliana Hatfield","Anthony Kiedis"]),
 "window": ("Window on Madison Avenue","office","Window",False,"cc","","Poly Haven HDRI (CC0) + Freesound CC0",[]),
 "hero": ("Rack of hero looks","closet","Closet",True,"sew","","ours (Marvelous Designer/CLO); no copied prints or logos",["Azzedine Alaïa","Christian Lacroix","Jean Paul Gaultier","Rei Kawakubo","Romeo Gigli","Karl Lagerfeld","DKNY","Dolce & Gabbana","Paul Smith"]),
 "bags": ("Garment bags on a rolling rack","closet","Closet",False,"build","","ours",["Haute Couture"]),
 "shoes": ("Shoe shelf and bags","closet","Closet",True,"buy","","check; no logos",["Manolo Blahnik","Prada"]),
 "pinboard": ("Pinboard: Polaroids (faces cropped), seating chart","closet","Closet",True,"data","","ours; names only",["Kate Moss","Iman","Christy Turlington","Veronica Webb","Niki Taylor","Veruschka"]),
 "vanity": ("Vanity","closet","Closet",True,"build","","ours",["Oribe","Prescriptives"]),
 "screen": ("Screen","cinema","Screening room",True,"data","","small stills; official trailers embedded",["8 1/2","La Dolce Vita","Breathless","The Seventh Seal","Jules and Jim","Norma Desmond","Eve Harrington"]),
 "cans": ("Film cans","cinema","Screening room",True,"build","","labels ours",["Jean-Luc Godard","Bernardo Bertolucci","Fassbinder","Wim Wenders","Jim Jarmusch","John Cassavetes","Billy Wilder","Pedro Almodóvar","Robert Altman","Derek Jarman","Neil Jordan","Stephen Frears","Jane Campion","David Lynch","Gus Van Sant","John Waters"]),
 "vhs": ("VHS and laserdisc shelf","cinema","Screening room",True,"build","","labels ours",["Pink Flamingos","Paris, Texas","Trash, Heat, Flesh","The Conformist"]),
 "schedule": ("Typed screening schedule with cast notes","cinema","Screening room",True,"data","","ours",["Leonardo DiCaprio","Liam Neeson","Ben Stiller","Charlotte Rampling","Gena Rowlands","Dominique Sanda","Jean Seberg","Andrew Shue","Ashley Hamilton","Sandra Bernhard","Jon Stewart","Hattie McDaniel"]),
 "marquee": ("Letter-board marquee","cinema","Screening room",True,"data","","ours",[]),
 "seats": ("Screening seats","cinema","Screening room",False,"build","","ours",[]),
 "projector": ("Projector","cinema","Screening room",False,"cc","","check",[]),
}
E = json.load(open(D/"entries.json"))
byname = {e["name"]: e for e in E}
seen = {}
for oid,(label,room,stop,hero,route,cand,lic,ents) in OBJ.items():
    for n in ents:
        assert n in byname, f"unknown entry {n!r} in {oid}"
        assert n not in seen, f"{n} in both {seen.get(n)} and {oid}"
        seen[n] = oid
missing = [e["name"] for e in E if e["name"] not in seen]
assert not missing, f"unassigned: {missing}"
for e in E:
    oid = seen[e["name"]]; e["object"] = oid; e["room"] = OBJ[oid][1]
json.dump(E, open(D/"entries.json","w"), ensure_ascii=False, indent=1)
objs = [dict(id=k,label=v[0],room=v[1],stop=v[2],hero=v[3],route=v[4],candidate=v[5],license=v[6],
             entries=[byname[n]["id"] for n in v[7]],status="planned") for k,v in OBJ.items()]
json.dump(objs, open(D/"objects.json","w"), ensure_ascii=False, indent=1)
from collections import Counter
print(len(objs),"objects;",sum(o["hero"] for o in objs),"close-up; routes:",dict(Counter(o["route"] for o in objs)))
print("entries assigned:",len(seen))
