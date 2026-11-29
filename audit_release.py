"""Independent acceptance gates for the bounded 1KG Phase 3 release."""
import csv,hashlib,json,math,sqlite3,sys,time,urllib.request
from pathlib import Path
from pipeline import PANEL_N,PREFIX,parse_base
ROOT=Path(__file__).resolve().parent
SITE=ROOT/"site"
GROUPS={"AFR":"ACB ASW ESN GWD LWK MSL YRI","AMR":"CLM MXL PEL PUR","EAS":"CDX CHB CHS JPT KHV","EUR":"CEU FIN GBR IBS TSI","SAS":"BEB GIH ITU PJL STU"}
def require(ok,msg):
    if not ok: raise ValueError(msg)
def sha(path): return hashlib.sha256(path.read_bytes()).hexdigest()
def audit():
    snap=json.loads((SITE/"snapshot.json").read_text())
    raw=json.loads((SITE/"raw-1000genomas.json").read_text())
    base=parse_base((ROOT/"curated.html").read_text())["records"]
    records=snap["records"]
    old=[r for r in records if r["id"]<1000]
    new=[r for r in records if r["id"]>=1000]
    require(len(base)==len(old)==83 and all({k:r[k] for k in b}==b for r,b in zip(old,base)),"curated records changed")
    seed={r["variant"]:r["allele"] for r in base[:72]}
    require(snap["scientific_review"]==json.loads((SITE/"scientific-review.json").read_text()),"scientific review artifact mismatch")
    require(len(snap["scientific_review"]["records"])==7 and all(r["review_status"] for r in records),"scientific review coverage")
    require(len(records)==317 and len(new)==234 and len(seed)==9,"coverage")
    require(len({r["id"] for r in records})==317,"duplicate ids")
    lookup={(r["variant"],r["population_code"]):r for r in new}
    require(set(lookup)=={(rs,"1KG-"+p) for rs in seed for p in PANEL_N},"coverage pairs")
    require(snap["ingestion"]["retrieved_at"]==raw["retrieved_at"],"retrieval mismatch")
    require(set(raw["payloads"])==set(seed),"raw marker coverage")
    zeros=0; reconciled=0; maximum_delta=0
    def counts(payload,code,target):
        values={}
        for row in payload["populations"]:
            if row["population"]!=PREFIX+code: continue
            a=row["allele"]
            c=row["allele_count"]
            require(type(c)==int and c>=0,"invalid count")
            require(a not in values or values[a]==c,"conflicting duplicate")
            values[a]=c
        require(bool(values),"absent population "+code)
        den=sum(values.values())
        require(den>0,"empty denominator")
        return values.get(target,0),den,target not in values
    for rs,target in seed.items():
        payload=raw["payloads"][rs]
        require(payload["name"]==rs,"rsID mismatch")
        for group, members in GROUPS.items():
            ac=an=0
            for code in members.split():
                c,n,omitted=counts(payload,code,target)
                row=lookup[rs,"1KG-"+code]
                require(n==2*PANEL_N[code],"incomplete autosomal panel")
                require(row["allele"]==target and row["allele_count"]==c and row["n_alleles"]==n,"count mismatch")
                require(math.isclose(row["frequency"],c/n,rel_tol=0,abs_tol=1e-12),"frequency mismatch")
                require(row["n_individuals"] is None,"individual counts inferred")
                zeros+=int(omitted)
                ac+=c;an+=n
            c,n,_=counts(payload,group,target)
            require((ac,an)==(c,n),"superpopulation reconciliation "+rs+" "+group)
            curated=[r for r in base if r["variant"]==rs and r["population_code"]==group and r["allele"]==target]
            require(len(curated)==1,"missing curated benchmark")
            d=abs(curated[0]["frequency"]-ac/an)
            require(d<=0.0005+1e-10,"curated benchmark exceeds rounding "+rs+" "+group)
            maximum_delta=max(maximum_delta,d);reconciled+=1
    require(parse_base((SITE/"index.html").read_text())==snap,"HTML vs JSON")
    with (SITE/"observacoes.csv").open(encoding="utf-8",newline="") as f: rows=list(csv.DictReader(f))
    require(len(rows)==len(records),"CSV count")
    for row,r in zip(rows,records):
        require(set(row)==set(r) and all(row[k]==("" if v is None else str(v)) for k,v in r.items()),"CSV field mismatch")
    with sqlite3.connect(SITE/"observatorio.sqlite") as con:
        require(con.execute("PRAGMA integrity_check").fetchone()[0]=="ok","SQLite integrity")
        require(not con.execute("PRAGMA foreign_key_check").fetchall(),"SQLite foreign keys")
        rows=con.execute("SELECT id,metadata,frequency,n_alleles,allele_count FROM observation ORDER BY id").fetchall()
        require(len(rows)==317,"SQLite count")
        for id,meta,f,an,ac in rows:
            r=next(x for x in records if x["id"]==id)
            require(json.loads(meta)==r and (f,an,ac)==(r["frequency"],r["n_alleles"],r["allele_count"]),"SQLite field mismatch")
    manifest={"status":"passed","curated":83,"automated":234,"total":317,"populations":26,"variants":9,"derived_zeros":zeros,"complete_denominators":234,"superpopulation_reconciliations":reconciled,"max_curated_difference_pp":100*maximum_delta,"retrieved_at":raw["retrieved_at"],"ensembl_release":raw["ensembl_release"],"files":{n:sha(SITE/n) for n in ("index.html","snapshot.json","observacoes.csv","observatorio.sqlite","raw-1000genomas.json","scientific-review.json")}}
    (SITE/"manifest.json").write_text(json.dumps(manifest,indent=2,sort_keys=True)+"\n")
    print("ACCEPTANCE",json.dumps(manifest,sort_keys=True))
def public(url):
    # Test the exact bytes served, not only deployment metadata.
    expected=json.loads((SITE/"manifest.json").read_text())
    for attempt in range(8):
        try:
            for name,digest in expected["files"].items():
                req=urllib.request.Request(url.rstrip("/")+"/"+name+"?sha="+digest[:16],headers={"Cache-Control":"no-cache","User-Agent":"Observatorio-release-audit"})
                with urllib.request.urlopen(req,timeout=20) as res:
                    require(res.status==200 and hashlib.sha256(res.read()).hexdigest()==digest,"public hash mismatch "+name)
            print("PUBLIC VERIFIED",len(expected["files"]),"files")
            return
        except (OSError,ValueError) as exc:
            if attempt==7: raise
            print("retry",attempt+1,str(exc));time.sleep(10)
if __name__=="__main__":
    if len(sys.argv)>1: public(sys.argv[1])
    else: audit()
