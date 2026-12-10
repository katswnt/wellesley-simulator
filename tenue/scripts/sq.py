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
