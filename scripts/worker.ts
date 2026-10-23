import "dotenv/config";
import { startWorkers } from "../src/workers/queues";

startWorkers();
console.log("Groundwork workers running. Ctrl+C to stop.");
