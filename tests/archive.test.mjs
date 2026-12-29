import test from "node:test";
import assert from "node:assert/strict";
import {measure} from "../src/data/era-map.ts";
test("generation endpoints are inclusive and unknowns stay in denominator",()=>{
const rows=[{year:2000,score:1},{year:2019,score:2},{year:null,score:3}];
assert.equal(measure(rows,2000,2019),50);
assert.equal(measure([],2000,2019),null);
assert.equal(measure(rows,1980,1999),0);
})
