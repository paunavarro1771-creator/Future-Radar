import json, re, time, unicodedata, urllib.request, urllib.parse
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor

OUT=Path("data/academy-crests.json")
def norm(s):
    s=re.sub(r'\b(?:U\s?-?\d{1,2}|Under\s?\d{1,2})\b','',s,flags=re.I)
    s=unicodedata.normalize("NFKD",s).encode("ascii","ignore").decode().lower()
    return re.sub(r'[^a-z0-9]+',' ',s).strip()
def api(**params):
    url="https://www.wikidata.org/w/api.php?"+urllib.parse.urlencode(dict(params,format="json"))
    for attempt in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"FutureRadarFC/1.0 (academy crest catalogue)"}),timeout=25) as r:
                return json.load(r)
        except Exception:
            time.sleep(2**attempt)
    return {}
def resolve(item):
    key, name=item
    hits=api(action="wbsearchentities",search=name,language="en",limit=8).get("search",[])
    ids=[x["id"] for x in hits if x.get("id")]
    if not ids:return key,None
    entities=api(action="wbgetentities",ids="|".join(ids),props="labels|aliases|claims|descriptions",languages="en|es|fr|de|it|pt").get("entities",{})
    candidates=[]
    for q,e in entities.items():
        labels=[x["value"] for x in e.get("labels",{}).values()]+[x["value"] for a in e.get("aliases",{}).values() for x in a]
        if key not in {norm(x) for x in labels}:continue
        desc=" ".join(x["value"] for x in e.get("descriptions",{}).values()).lower()
        if not re.search(r'football|soccer|fútbol|futbol|fußball|calcio|futebol',desc):continue
        for claim in e.get("claims",{}).get("P154",[]):
            file=claim.get("mainsnak",{}).get("datavalue",{}).get("value")
            if isinstance(file,str) and claim.get("rank")!="deprecated":
                candidates.append({"url":"https://commons.wikimedia.org/wiki/Special:FilePath/"+urllib.parse.quote(file,safe="")+"?width=180","source":"https://www.wikidata.org/wiki/"+q,"file":file})
                break
    return key,candidates[0] if len(candidates)==1 else None
def main():
    players=json.loads(Path("future-radar-players.json").read_text())
    clubs={norm(p["club"]):re.sub(r'\b(?:U\s?-?\d{1,2}|Under\s?\d{1,2})\b','',p["club"],flags=re.I).strip() for p in players if p.get("club")}
    cache=json.loads(OUT.read_text()) if OUT.exists() else {}
    pending=[(k,v) for k,v in clubs.items() if k not in cache]
    with ThreadPoolExecutor(max_workers=3) as pool:
        for key,result in pool.map(resolve,pending):
            if result:cache[key]=result
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(json.dumps(cache,ensure_ascii=False,indent=2,sort_keys=True)+"\n")
    print(f"Resolved {len(cache)} / {len(clubs)}; unresolved {len(set(clubs)-set(cache))}")
if __name__=="__main__":main()
