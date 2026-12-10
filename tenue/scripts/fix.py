import json,sys
sys.path.insert(0,'.')
from sq import sparql
miss={'Anne Bass':'Anne Bass','Barbarians at the Gate: The Fall of RJR Nabisco':'Barbarians at the Gate','Gayfryd Steinberg':'Gayfryd Steinberg','Holly Brubach':'Holly Brubach','Humbert Humbert':'Humbert Humbert','Lynette Fromme':'Squeaky Fromme','Norma Desmond':'Norma Desmond','Oribe Canales':'Oribe','S. I. Newhouse Jr.':'Si Newhouse','The Conformist (film)':'The Conformist 1970 film','The Connaught':'Connaught hotel London','Veruschka von Lehndorff':'Veruschka'}
for t,s in miss.items():
    q='''SELECT ?item ?label ?desc ?art WHERE { SERVICE wikibase:mwapi { bd:serviceParam wikibase:api "EntitySearch"; wikibase:endpoint "www.wikidata.org"; mwapi:search "%s"; mwapi:language "en". ?item wikibase:apiOutputItem mwapi:item. ?num wikibase:apiOrdinal true. }
    ?item rdfs:label ?label FILTER(lang(?label)="en") OPTIONAL{?item schema:description ?desc FILTER(lang(?desc)="en")}
    OPTIONAL{?a schema:about ?item; schema:isPartOf <https://en.wikipedia.org/>; schema:name ?art} } ORDER BY ?num LIMIT 3'''%s
    r=sparql(q)
    print('##',t)
    for b in r['results']['bindings']: print('  ',b['item']['value'].rsplit('/',1)[1],b['label']['value'],'|',b.get('desc',{}).get('value'),'| enwiki:',b.get('art',{}).get('value'))
