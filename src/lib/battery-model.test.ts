import test from "node:test"
import assert from "node:assert/strict"
import {simulate,factor,type Plan} from "./battery-model.ts"
const p:Plan={city:"seoul",kind:"스마트폰",name:"",power:80,health:100,usage:1,outside:100,hours:10,home:"14:00",manual:null}
test("저온과 노화",()=>{assert.equal(factor(-10),.64);assert.ok(simulate(p,[-10],0).off<simulate(p,[20],0).off);assert.equal(Math.round(simulate({...p,health:80},[20],0).off),384)})
test("귀가 경계",()=>{for(const [power,status] of [[80,"여유"],[79,"주의"],[50,"꺼짐"]] as const)assert.equal(simulate({...p,power},[20],0).status,status)})