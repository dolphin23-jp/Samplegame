// run-sim.mjs の ワーカー: しごとの まとまりを うけとって 結果を かえす
import { parentPort, workerData } from 'node:worker_threads';

const { runJob } = await import(workerData.work);
console.warn = () => {};
parentPort.on('message', (jobs) => parentPort.postMessage(jobs.map(runJob)));
