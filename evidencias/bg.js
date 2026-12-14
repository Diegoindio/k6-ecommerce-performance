import http from 'k6/http';
export const options={scenarios:{bg:{executor:'constant-arrival-rate',rate:80,timeUnit:'1s',duration:'25s',preAllocatedVUs:20}}};
export default function(){ http.get('http://localhost:3000/status'); }
