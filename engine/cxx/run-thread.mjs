// Node 워커 스레드에서 컴파일한 프로그램 하나를 돌린다(clang-node.mjs가 시간 제한을 걸고 부른다).
import { parentPort, workerData } from 'node:worker_threads';
import { runWasi } from '../../src/cxx/wasi.ts';

const { wasm, stdin } = workerData;
parentPort.postMessage(runWasi(new WebAssembly.Module(wasm), { stdin }));
