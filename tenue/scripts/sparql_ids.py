import json,urllib.request,urllib.parse,sys,time
sys.path.insert(0,'.')
from titles import T
UA={"User-Agent":"TenueOfficeGame/0.1 (https://github.com/; noncommercial education project)","Accept":"application/sparql-results+json"}
def sparql(qs):
    u="https://query.wikidata.org/sparql?"+urllib.parse.urlencode({"query":qs})
    for i in range(5):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60))
        except Exception as e: err=e; time.sleep(5*(i+1))
    raise err
items=json.load(open('data/list.json'))
titles=sorted({t for n,c in items for t in T[n]})
vals=" ".join('"%s"@en'%t.replace('"','\\"') for t in titles)
qs="""SELECT ?t ?item ?desc ?links WHERE { VALUES ?t { %s }
 ?a schema:about ?item; schema:isPartOf <https://en.wikipedia.org/>; schema:name ?t.
 OPTIONAL{?item schema:description ?desc FILTER(lang(?desc)="en")}
 OPTIONAL{?item wikibase:sitelinks ?links} }"""%vals
r=sparql(qs)
found={}
for b in r['results']['bindings']:
    found[b['t']['value']]=dict(qid=b['item']['value'].rsplit('/',1)[1],desc=b.get('desc',{}).get('value'),sitelinks=int(b.get('links',{}).get('value',0)))
json.dump(found,open('data/qids.json','w'),ensure_ascii=False,indent=1)
print(len(found),'of',len(titles)); print('MISSING:',[t for t in titles if t not in found])
