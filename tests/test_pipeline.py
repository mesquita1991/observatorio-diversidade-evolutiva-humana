import unittest
from pipeline import POPS,PREFIX,normalize
def fixture():
    return {"populations":[{"population":PREFIX+p,"allele":a,"frequency":f,"count":n} for p in POPS for a,f,n in [("A",.25,50),("G",.75,150)]]}
class Tests(unittest.TestCase):
    def test_normal(self):
        self.assertEqual(len(normalize(fixture(),"A")),26)
        self.assertEqual(normalize(fixture(),"A")["YRI"],(.25,200,50))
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
        x=fixture();x["populations"][0]["count"]=1
        with self.assertRaises(ValueError): normalize(x,"A")
    def test_missing_count(self):
        x=fixture();x["populations"][0].pop("count")
        self.assertIsNone(normalize(x,"A")["ACB"][1])
