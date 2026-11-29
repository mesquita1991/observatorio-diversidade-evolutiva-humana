import unittest
from pipeline import POPS,PREFIX,PANEL_N,normalize
def fixture():
    return {"populations":[{"population":PREFIX+p,"allele":a,"frequency":f,"allele_count":n} for p in POPS for a,f,n in [("A",.5,PANEL_N[p]),("G",.5,PANEL_N[p])]]}
class Tests(unittest.TestCase):
    def test_normal(self):
        self.assertEqual(len(normalize(fixture(),"A")),26)
        self.assertEqual(normalize(fixture(),"A")["YRI"],(.5,216,108))
    def test_duplicate(self):
        x=fixture();x["populations"].append(x["populations"][0].copy())
        self.assertEqual(len(normalize(x,"A")),26)
    def test_conflict(self):
        x=fixture();x["populations"].append(dict(x["populations"][0],frequency=.3))
        with self.assertRaises(ValueError): normalize(x,"A")
    def test_missing(self):
        x=fixture();x["populations"].pop()
        with self.assertRaises(ValueError): normalize(x,"A")
    def test_wrong_count(self):
        x=fixture();x["populations"][0]["allele_count"]=1
        with self.assertRaises(ValueError): normalize(x,"A")
    def test_missing_count(self):
        x=fixture();x["populations"][0].pop("allele_count")
        self.assertIsNone(normalize(x,"A")["ACB"][1])

    def test_derived_zero(self):
        x=fixture()
        x["populations"]=[r for r in x["populations"] if not (r["population"]==PREFIX+"CDX" and r["allele"]=="A")]
        for r in x["populations"]:
            if r["population"]==PREFIX+"CDX": r.update(frequency=1,allele_count=2*PANEL_N["CDX"])
        self.assertEqual(normalize(x,"A")["CDX"],(0.0,186,0))
    def test_missing_not_zero(self):
        x=fixture()
        x["populations"]=[r for r in x["populations"] if not (r["population"]==PREFIX+"CDX" and r["allele"]=="A")]
        for r in x["populations"]:
            if r["population"]==PREFIX+"CDX": r.update(frequency=1,allele_count=185)
        with self.assertRaises(ValueError): normalize(x,"A")
    def test_target_unknown(self):
        with self.assertRaises(ValueError): normalize(fixture(),"T")
