"""Curated introductions: pairs of entries from different rooms with a short reason.
src: wikidata = from the Wikidata pull; known = Claude, confident; check = Claude, needs a source.
after1994 = the connection happened after the game's year, so it can't be used in-world."""
import json, pathlib
D = pathlib.Path(__file__).resolve().parent.parent / "data"
I = [
# a, b, reason, src, after1994
("The White Album","Squeaky Fromme","Charles Manson took \"Helter Skelter\" from the White Album as a prophecy; Fromme was a Manson follower.","known",False),
("Studio 54","\"44\"","Same owners: Ian Schrager and Steve Rubell opened the Royalton, home of 44, after Studio 54.","known",False),
("Ezra Pound","April is the cruellest month","Pound edited The Waste Land down to its final shape; Eliot dedicated it to him.","known",False),
("Ezra Pound","Molly Bloom","Pound championed Joyce and got Ulysses serialized in The Little Review.","known",False),
("Ezra Pound","The Good Soldier","Pound and Ford Madox Ford were close literary allies in London.","known",False),
("For a long time I used to go to bed early","Père Lachaise","Proust is buried at Père Lachaise.","known",False),
("Isadora Duncan (How did she die?)","Père Lachaise","Duncan's ashes are at Père Lachaise.","wikidata",False),
("Janet Malcolm","Sylvia Plath","Malcolm's The Silent Woman, about the battle over Plath's legacy, came out in 1994.","known",False),
("Sylvia Plath","Jean Harris","Both went to Smith College.","wikidata",False),
("Even Cowgirls Get the Blues","Gus Van Sant","Van Sant directed the 1993 film of Tom Robbins's novel.","known",False),
("Our Lady of the Flowers","Fassbinder","Fassbinder's last film, Querelle (1982), adapted Jean Genet, who wrote Our Lady of the Flowers.","known",False),
("Pedro Almodóvar","Jean Paul Gaultier","Gaultier designed the costumes for Almodóvar's Kika (1993).","known",False),
("Breathless","Jean Seberg","Seberg starred in Breathless.","known",False),
("Jean-Luc Godard","Breathless","Godard directed Breathless.","known",False),
("Marguerite Duras","Jean Seberg","Both are buried at Montparnasse Cemetery.","wikidata",False),
("Marguerite Duras","Jean-Luc Godard","Both studied at the University of Paris.","wikidata",False),
("John Cassavetes","Gena Rowlands","Married; she starred in his films.","known",False),
("Billy Wilder","Norma Desmond","Wilder made Sunset Boulevard; Norma Desmond is its star.","known",False),
("Billy Wilder","Freud: Bella, Lucian, Sigmund","Both studied at the University of Vienna; as a young reporter Wilder tried to interview Sigmund Freud.","check",False),
("Bernardo Bertolucci","Dominique Sanda","Sanda starred in Bertolucci's The Conformist.","known",False),
("The Conformist","Bernardo Bertolucci","Bertolucci directed it (1970).","known",False),
("Bernardo Bertolucci","Francesco Clemente","Both studied at Sapienza University of Rome.","wikidata",False),
("Cy Twombly","Bernardo Bertolucci","Both died in Rome; Twombly lived there for decades.","wikidata",True),
("Robert Altman","Karl Lagerfeld","Altman's 1994 fashion satire Prêt-à-Porter was shot at the Paris collections.","check",False),
("Frank O'Hara","MOCA/MoMA/La Mama","O'Hara worked as a curator at MoMA.","known",False),
("David Geffen","Courtney Love","Hole's Live Through This (1994) came out on DGC, Geffen's label.","known",False),
("David Geffen","MOCA/MoMA/La Mama","MOCA's Geffen Contemporary is named for him (renamed 1996).","known",True),
("Michael Ovitz","CAA","Ovitz co-founded CAA and ran it in 1994.","known",False),
("Michael Ovitz","Michael Eisner","Eisner hired Ovitz as Disney president in 1995.","known",True),
("Barry Diller","David Geffen","Close friends and fellow Hollywood moguls; both on the Rolodex.","known",False),
("Tina Brown","S. I. Newhouse","Newhouse moved Brown from Vanity Fair to The New Yorker in 1992.","known",False),
("James Truman","S. I. Newhouse","Truman became Condé Nast's editorial director in 1994.","known",False),
("Tina Brown","Annie Leibovitz","Leibovitz shot Brown's most famous Vanity Fair covers, including pregnant Demi Moore (1991).","known",False),
("Jamaica Kincaid","Tina Brown","Kincaid was a New Yorker writer when Brown took over; she quit over Brown in 1996.","known",False),
("Diana Vreeland","Veruschka","Vreeland made Veruschka a star at Vogue in the 1960s.","known",False),
("Diana Vreeland","Richard Avedon","Avedon worked with Vreeland for decades; Funny Face is loosely about them.","known",False),
("Richard Avedon","Karl Lagerfeld","Both received the CFDA Lifetime Achievement Award.","wikidata",False),
("Robert Mapplethorpe","Karen Finley","Both were at the center of the 1989–90 NEA culture-war fights.","known",False),
("Steven Meisel","Oribe","Oribe did the hair on many of Meisel's shoots.","check",False),
("Christy Turlington","PETA","Turlington posed for PETA's 1994 \"rather go naked than wear fur\" campaign.","check",False),
("Christy Turlington","John Waters","Both studied at New York University.","wikidata",False),
("Christy Turlington","Eileen Ford","Turlington was a Ford model.","check",False),
("Iman","Tina Brown","Both received the Great Immigrants Award.","wikidata",True),
("Jessica Hahn","Jerry Falwell","After the Jim Bakker scandal over Hahn, Falwell took over PTL in 1987.","known",False),
("Eldridge Cleaver","Angela Davis","Both were leading figures of Black radical politics; Cleaver was the Black Panthers' minister of information.","known",False),
("Hattie McDaniel","Marian Anderson","Both made history in 1939: Anderson's Lincoln Memorial concert, McDaniel's Gone with the Wind.","known",False),
("Ruth Ginsburg","Donna Shalala","Both joined the Clinton administration in 1993, Ginsburg on the Court and Shalala at HHS.","known",False),
("Ruth Ginsburg","Frank Gehry","Both worked for Columbia University.","wikidata",False),
("Wendy Wasserstein","Ben Stiller","Both went to the Calhoun School.","wikidata",False),
("Derek Jarman","Quentin Crisp","Both studied at King's College London.","wikidata",False),
("Randy Shilts","Larry Kramer","Both chronicled the AIDS crisis: And the Band Played On; The Normal Heart and ACT UP.","known",False),
("Bret Easton Ellis","Jay McInerney","The two literary brat-pack novelists of the 1980s.","known",False),
("Vladimir Nabokov","Humbert Humbert","Nabokov created him in Lolita.","known",False),
("Vladimir Nabokov","Veruschka","Both lived in Berlin.","wikidata",False),
("Frank Gehry","Wiggle chair placeholder","","skip",False),
("John Waters","Pink Flamingos","Waters made Pink Flamingos (1972).","known",False),
("John Waters","Anna Deavere Smith","Both were born in Baltimore.","wikidata",False),
("Wim Wenders","Paris, Texas","Wenders directed it (1984).","known",False),
("Jean Paul Gaultier","Hermès","Gaultier designed Hermès womenswear from 2003 to 2010.","wikidata",True),
("Jean Michel Frank","Hermès","Frank designed pieces covered in Hermès leather.","check",False),
("Spago","Wolfgang Puck","Puck's restaurant.","known",False),
("The Raleigh","South Beach","The Raleigh is an Art Deco hotel on South Beach.","known",False),
("Eric Fischl","Mary Boone","Fischl showed with Mary Boone in the 1980s.","check",False),
("Cy Twombly","Larry Gagosian","Gagosian represented Twombly.","check",False),
("Anselm Kiefer","Wim Wenders","Both received the Knight Commander's Cross of Germany's Order of Merit.","wikidata",False),
("Manolo Blahnik","Bernardo Bertolucci","Both received Spain's Gold Medal of Merit in the Fine Arts.","wikidata",False),
("Paul Smith","Cecil Beaton","Both were knighted.","wikidata",True),
("Evan Dando","Juliana Hatfield","Hatfield played bass on the Lemonheads' It's a Shame About Ray (1992).","check",False),
("Mona Simpson","Barry Diller","Both went to Beverly Hills High School.","wikidata",False),
("Sigmund placeholder","",'',"skip",False),
]
E = {e["name"]: e for e in json.load(open(D/"entries.json"))}
out=[]
for a,b,why,src,late in I:
    if src=="skip": continue
    assert a in E and b in E, (a,b)
    out.append(dict(a=E[a]["id"],b=E[b]["id"],why=why,src=src,after1994=late,
                    rooms=[E[a]["room"],E[b]["room"]]))
json.dump(out,open(D/"introductions.json","w"),ensure_ascii=False,indent=1)
from collections import Counter
print(len(out),"introductions;",dict(Counter(o["src"] for o in out)),"; after 1994:",sum(o["after1994"] for o in out),
      "; same room:",sum(o["rooms"][0]==o["rooms"][1] for o in out))
