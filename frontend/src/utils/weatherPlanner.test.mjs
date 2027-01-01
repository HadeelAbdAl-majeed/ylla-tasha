import test from 'node:test';
import assert from 'node:assert/strict';
import {stopForecast,weatherRequest,weatherWarnings} from './weatherPlanner.mjs';
const hours=[
    {time:'2027-01-02T10:00:00+03:00',temp_c:18,rain_probability:10,reasons:[]},
    {time:'2027-01-02T11:00:00+03:00',temp_c:13,rain_probability:80,reasons:['precipitation']},
];
test('stop weather uses overlapping hours and timezone offsets',()=>{
    assert.deepEqual(stopForecast(hours,'2027-01-02T07:30:00Z','2027-01-02T08:30:00Z'),{min:13,max:18,rain:80,reasons:['precipitation']});
    assert.deepEqual(stopForecast(hours,'2027-01-02T07:00:00Z','2027-01-02T08:00:00Z'),{min:18,max:18,rain:10,reasons:[]});
    assert.equal(stopForecast(hours,'2027-01-02T12:00:00+03:00','2027-01-02T13:00:00+03:00'),null);
});
test('preview requires location and valid interval',()=>{
    assert.equal(weatherRequest('', '2027-01-02','10:00','11:00'),null);
    assert.equal(weatherRequest('1','2027-01-02','11:00','10:00'),null);
    assert.equal(weatherRequest('1','2027-01-02','10:00','11:00').starts_at,'2027-01-02T10:00:00+03:00');
});
test('updated forecast flags exposed activities but not indoor activities',()=>{
    const plan={weather_snapshot:{stop_environments:{1:'indoor',2:'outdoor'}},primary_items:[1,2].map(id=>({id,starts_at:'2027-01-02T11:00:00+03:00',ends_at:'2027-01-02T12:00:00+03:00'}))};
    assert.deepEqual(weatherWarnings(plan,{status:'available',hours}).map(x=>x.id),[2]);
    assert.deepEqual(weatherWarnings(plan,{status:'unavailable'}),[]);
});
