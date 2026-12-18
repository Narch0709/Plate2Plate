import test from "node:test";
import assert from "node:assert/strict";
import { findDonations } from "./src/lib/market.js";
import { trends } from "./src/lib/trends.js";
import { distance } from "./src/lib/food.js";

const now = Date.UTC(2026,0,1);
const item = {title:"Lunch",food_type:"Rice",quantity_servings:20,latitude:0,longitude:0,safe_until:new Date(now+3600000).toISOString()};
test("market filters expired food, checks capacity and keeps unknown travel unknown",()=>{
  const data = [item,{...item,latitude:null},{...item,safe_until:new Date(now).toISOString()}];
  const filters = {query:"lUnCh",category:"Rice",order:"near",capacity:20};
  assert.equal(distance(null,item), null);
  assert.deepEqual(findDonations(data,item,filters,now).map(i=>i.km),[0,null]);
  assert.equal(findDonations(data,item,{...filters,capacity:19},now).length,0);
  assert.equal(findDonations(data,item,{...filters,radius:5},now).length,1);
  assert.equal(findDonations(data,item,{...filters,category:"Bakery"},now).length,0);
});
test("UTC ranges are inclusive and year grouping preserves totals",()=>{
  const data = ["2025-01-02","2025-02-01","2026-03-01"].map(delivered_at=>({delivered_at,quantity_servings:10,donor_id:1,ngo_id:2}));
  const result = trends(data,"2025-01-02","2025-02-01","year");
  assert.equal(result.periods.length,1);
  assert.equal(result.meals,20);
  assert.equal(result.ngos,1);
  assert.equal(trends(data,"","","month").periods.length,3);
});

import { locate } from "./src/features/donor/locate.js";

test("location chooses the most precise fix and ignores late results", async () => {
  let report, cleared;
  const gps = {
    watchPosition(next, fail, options) {
      assert.equal(options.maximumAge, 0);
      report = accuracy => next({coords:{latitude:12,longitude:77,accuracy}});
      return 7;
    },
    clearWatch(id){cleared=id;}
  };
  const results = [];
  locate(gps, point=>results.push(point.accuracy), assert.fail, 10);
  report(750);
  report(45);
  report(300);
  await new Promise(resolve=>setTimeout(resolve,30));
  report(10);
  assert.deepEqual(results,[45]);
  assert.equal(cleared,7);
});

test("denying GPS discards partial readings and cancelling stops capture", () => {
  let reject, report;
  const gps = {watchPosition(next, fail){report=next;reject=fail;return 0;},clearWatch(){}};
  let error;
  locate(gps, assert.fail, code=>{error=code;});
  report({coords:{latitude:0,longitude:0,accuracy:800}});
  reject({code:1});
  assert.equal(error,1);
  const cancel = locate(gps,assert.fail,assert.fail);
  cancel();
  report({coords:{latitude:0,longitude:0,accuracy:5}});
});
